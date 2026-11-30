// =====================================================
// REVISIÓN DESPUÉS DE TOMAR UNA FOTO O GRABAR UN VIDEO
// El fondo se difumina y se bloquea. Se ve la captura, la obra (carpeta)
// a la que irá —se puede cambiar— y un comentario opcional.
// Con "Listo" se guarda; con "Descartar" se borra.
// =====================================================

const revision = document.getElementById('revision');
const revisionTitulo = document.getElementById('revision-titulo');
const revisionMedio = document.getElementById('revision-medio');
const revisionLienzo = document.getElementById('revision-lienzo');
const revisionObraLogo = document.getElementById('revision-obra-logo');
const revisionObraNombre = document.getElementById('revision-obra-nombre');
const revisionLista = document.getElementById('revision-lista');
const revisionNota = document.getElementById('revision-nota');
const revisionTexto = document.getElementById('revision-texto');
const revisionListo = document.getElementById('revision-listo');

const botonAlerta = document.getElementById('revision-alerta');
const ayudaAlerta = document.getElementById('revision-ayuda-alerta');

let capturaEnRevision = null;   // datos de la captura que se está revisando
let obraElegidaId = null;       // obra elegida para esta captura
let urlVideoRevision = null;
let esAlerta = false;           // ¿el usuario marcó esta captura como alerta?
let archivoRevision = null;     // la foto final ya convertida en archivo (para compartir rápido)
let paraCompartir = null;       // lo que se compartirá desde la hoja "Alerta guardada"

// Logos ya preparados como imagen (para no cargarlos cada vez).
// Se guardan por su contenido, así un logo nuevo se carga de nuevo.
const logosCargados = {};

// Logo de la obra o, si no tiene, el logo de mi empresa (Perfil)
function cargarLogo(obra) {
    const fuente = logoParaObra(obra);
    if (!fuente) return Promise.resolve(null);
    if (!logosCargados[fuente]) {
        logosCargados[fuente] = new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = fuente;
        });
    }
    return logosCargados[fuente];
}

function obraPorId(id) {
    return obras.find((obra) => obra.id === id) || null;
}

// ---------- Abrir y cerrar ----------

function abrirRevision(captura) {
    capturaEnRevision = captura;
    obraElegidaId = obraActivaId;
    revisionTexto.value = '';
    revisionLista.hidden = true;
    revisionListo.disabled = false;
    archivoRevision = captura.tipo === 'video' ? captura.archivo : null;
    marcarAlerta(false);
    marcarPlantel(false);

    // Foto: se dibuja en el lienzo. Video: se reproduce en silencio y en bucle.
    revisionMedio.querySelectorAll('video').forEach((v) => v.remove());
    if (captura.tipo === 'video') {
        revisionTitulo.textContent = t('Revisa tu video');
        revisionLienzo.hidden = true;
        urlVideoRevision = URL.createObjectURL(captura.archivo);
        const reproductor = document.createElement('video');
        reproductor.src = urlVideoRevision;
        reproductor.muted = true;
        reproductor.loop = true;
        reproductor.autoplay = true;
        reproductor.playsInline = true;
        revisionMedio.appendChild(reproductor);
    } else {
        revisionTitulo.textContent = t('Revisa tu foto');
        revisionLienzo.hidden = false;
        // La foto puede ser vertical u horizontal
        revisionLienzo.width = captura.cruda.width;
        revisionLienzo.height = captura.cruda.height;
    }

    renderObraElegida();
    revision.hidden = false;
}

function cerrarRevision() {
    revision.hidden = true;
    revisionMedio.querySelectorAll('video').forEach((v) => v.remove());
    if (urlVideoRevision) URL.revokeObjectURL(urlVideoRevision);
    urlVideoRevision = null;
    capturaEnRevision = null;
}

// ---------- Obra elegida ----------

async function renderObraElegida() {
    const obra = obraPorId(obraElegidaId);

    revisionObraNombre.textContent = obra ? obra.nombre : t('Sin obra · carpeta "{c}"', { c: CARPETA_DRIVE });
    revisionObraLogo.innerHTML = '';
    const logo = logoParaObra(obra);
    if (logo) {
        const img = document.createElement('img');
        img.src = logo;
        img.alt = '';
        revisionObraLogo.appendChild(img);
    } else {
        revisionObraLogo.textContent = obra ? t('Sin logo') : '—';
    }

    if (capturaEnRevision.tipo === 'foto') {
        // Se vuelve a dibujar la foto con el logo de la obra elegida
        const sello = Object.assign({}, capturaEnRevision.sello, { logo: await cargarLogo(obra) });
        const ctx = revisionLienzo.getContext('2d');
        ctx.drawImage(capturaEnRevision.cruda, 0, 0);
        dibujarSello(ctx, sello);
        revisionNota.hidden = true;
        // Se prepara el archivo de una vez, así "Compartir" responde al instante
        archivoRevision = null;
        revisionLienzo.toBlob((archivo) => { archivoRevision = archivo; }, 'image/jpeg', calidadFoto());
    } else {
        // En el video el logo ya quedó grabado: solo cambia la carpeta
        revisionNota.hidden = obraElegidaId === obraActivaId;
    }
}

// "Cambiar ›": muestra la lista de obras
document.getElementById('revision-obra').addEventListener('click', () => {
    if (!revisionLista.hidden) {
        revisionLista.hidden = true;
        return;
    }
    revisionLista.innerHTML = '';
    const opciones = [{ id: null, nombre: t('Sin obra · carpeta "{c}"', { c: CARPETA_DRIVE }) }].concat(obras);
    opciones.forEach((obra) => {
        const opcion = document.createElement('button');
        opcion.className = 'revision-opcion' + (obra.id === obraElegidaId ? ' elegida' : '');
        opcion.textContent = obra.nombre;
        opcion.addEventListener('click', () => {
            obraElegidaId = obra.id;
            revisionLista.hidden = true;
            renderObraElegida();
        });
        revisionLista.appendChild(opcion);
    });
    if (obras.length === 0) {
        const ayuda = document.createElement('p');
        ayuda.className = 'revision-ayuda';
        ayuda.textContent = t('Crea una obra o únete a una desde Perfil.');
        revisionLista.appendChild(ayuda);
    }
    revisionLista.hidden = false;
});

// Calidad fija y alta: la nitidez real la pone la cámara de cada celular
function calidadFoto() {
    return 0.92;
}

// ---------- Alerta ----------

function marcarAlerta(activa) {
    esAlerta = activa;
    botonAlerta.classList.toggle('activa', activa);
    botonAlerta.setAttribute('aria-pressed', String(activa));
    ayudaAlerta.hidden = !activa;
}

botonAlerta.addEventListener('click', () => marcarAlerta(!esAlerta));

// ---------- Plantel técnico ----------
// Fotos tomadas con los ingenieros presentes. Se separan para el panel fotográfico
// (en Drive van a la subcarpeta "fotos del plantel técnico").

const botonPlantel = document.getElementById('revision-plantel');
const ayudaPlantel = document.getElementById('revision-ayuda-plantel');
let esPlantel = false;

function marcarPlantel(activo) {
    esPlantel = activo;
    botonPlantel.classList.toggle('activa', activo);
    botonPlantel.setAttribute('aria-pressed', String(activo));
    ayudaPlantel.hidden = !activo;
}

botonPlantel.addEventListener('click', () => marcarPlantel(!esPlantel));

// ---------- Compartir (WhatsApp u otra app) ----------

// Texto que acompaña a la foto: alerta, comentario, obra, fecha, lugar y mapa
function textoParaCompartir(datos, comentario, alerta, obraNombre) {
    const fecha = new Date(datos.fecha);
    const lineas = [];
    if (alerta) lineas.push(t('⚠ ALERTA EN OBRA') + (obraNombre ? ' · ' + obraNombre : ''));
    else if (obraNombre) lineas.push(t('Obra: {o}', { o: obraNombre }));
    if (comentario) lineas.push(comentario);
    lineas.push(fecha.getDate() + ' ' + MESES[fecha.getMonth()] + ' ' + fecha.getFullYear() + ' · ' + horaMinutos(fecha) +
        (datos.lugar ? ' · ' + datos.lugar : ''));
    if (datos.lat !== null && datos.lat !== undefined) {
        lineas.push(t('Ubicación: {u}', { u: 'https://maps.google.com/?q=' + datos.lat.toFixed(6) + ',' + datos.lon.toFixed(6) }));
    }
    lineas.push(t('— Enviado con TIMEDRIVE'));
    return lineas.join('\n');
}

// Abre el menú de compartir del celular (ahí aparece WhatsApp) con la foto.
// Si el navegador no permite compartir archivos, abre WhatsApp solo con el texto.
async function compartirArchivo(archivo, nombre, tipo, texto) {
    try {
        if (archivo && navigator.canShare) {
            // Si ya viene preparado (archivoParaCompartir), se usa tal cual
            const fichero = archivo instanceof File ? archivo : new File([archivo], nombre, { type: tipo });
            if (navigator.canShare({ files: [fichero] })) {
                // Sin texto: se envía solo la foto o el video
                await navigator.share(texto ? { files: [fichero], text: texto } : { files: [fichero] });
                return;
            }
        }
        if (!texto) {
            mostrarAviso(t('Este navegador no permite compartir fotos. Ábrelo desde el celular.'), 5000);
            return;
        }
        window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank', 'noopener');
    } catch (error) {
        // AbortError = el usuario cerró el menú de compartir; no es un error
        if (error.name !== 'AbortError' && texto) {
            window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank', 'noopener');
        }
    }
}

// Botón "Compartir" de la revisión: comparte ya mismo, sin cerrar la revisión
document.getElementById('revision-compartir').addEventListener('click', () => {
    if (!capturaEnRevision) return;
    const obra = obraPorId(obraElegidaId);
    const tipo = capturaEnRevision.tipo === 'video' ? capturaEnRevision.mime : 'image/jpeg';
    compartirArchivo(
        archivoRevision,
        capturaEnRevision.nombre,
        tipo,
        textoParaCompartir(capturaEnRevision.datos, revisionTexto.value.trim(), esAlerta, obra ? obra.nombre : '')
    );
});

// Hoja "Alerta guardada": el botón abre WhatsApp con la alerta
document.getElementById('compartir-whatsapp').addEventListener('click', () => {
    if (paraCompartir) {
        compartirArchivo(paraCompartir.archivo, paraCompartir.nombre, paraCompartir.tipo, paraCompartir.texto);
    }
    cerrarHoja('hoja-compartir');
});

// ---------- Guardar o descartar ----------

revisionListo.addEventListener('click', () => {
    if (!capturaEnRevision) return;
    revisionListo.disabled = true;

    const captura = capturaEnRevision;
    const obra = obraPorId(obraElegidaId);
    const comentario = revisionTexto.value.trim();
    const alerta = esAlerta;
    const datos = Object.assign({}, captura.datos, {
        obraId: obra ? obra.id : null,
        obraNombre: obra ? obra.nombre : '',
        comentario: comentario,
        alerta: alerta,
        plantel: esPlantel
    });
    const texto = textoParaCompartir(captura.datos, comentario, alerta, obra ? obra.nombre : '');

    // La obra elegida queda activa para las siguientes fotos
    if (obraElegidaId !== obraActivaId) activarObra(obraElegidaId);

    // Con alerta: al guardar se ofrece enviarla por WhatsApp
    function terminar(archivo, tipo) {
        // Solo se cierra si sigue abierta la revisión de ESTA captura
        if (capturaEnRevision === captura) cerrarRevision();
        if (alerta) {
            paraCompartir = { archivo: archivo, nombre: captura.nombre, tipo: tipo, texto: texto };
            document.getElementById('compartir-texto').textContent =
                obra ? t('¿Avisar al grupo de WhatsApp de "{o}"?', { o: obra.nombre }) : t('¿Avisar al grupo de WhatsApp?');
            abrirHoja('hoja-compartir');
        }
    }

    if (captura.tipo === 'foto') {
        const imagenMiniatura = crearMiniatura(revisionLienzo);
        revisionLienzo.toBlob((archivo) => {
            registrarCaptura(Object.assign({
                tipo: 'foto',
                mime: 'image/jpeg',
                nombre: captura.nombre,
                archivo: archivo,
                miniatura: imagenMiniatura
            }, datos));
            terminar(archivo, 'image/jpeg');
        }, 'image/jpeg', calidadFoto());
    } else {
        registrarCaptura(Object.assign({
            tipo: 'video',
            mime: captura.mime,
            nombre: captura.nombre,
            archivo: captura.archivo,
            miniatura: captura.miniatura
        }, datos));
        terminar(captura.archivo, captura.mime);
    }
});

document.getElementById('revision-descartar').addEventListener('click', () => {
    const esVideo = capturaEnRevision && capturaEnRevision.tipo === 'video';
    if (confirm(t(esVideo ? '¿Descartar este video? No se guardará.' : '¿Descartar esta foto? No se guardará.'))) cerrarRevision();
});
