// =====================================================
// ALMACÉN EN EL CELULAR + COLA DE SUBIDA A DRIVE
//
// Cada foto o video se guarda primero en el celular (IndexedDB, una base de
// datos del navegador que puede guardar archivos). El calendario lee de aquí.
// Después, si el usuario eligió Google Drive y hay sesión e internet, la
// "cola de subida" lo envía a Drive. Si no hay internet, queda "pendiente"
// y se vuelve a intentar más tarde.
//
// Estados de una captura:
//   'local'     → solo en el celular (el usuario eligió no usar Drive)
//   'pendiente' → esperando para subir a Drive
//   'subido'    → ya está en Drive
//
// No se muestran mensajes al guardar (molestan al tomar fotos seguidas):
// el estado se ve con un ícono sobre la miniatura de "Galería".
// =====================================================

const BD_NOMBRE = 'timedrive';
const BD_VERSION = 1;
const TIENDA = 'capturas';
let bdPromesa = null;

function abrirBD() {
    if (!bdPromesa) {
        bdPromesa = new Promise((resolve, reject) => {
            const pedido = indexedDB.open(BD_NOMBRE, BD_VERSION);
            pedido.onupgradeneeded = () => {
                const bd = pedido.result;
                if (!bd.objectStoreNames.contains(TIENDA)) {
                    bd.createObjectStore(TIENDA, { keyPath: 'id' });
                }
            };
            pedido.onsuccess = () => resolve(pedido.result);
            pedido.onerror = () => reject(pedido.error);
        });
    }
    return bdPromesa;
}

// Ejecuta una operación en la base de datos y espera a que termine
async function operacionBD(modoAcceso, accion) {
    const bd = await abrirBD();
    return new Promise((resolve, reject) => {
        const transaccion = bd.transaction(TIENDA, modoAcceso);
        const pedido = accion(transaccion.objectStore(TIENDA));
        transaccion.oncomplete = () => resolve(pedido ? pedido.result : undefined);
        transaccion.onerror = () => reject(transaccion.error);
    });
}

function guardarCaptura(captura) {
    return operacionBD('readwrite', (tienda) => tienda.put(captura));
}

function leerCaptura(id) {
    return operacionBD('readonly', (tienda) => tienda.get(id));
}

function eliminarCaptura(id) {
    return operacionBD('readwrite', (tienda) => tienda.delete(id));
}

// Vuelve a poner en "Galería" la miniatura de la última captura (o nada)
async function refrescarUltimaMiniatura() {
    const todas = await leerTodasLasCapturas();
    const ultima = todas[todas.length - 1];
    if (ultima) {
        mostrarUltimaMiniatura(ultima.miniatura);
    } else {
        miniatura.hidden = true;
        miniatura.removeAttribute('src');
    }
    pintarIconoEstado(ultima);
}

async function leerTodasLasCapturas() {
    const todas = await operacionBD('readonly', (tienda) => tienda.getAll());
    return (todas || []).sort((a, b) => a.fecha - b.fecha);
}

// Avisa a las demás pantallas (calendario, perfil, ícono de estado) que algo cambió
function avisarCambioCapturas() {
    document.dispatchEvent(new Event('capturas-cambiaron'));
}

function nuevoId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// Guarda una captura nueva y, si corresponde, la pone en la cola de subida
async function registrarCaptura(datos) {
    const captura = Object.assign({
        id: nuevoId(),
        estado: ajustes.guardado === 'drive' ? 'pendiente' : 'local',
        driveId: null,
        driveLink: null,
        comentario: ''
    }, datos);

    try {
        await guardarCaptura(captura);
    } catch (error) {
        // Este sí se avisa: la foto no quedó guardada en ningún lado
        mostrarAviso(t('No se pudo guardar la captura ({e}).', { e: error.message }), 6000);
        return;
    }

    mostrarUltimaMiniatura(captura.miniatura);
    avisarCambioCapturas();
    if (captura.estado === 'pendiente') procesarCola();
}

// ¿La conexión actual permite subir? (si el usuario pidió "solo WiFi")
// Nota: no todos los navegadores informan el tipo de conexión; si no se sabe, se permite.
function conexionPermitida() {
    if (!navigator.onLine) return false;
    if (!ajustes.soloWifi) return true;
    const conexion = navigator.connection;
    if (!conexion || !conexion.type) return true;
    return conexion.type === 'wifi' || conexion.type === 'ethernet';
}

// Datos ocultos que viajan con el archivo a Drive (cada uno debe ser texto corto)
function propiedadesDrive(c) {
    const corto = (texto) => String(texto || '').slice(0, 60);
    const propiedades = {
        tdAutor: corto(c.autorNombre),
        tdCargo: corto(c.autorCargo),
        tdAlerta: c.alerta ? '1' : '0',
        tdPlantel: c.plantel ? '1' : '0',
        tdFecha: String(c.fecha)
    };
    if (c.lat !== null && c.lat !== undefined) {
        propiedades.tdLat = c.lat.toFixed(6);
        propiedades.tdLon = c.lon.toFixed(6);
    }
    return propiedades;
}

let procesandoCola = false;
const subiendoIds = new Set();   // capturas que se están subiendo en este momento

// Sube, una por una, todas las capturas pendientes.
// manual = true cuando el usuario presiona "Subir pendientes" (ahí sí se muestran mensajes).
async function procesarCola(manual = false) {
    if (procesandoCola) return;
    if (!sesionActiva()) {
        if (manual) mostrarAviso(t('Inicia sesión con Google para subir las capturas pendientes.'));
        avisarCambioCapturas();
        return;
    }
    if (!conexionPermitida()) {
        if (manual) mostrarAviso(navigator.onLine ? t('Esperando WiFi para subir.') : t('Sin internet: se subirá cuando vuelva la señal.'));
        avisarCambioCapturas();
        return;
    }

    procesandoCola = true;
    let subidas = 0;
    let fallidas = 0;

    try {
        const pendientes = (await leerTodasLasCapturas()).filter((c) => c.estado === 'pendiente');
        if (pendientes.length === 0) {
            if (manual) mostrarAviso(t('No hay capturas pendientes.'));
            return;
        }

        for (const captura of pendientes) {
            if (!captura.archivo) continue;
            subiendoIds.add(captura.id);
            avisarCambioCapturas();
            try {
                const carpetaBase = captura.obraId || await obtenerCarpeta();
                // Las fotos del plantel técnico van a su propia subcarpeta (para el panel fotográfico)
                const carpeta = captura.plantel
                    ? await obtenerSubcarpeta(carpetaBase, CARPETA_PLANTEL)
                    : carpetaBase;
                const descripcion = (captura.alerta ? '⚠ ALERTA. ' : '') + (captura.comentario || '');
                const resultado = await subirArchivoADrive(
                    captura.archivo, captura.nombre, captura.mime, carpeta,
                    descripcion.trim(), propiedadesDrive(captura)
                );
                captura.estado = 'subido';
                captura.driveId = resultado.id;
                captura.driveLink = resultado.webViewLink || null;
                captura.error = null;

                // El comentario también se agrega como comentario de Drive
                // (si falla, no importa: ya quedó en la descripción del archivo)
                if (descripcion.trim()) {
                    try {
                        await comentarEnDrive(resultado.id, descripcion.trim());
                    } catch (error) {
                        console.log('No se pudo agregar el comentario en Drive:', error);
                    }
                }

                // Si el usuario no quiere copia en el celular, se borra el archivo
                // pero se conserva la miniatura y los datos para el calendario
                if (!ajustes.copiaLocal) captura.archivo = null;
                subidas++;
            } catch (error) {
                captura.error = error.message;
                fallidas++;
            }
            subiendoIds.delete(captura.id);
            await guardarCaptura(captura);
            avisarCambioCapturas();
        }
    } finally {
        procesandoCola = false;
    }

    if (manual) {
        mostrarAviso(fallidas > 0
            ? t('Se subieron {s}. {f} quedaron pendientes y se reintentarán.', { s: subidas, f: fallidas })
            : tn(subidas, '✅ 1 archivo subido a Google Drive.', '✅ {n} archivos subidos a Google Drive.'));
    }
}

// El archivo completo de una captura: del celular, o de Drive si no quedó copia
async function obtenerArchivoCaptura(c) {
    if (c.archivo) return c.archivo;
    if (c.driveId && sesionActiva()) return descargarDeDrive(c.driveId);
    return null;
}

// Prepara un archivo para compartirlo con otras apps (WhatsApp, etc.):
//  - lo copia a la memoria (algunas apps no logran leer archivos guardados en el navegador),
//  - le pone un nombre simple, sin espacios: "TIMEDRIVE_2026-11-30_15-43-05.jpg",
//  - y un tipo exacto ("image/jpeg", "video/mp4"), sin datos extra.
async function archivoParaCompartir(archivo, nombre, tipo) {
    const datos = await archivo.arrayBuffer();
    const nombreLimpio = String(nombre || 'TIMEDRIVE.jpg').replace(/[^\w.-]+/g, '_');
    const tipoLimpio = String(tipo || archivo.type || 'image/jpeg').split(';')[0].trim();
    return new File([datos], nombreLimpio, { type: tipoLimpio, lastModified: Date.now() });
}

async function contarPendientes() {
    const todas = await leerTodasLasCapturas();
    return todas.filter((c) => c.estado === 'pendiente').length;
}

// =====================================================
// ÍCONO DE ESTADO SOBRE LA MINIATURA DE "GALERÍA"
//   ✓ verde  → guardada en Drive
//   aro azul → subiendo
//   wifi rojo → no se pudo subir (sin señal, sin sesión o error)
//   descarga gris → guardada solo en el celular
// =====================================================

const iconoEstado = document.getElementById('estado-icono');

const SVG_DRIVE =
    '<svg class="drive" viewBox="0 0 87.3 78" aria-hidden="true">' +
    '<path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z" fill="#0066da"/>' +
    '<path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0 -1.2 4.5h27.5z" fill="#00ac47"/>' +
    '<path d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z" fill="#ea4335"/>' +
    '<path d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z" fill="#00832d"/>' +
    '<path d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" fill="#2684fc"/>' +
    '<path d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00"/>' +
    '</svg>';

const SVG_CHECK =
    '<svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

const SVG_WIFI_ROJO =
    '<svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M2 8.5a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16.3a5 5 0 0 1 6 0"/><circle cx="12" cy="20" r="1" fill="#fff"/></svg>';

const SVG_DESCARGA =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#6b6e74" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 4v11M7 10.5l5 5 5-5M4.5 19.5h15"/></svg>';

// Decide qué ícono le corresponde a una captura
function estadoVisual(captura) {
    if (captura.estado === 'subido') return 'drive-ok';
    if (captura.estado === 'local') return 'celular';
    // Pendiente sin sesión de Google: por ahora está guardada en el celular
    if (!sesionActiva() && !subiendoIds.has(captura.id)) return 'celular';
    // Pendiente con sesión: si se puede subir ahora, "subiendo"; si no, sin señal / error
    if (subiendoIds.has(captura.id)) return 'subiendo';
    if (sesionActiva() && conexionPermitida() && !captura.error) return 'subiendo';
    return 'drive-error';
}

function pintarIconoEstado(captura) {
    if (!captura) {
        iconoEstado.hidden = true;
        return;
    }
    const estado = estadoVisual(captura);
    iconoEstado.className = 'estado-icono' + (estado === 'subiendo' ? ' subiendo' : '');

    if (estado === 'drive-ok') {
        iconoEstado.innerHTML = SVG_DRIVE + '<span class="estado-marca ok">' + SVG_CHECK + '</span>';
        iconoEstado.title = t('Guardada en Google Drive');
    } else if (estado === 'subiendo') {
        iconoEstado.innerHTML = SVG_DRIVE;
        iconoEstado.title = t('Subiendo a Google Drive…');
    } else if (estado === 'drive-error') {
        iconoEstado.innerHTML = SVG_DRIVE + '<span class="estado-marca error">' + SVG_WIFI_ROJO + '</span>';
        iconoEstado.title = t('No se pudo subir a Drive: se reintentará cuando haya señal');
    } else {
        iconoEstado.innerHTML = SVG_DESCARGA;
        iconoEstado.title = captura.estado === 'pendiente'
            ? t('Guardada en el celular. Se subirá a Drive al iniciar sesión.')
            : t('Guardada solo en este celular');
    }
    iconoEstado.setAttribute('aria-label', iconoEstado.title);
    iconoEstado.hidden = false;
}

// El ícono siempre muestra el estado de la ÚLTIMA captura
async function actualizarIconoEstado() {
    try {
        const todas = await leerTodasLasCapturas();
        pintarIconoEstado(todas[todas.length - 1]);
    } catch (error) {
        iconoEstado.hidden = true;
    }
}

document.addEventListener('capturas-cambiaron', actualizarIconoEstado);

// Reintentos automáticos: al volver el internet y cada minuto
window.addEventListener('online', () => procesarCola());
window.addEventListener('offline', actualizarIconoEstado);
setInterval(() => procesarCola(), 60000);
