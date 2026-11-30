// =====================================================
// CALENDARIO Y FOTOS DEL DÍA
// Lee las capturas guardadas en el celular y las agrupa por día.
// =====================================================

const mesTitulo = document.getElementById('mes-titulo');
const mesResumen = document.getElementById('mes-resumen');
const diasGrilla = document.getElementById('dias');
const resumenDia = document.getElementById('resumen-dia');
const diaTitulo = document.getElementById('dia-titulo');
const diaSubtitulo = document.getElementById('dia-subtitulo');
const listaDia = document.getElementById('lista-dia');
const diaPie = document.getElementById('dia-pie');
const ordenBoton = document.getElementById('orden-boton');
const ordenTexto = document.getElementById('orden-texto');

let mesVisible = new Date();          // cualquier fecha dentro del mes que se muestra
mesVisible.setDate(1);
let diaSeleccionado = null;           // clave "2026-11-20"
let diaAbierto = null;                // día que se ve en "Fotos del día"
let ordenAscendente = false;          // false = la foto más reciente arriba
let capturasCalendario = [];

// Clave de un día en hora local: "2026-11-20"
function claveDia(ms) {
    const f = new Date(ms);
    return f.getFullYear() + '-' + dosDigitos(f.getMonth() + 1) + '-' + dosDigitos(f.getDate());
}

function fechaDeClave(clave) {
    const [a, m, d] = clave.split('-').map(Number);
    return new Date(a, m - 1, d);
}

function agruparPorDia(capturas) {
    const grupos = {};
    capturas.forEach((c) => {
        const clave = claveDia(c.fecha);
        (grupos[clave] = grupos[clave] || []).push(c);
    });
    return grupos;
}

function textoCantidad(n) {
    return tn(n, '1 foto', '{n} fotos');
}

// El calendario muestra solo las capturas de la obra activa
// (o las que no tienen obra, si no hay obra activa)
async function capturasDeLaObra() {
    const todas = await leerTodasLasCapturas();
    return todas.filter((c) => (c.obraId || null) === (obraActivaId || null));
}

// ---------- Pastilla de la obra ("Sin obra" o logo + nombre) ----------

const pastillaObra = document.getElementById('pastilla-obra');
const pastillaLogo = document.getElementById('pastilla-logo');
const pastillaNombre = document.getElementById('pastilla-nombre');

function renderPastillaObra() {
    const obra = obraActiva();
    pastillaObra.classList.toggle('con-obra', Boolean(obra));
    pastillaNombre.textContent = obra ? obra.nombre : t('Sin obra');
    pastillaLogo.innerHTML = '';
    pastillaLogo.hidden = !(obra && obra.logo);
    if (obra && obra.logo) {
        const img = document.createElement('img');
        img.src = obra.logo;
        img.alt = '';
        pastillaLogo.appendChild(img);
    }
}

// Tocar la pastilla: elegir qué obra ver
pastillaObra.addEventListener('click', () => {
    const lista = document.getElementById('lista-elegir-obra');
    lista.innerHTML = '';
    [{ id: null, nombre: t('Sin obra') }].concat(obras).forEach((obra) => {
        const opcion = document.createElement('button');
        opcion.className = 'opcion-elegir' + ((obra.id || null) === (obraActivaId || null) ? ' elegida' : '');
        opcion.textContent = obra.nombre;
        opcion.addEventListener('click', () => {
            activarObra(obra.id);
            diaSeleccionado = null;
            cerrarHoja('hoja-obras');
            renderCalendario();
        });
        lista.appendChild(opcion);
    });
    abrirHoja('hoja-obras');
});

// ---------- Calendario del mes ----------

async function renderCalendario() {
    renderPastillaObra();
    capturasCalendario = await capturasDeLaObra();
    const grupos = agruparPorDia(capturasCalendario);

    const anio = mesVisible.getFullYear();
    const mes = mesVisible.getMonth();
    mesTitulo.textContent = mayusculaInicial(MESES_LARGOS[mes]) + ' ' + anio;

    // Días de este mes que tienen fotos
    const prefijo = anio + '-' + dosDigitos(mes + 1) + '-';
    const diasConFotos = Object.keys(grupos).filter((clave) => clave.startsWith(prefijo)).sort();
    const totalMes = diasConFotos.reduce((suma, clave) => suma + grupos[clave].length, 0);
    mesResumen.textContent = diasConFotos.length === 0
        ? t('Sin fotos este mes')
        : tn(diasConFotos.length, '1 día', '{n} días') + ' · ' + textoCantidad(totalMes);

    // Si el día seleccionado no es de este mes, se elige el último día con fotos
    if (!diaSeleccionado || !diaSeleccionado.startsWith(prefijo) || !grupos[diaSeleccionado]) {
        diaSeleccionado = diasConFotos.length ? diasConFotos[diasConFotos.length - 1] : null;
    }

    // Grilla: la semana empieza en lunes
    diasGrilla.innerHTML = '';
    const primerDia = new Date(anio, mes, 1);
    const espaciosAntes = (primerDia.getDay() + 6) % 7;
    const diasDelMes = new Date(anio, mes + 1, 0).getDate();
    const hoy = claveDia(Date.now());

    for (let i = 0; i < espaciosAntes; i++) {
        diasGrilla.appendChild(document.createElement('span'));
    }

    for (let d = 1; d <= diasDelMes; d++) {
        const clave = prefijo + dosDigitos(d);
        const boton = document.createElement('button');
        boton.className = 'dia';
        boton.textContent = d;
        if (clave === hoy) boton.classList.add('hoy');
        if (grupos[clave]) {
            boton.classList.add('con-fotos');
            if (grupos[clave].some((c) => c.alerta)) boton.classList.add('con-alerta');
            boton.setAttribute('aria-label', d + ': ' + textoCantidad(grupos[clave].length));
            boton.addEventListener('click', () => {
                diaSeleccionado = clave;
                renderCalendario();
            });
        } else {
            boton.disabled = true;
        }
        if (clave === diaSeleccionado) boton.classList.add('seleccionado');
        diasGrilla.appendChild(boton);
    }

    // Sin obra: tarjeta del día. Con obra: Alertas + Evidencias del día.
    const conObra = Boolean(obraActiva());
    document.getElementById('bloque-sin-obra').hidden = conObra;
    document.getElementById('bloque-obra').hidden = !conObra;
    if (conObra) {
        renderBloqueObra(grupos);
    } else {
        renderResumenDia(grupos);
    }

    // Si se está viendo el mapa (pestaña "Mapa"), también se actualiza
    if (vistaRegistro === 'mapa') renderMapa();
}

// ---------- Con obra: tarjetas de Alertas y Evidencias ----------

const tarjetaAlertas = document.getElementById('tarjeta-alertas');
const tarjetaEvidencias = document.getElementById('tarjeta-evidencias');

function esHoy(clave) {
    return clave === claveDia(Date.now());
}

function renderBloqueObra(grupos) {
    const dia = diaSeleccionado || claveDia(Date.now());
    const capturas = grupos[dia] || [];
    const alertas = capturas.filter((c) => c.alerta);

    // Alertas
    tarjetaAlertas.innerHTML =
        '<span class="tarjeta-chica-titulo"><span class="icono-alerta">⚠</span> ' + t('Alertas') + '</span>' +
        '<span class="tarjeta-chica-cuerpo"></span>';
    const cuerpoAlertas = tarjetaAlertas.querySelector('.tarjeta-chica-cuerpo');
    tarjetaAlertas.classList.toggle('hay-alertas', alertas.length > 0);
    if (alertas.length) {
        const ultima = alertas[alertas.length - 1];
        const img = document.createElement('img');
        img.src = ultima.miniatura;
        img.alt = '';
        const texto = document.createElement('span');
        texto.className = 'tarjeta-chica-texto';
        texto.textContent = (ultima.comentario || t('Sin comentario')) + ' · ' + horaMinutos(new Date(ultima.fecha));
        const cantidad = document.createElement('span');
        cantidad.className = 'tarjeta-chica-cantidad';
        cantidad.textContent = tn(alertas.length, '1 alerta', '{n} alertas');
        cuerpoAlertas.append(img, texto, cantidad);
    } else {
        cuerpoAlertas.innerHTML = '<span class="tarjeta-chica-vacia">' + t('✓ Sin alertas este día') + '</span>';
    }
    tarjetaAlertas.onclick = alertas.length ? () => abrirDia(dia) : null;

    // Evidencias del día
    tarjetaEvidencias.innerHTML =
        '<span class="tarjeta-chica-titulo"></span>' +
        '<span class="mosaico"></span>' +
        '<span class="tarjeta-chica-cantidad"></span>';
    const fecha = fechaDeClave(dia);
    tarjetaEvidencias.querySelector('.tarjeta-chica-titulo').textContent =
        esHoy(dia) ? t('Evidencias de hoy') : t('Evidencias del {d}', { d: fecha.getDate() + ' ' + MESES[fecha.getMonth()].toLowerCase() });
    const mosaico = tarjetaEvidencias.querySelector('.mosaico');
    capturas.slice(-3).reverse().forEach((c) => {
        const img = document.createElement('img');
        img.src = c.miniatura;
        img.alt = '';
        mosaico.appendChild(img);
    });
    if (capturas.length === 0) mosaico.innerHTML = '<span class="tarjeta-chica-vacia">' + t('Aún sin evidencias') + '</span>';
    tarjetaEvidencias.querySelector('.tarjeta-chica-cantidad').textContent =
        capturas.length ? textoCantidad(capturas.length) + ' ›' : t('Ver equipo ›');
    tarjetaEvidencias.onclick = () => abrirEvidencias(dia);
}

// Tarjeta "Viernes, 20 de noviembre · 3 fotos · 06:30 – 14:42"
function renderResumenDia(grupos) {
    resumenDia.innerHTML = '';

    if (!diaSeleccionado) {
        const vacio = document.createElement('p');
        vacio.className = 'vacio-claro';
        vacio.textContent = capturasCalendario.length === 0
            ? (obras.length
                ? t('Aún no hay fotos sin obra. Toca «Sin obra» arriba para ver otra obra.')
                : t('Todavía no tienes fotos. Toma la primera desde la Cámara.'))
            : t('No hay fotos en este mes.');
        resumenDia.appendChild(vacio);
        return;
    }

    const capturas = grupos[diaSeleccionado];
    const fecha = fechaDeClave(diaSeleccionado);
    const primera = new Date(capturas[0].fecha);
    const ultima = new Date(capturas[capturas.length - 1].fecha);

    const tarjeta = document.createElement('button');
    tarjeta.className = 'tarjeta-dia';
    tarjeta.innerHTML =
        '<div class="tarjeta-dia-cabecera"><strong></strong><span class="chevron">›</span></div>' +
        '<p class="tarjeta-dia-resumen"></p>' +
        '<div class="tira"></div>';
    tarjeta.querySelector('strong').textContent =
        mayusculaInicial(DIAS_LARGOS[fecha.getDay()]) + ', ' + textoDiaMes(fecha);
    tarjeta.querySelector('.tarjeta-dia-resumen').textContent =
        textoCantidad(capturas.length) + ' · ' + horaMinutos(primera) +
        (capturas.length > 1 ? ' – ' + horaMinutos(ultima) : '');

    const tira = tarjeta.querySelector('.tira');
    capturas.slice(0, 3).forEach((c) => {
        const img = document.createElement('img');
        img.src = c.miniatura;
        img.alt = '';
        tira.appendChild(img);
    });

    tarjeta.addEventListener('click', () => abrirDia(diaSeleccionado));
    resumenDia.appendChild(tarjeta);
}

document.getElementById('mes-anterior').addEventListener('click', () => {
    mesVisible = new Date(mesVisible.getFullYear(), mesVisible.getMonth() - 1, 1);
    diaSeleccionado = null;
    renderCalendario();
});

document.getElementById('mes-siguiente').addEventListener('click', () => {
    mesVisible = new Date(mesVisible.getFullYear(), mesVisible.getMonth() + 1, 1);
    diaSeleccionado = null;
    renderCalendario();
});

// ---------- Fotos del día ----------

let capturasDiaVisibles = [];   // las capturas del día, en el orden en que se ven

async function abrirDia(clave) {
    diaAbierto = clave;
    diaSeleccionado = clave;
    const fecha = fechaDeClave(clave);
    mesVisible = new Date(fecha.getFullYear(), fecha.getMonth(), 1);
    salirModoCompartir(false);
    mostrarPantalla('dia');
    await renderDia();
}

async function renderDia() {
    if (!diaAbierto) return;
    capturasCalendario = await capturasDeLaObra();
    const capturas = capturasCalendario
        .filter((c) => claveDia(c.fecha) === diaAbierto)
        .sort((a, b) => (ordenAscendente ? a.fecha - b.fecha : b.fecha - a.fecha));
    capturasDiaVisibles = capturas;

    const fecha = fechaDeClave(diaAbierto);
    diaTitulo.textContent = textoDiaMes(fecha);
    diaSubtitulo.textContent = mayusculaInicial(DIAS_LARGOS[fecha.getDay()]) + ' · ' +
        fecha.getFullYear() + ' · ' + textoCantidad(capturas.length);

    ordenBoton.textContent = t('Hora de captura') + ' ' + (ordenAscendente ? '↑' : '↓');
    ordenTexto.textContent = ordenAscendente ? t('De primera a última') : t('De última a primera');

    // La lista de ids sirve para deslizar entre fotos en el detalle
    const ids = capturas.map((c) => c.id);
    listaDia.innerHTML = '';
    listaDia.classList.toggle('seleccionando', modoCompartir);
    capturas.forEach((c) => listaDia.appendChild(crearTarjetaFoto(c, ids)));
    botonCompartirDia.hidden = capturas.length === 0 || modoCompartir;
    if (modoCompartir) actualizarBarraCompartir();

    const pendientes = capturas.filter((c) => c.estado === 'pendiente').length;
    diaPie.textContent = pendientes
        ? tn(pendientes, '1 captura pendiente de subir a Drive.', '{n} capturas pendientes de subir a Drive.')
        : '';
}

function crearTarjetaFoto(c, ids) {
    const tarjeta = document.createElement('button');
    tarjeta.className = 'tarjeta-foto' + (modoCompartir && seleccion.has(c.id) ? ' seleccionada' : '');
    tarjeta.innerHTML =
        '<div class="tarjeta-foto-imagen"><img alt=""><span class="marca-seleccion" aria-hidden="true"></span></div>' +
        '<div class="tarjeta-foto-datos">' +
        '<p class="tarjeta-foto-hora"></p>' +
        '<p class="tarjeta-foto-tipo"></p>' +
        '<p class="tarjeta-foto-lugar"></p>' +
        '<p class="tarjeta-foto-coordenadas"></p>' +
        '<p class="tarjeta-foto-comentario" hidden></p>' +
        '<span class="estado"></span>' +
        '</div>';

    const caja = tarjeta.querySelector('.tarjeta-foto-imagen');
    if (c.tipo === 'video') caja.classList.add('es-video');
    caja.querySelector('img').src = c.miniatura;

    const conGps = c.lat !== null && c.lat !== undefined;
    tarjeta.querySelector('.tarjeta-foto-hora').textContent = horaMinutos(new Date(c.fecha));
    tarjeta.querySelector('.tarjeta-foto-tipo').textContent =
        t(c.tipo === 'video' ? 'VIDEO' : 'FOTO') + ' ' + t(conGps ? 'CON GPS' : 'SIN GPS');
    tarjeta.querySelector('.tarjeta-foto-lugar').textContent = c.lugar || (conGps ? t('Sin dirección') : t('Sin ubicación'));

    const coordenadas = tarjeta.querySelector('.tarjeta-foto-coordenadas');
    if (conGps) {
        coordenadas.innerHTML = '';
        coordenadas.append(
            Math.abs(c.lat).toFixed(4) + '° ' + (c.lat >= 0 ? 'N' : 'S'),
            document.createElement('br'),
            Math.abs(c.lon).toFixed(4) + '° ' + (c.lon >= 0 ? 'E' : t('O'))
        );
    }

    if (c.comentario) {
        const comentario = tarjeta.querySelector('.tarjeta-foto-comentario');
        comentario.textContent = '💬 ' + c.comentario;
        comentario.hidden = false;
    }

    const datosTarjeta = tarjeta.querySelector('.tarjeta-foto-datos');
    const estadoBase = tarjeta.querySelector('.estado');
    if (c.alerta) {
        const alerta = document.createElement('span');
        alerta.className = 'estado alerta';
        alerta.textContent = t('⚠ Alerta');
        datosTarjeta.insertBefore(alerta, estadoBase);
    }
    if (c.plantel) {
        const plantel = document.createElement('span');
        plantel.className = 'estado plantel';
        plantel.textContent = t('⛑ Plantel');
        datosTarjeta.insertBefore(plantel, estadoBase);
    }

    const estado = estadoBase;
    if (c.estado === 'subido') {
        estado.textContent = t('✓ En Drive');
        estado.classList.add('subido');
    } else if (c.estado === 'pendiente') {
        estado.textContent = t('☁ Pendiente');
        estado.classList.add('pendiente');
    } else {
        estado.textContent = t('Solo en el celular');
    }

    tarjeta.addEventListener('click', () => {
        if (modoCompartir) {
            // Elegir qué fotos se envían: tocar marca o desmarca
            if (seleccion.has(c.id)) seleccion.delete(c.id);
            else seleccion.add(c.id);
            tarjeta.classList.toggle('seleccionada', seleccion.has(c.id));
            actualizarBarraCompartir();
        } else {
            abrirDetalle(c.id, ids);
        }
    });
    return tarjeta;
}

ordenBoton.addEventListener('click', () => {
    ordenAscendente = !ordenAscendente;
    renderDia();
});

document.getElementById('volver-calendario').addEventListener('click', () => {
    salirModoCompartir(false);
    mostrarPantalla('calendario');
});

// ---------- Compartir varias fotos del día por WhatsApp ----------
// Al entrar se marcan TODAS las del día; la persona desmarca las que no quiere enviar.
// Las fotos que solo están en Drive se traen a la memoria (no se guardan en el celular).

const botonCompartirDia = document.getElementById('dia-compartir');
const barraCompartir = document.getElementById('barra-compartir');
const compartirCuenta = document.getElementById('compartir-cuenta');
const compartirTodas = document.getElementById('compartir-todas');
const compartirEnviar = document.getElementById('compartir-enviar');
let modoCompartir = false;
const seleccion = new Set();
const archivosPreparados = new Map();   // id → archivo listo para compartir (solo en memoria)
let preparando = 0;

botonCompartirDia.addEventListener('click', iniciarModoCompartir);

// También se usa desde Evidencias (obra): abre el día y entra directo a elegir
async function compartirFotosDelDia(clave) {
    await abrirDia(clave);
    iniciarModoCompartir();
}

function iniciarModoCompartir() {
    if (capturasDiaVisibles.length === 0) return;
    modoCompartir = true;
    seleccion.clear();
    capturasDiaVisibles.forEach((c) => seleccion.add(c.id));
    barraCompartir.hidden = false;
    renderDia();
    prepararArchivos(capturasDiaVisibles);
}

// Se preparan los archivos ANTES de presionar "Compartir": el celular solo permite
// abrir el menú de compartir justo después de un toque, sin esperas largas.
async function prepararArchivos(capturas) {
    const faltan = capturas.filter((c) => !archivosPreparados.has(c.id));
    preparando += faltan.length;
    actualizarBarraCompartir();
    await Promise.all(faltan.map(async (c) => {
        try {
            const archivo = await obtenerArchivoCaptura(c);
            if (archivo && modoCompartir) archivosPreparados.set(c.id, archivo);
        } catch (error) {
            console.log('No se pudo preparar ' + c.nombre + ':', error);
        }
        preparando--;
        actualizarBarraCompartir();
    }));
}

function actualizarBarraCompartir() {
    const n = seleccion.size;
    compartirCuenta.textContent = tn(n, '1 seleccionada', '{n} seleccionadas');
    compartirTodas.textContent = n === capturasDiaVisibles.length ? t('Desmarcar todas') : t('Marcar todas');
    compartirEnviar.textContent = preparando > 0 ? t('Preparando…') : t('Compartir ({n})', { n: n });
    compartirEnviar.disabled = n === 0 || preparando > 0;
}

function salirModoCompartir(volverADibujar = true) {
    modoCompartir = false;
    seleccion.clear();
    archivosPreparados.clear();
    barraCompartir.hidden = true;
    if (volverADibujar) renderDia();
}

document.getElementById('compartir-cancelar').addEventListener('click', () => salirModoCompartir());

compartirTodas.addEventListener('click', () => {
    if (seleccion.size === capturasDiaVisibles.length) seleccion.clear();
    else capturasDiaVisibles.forEach((c) => seleccion.add(c.id));
    renderDia();
});

// Texto que acompaña a las fotos: obra, fecha, lugares y comentarios
function textoCompartirDia(capturas) {
    const fecha = new Date(capturas[0].fecha);
    const lineas = [];
    if (capturas[0].obraNombre) lineas.push(t('Obra: {o}', { o: capturas[0].obraNombre }));
    lineas.push(fecha.getDate() + ' ' + MESES[fecha.getMonth()] + ' ' + fecha.getFullYear() + ' · ' + textoCantidad(capturas.length));
    const lugares = [...new Set(capturas.map((c) => c.lugar).filter(Boolean))];
    if (lugares.length) lineas.push(lugares.join(' · '));
    capturas.filter((c) => c.comentario).forEach((c) => {
        lineas.push('• ' + horaMinutos(new Date(c.fecha)) + ' ' + (c.alerta ? '⚠ ' : '') + c.comentario);
    });
    lineas.push(t('— Enviado con TIMEDRIVE'));
    return lineas.join('\n');
}

compartirEnviar.addEventListener('click', async () => {
    const elegidas = capturasDiaVisibles.filter((c) => seleccion.has(c.id));
    const archivos = [];
    let sinArchivo = 0;
    elegidas.forEach((c) => {
        const archivo = archivosPreparados.get(c.id);
        if (archivo) archivos.push(new File([archivo], c.nombre, { type: c.mime || archivo.type }));
        else sinArchivo++;
    });

    if (archivos.length === 0) {
        mostrarAviso(t('Estas fotos solo están en Drive. Inicia sesión para compartirlas.'), 5000);
        return;
    }
    if (!navigator.canShare || !navigator.canShare({ files: archivos })) {
        mostrarAviso(t('Este navegador no permite compartir fotos. Ábrelo desde el celular.'), 5000);
        return;
    }
    // WhatsApp en Android: si recibe VARIAS fotos junto con un texto, a veces se queda
    // solo con el texto. Por eso con varias fotos se envían solo las fotos, y el texto
    // se copia al portapapeles para pegarlo en el chat si se quiere.
    const texto = textoCompartirDia(elegidas);
    const varias = archivos.length > 1;
    let textoCopiado = false;
    if (varias && navigator.clipboard) {
        try {
            await navigator.clipboard.writeText(texto);
            textoCopiado = true;
        } catch (error) {
            textoCopiado = false;
        }
    }
    try {
        await navigator.share(varias ? { files: archivos } : { files: archivos, text: texto });
        salirModoCompartir();
        if (sinArchivo) mostrarAviso(tn(sinArchivo, '1 foto no se envió porque solo está en Drive.', '{n} fotos no se enviaron porque solo están en Drive.'), 5000);
        else if (textoCopiado) mostrarAviso(t('El resumen del día quedó copiado: pégalo en el chat si quieres enviarlo.'), 5000);
    } catch (error) {
        // AbortError = la persona cerró el menú de compartir
        if (error.name !== 'AbortError') mostrarAviso(t('No se pudo compartir ({e}).', { e: error.message }), 5000);
    }
});

// Botón "Galería" de la cámara: abre el día de la última captura
async function abrirUltimoDia() {
    const todas = await leerTodasLasCapturas();
    if (todas.length === 0) {
        mostrarPantalla('calendario');
        return;
    }
    abrirDia(claveDia(todas[todas.length - 1].fecha));
}

// ---------- Detalle de una captura ----------

const detalle = document.getElementById('detalle');
const detalleMedio = document.getElementById('detalle-medio');
const detalleInfo = document.getElementById('detalle-info');
const detalleDescargar = document.getElementById('detalle-descargar');
const detalleDrive = document.getElementById('detalle-drive');
const detalleContador = document.getElementById('detalle-contador');
const detalleAnterior = document.getElementById('detalle-anterior');
const detalleSiguiente = document.getElementById('detalle-siguiente');
let urlDetalle = null;
let capturaDetalle = null;
let archivoDetalle = null;    // el archivo listo para compartir (si solo está en Drive, se trae a memoria)
let listaDetalle = [];        // ids de las fotos entre las que se puede deslizar
let indiceDetalle = 0;

// lista = ids en el mismo orden en que se ven (día, evidencias, lugar)
async function abrirDetalle(id, lista) {
    listaDetalle = lista && lista.includes(id) ? lista.slice() : [id];
    indiceDetalle = listaDetalle.indexOf(id);
    await mostrarCapturaDetalle(0);
}

// direccion: 1 = entra desde la derecha, -1 = desde la izquierda, 0 = sin animación
async function mostrarCapturaDetalle(direccion) {
    const c = await leerCaptura(listaDetalle[indiceDetalle]);
    if (!c) return;
    if (urlDetalle) URL.revokeObjectURL(urlDetalle);
    urlDetalle = null;
    capturaDetalle = c;
    archivoDetalle = c.archivo || null;
    detalleMedio.innerHTML = '';

    let medio;
    if (c.archivo && c.tipo === 'video') {
        urlDetalle = URL.createObjectURL(c.archivo);
        medio = document.createElement('video');
        medio.controls = true;
        medio.playsInline = true;
        medio.src = urlDetalle;
    } else {
        medio = document.createElement('img');
        medio.alt = c.nombre;
        if (c.archivo) {
            urlDetalle = URL.createObjectURL(c.archivo);
            medio.src = urlDetalle;
        } else {
            medio.src = c.miniatura; // el archivo completo solo está en Drive
        }
    }
    medio.draggable = false;
    if (direccion) medio.classList.add(direccion > 0 ? 'entra-derecha' : 'entra-izquierda');
    detalleMedio.appendChild(medio);

    // "3 / 8" y flechas (solo si hay más de una)
    const varias = listaDetalle.length > 1;
    detalleContador.textContent = varias ? (indiceDetalle + 1) + ' / ' + listaDetalle.length : '';
    detalleAnterior.hidden = !varias || indiceDetalle === 0;
    detalleSiguiente.hidden = !varias || indiceDetalle === listaDetalle.length - 1;

    // Si la foto solo está en Drive, se trae a memoria para poder compartirla al instante
    if (!archivoDetalle && c.driveId && sesionActiva()) {
        descargarDeDrive(c.driveId)
            .then((archivo) => { if (capturaDetalle === c) archivoDetalle = archivo; })
            .catch((error) => console.log('No se pudo traer de Drive:', error));
    }

    // Solo el comentario y dónde quedó guardada: el resto ya está en el sello de la foto
    detalleInfo.innerHTML = '';
    const etiquetas = [];
    if (c.alerta) etiquetas.push(t('⚠ Alerta'));
    if (c.plantel) etiquetas.push(t('⛑ Plantel técnico'));
    if (etiquetas.length) {
        const fila = document.createElement('p');
        fila.className = 'detalle-etiquetas';
        fila.textContent = etiquetas.join('  ·  ');
        detalleInfo.appendChild(fila);
    }
    if (c.comentario) {
        const comentario = document.createElement('p');
        comentario.className = 'detalle-comentario';
        comentario.textContent = '💬 ' + c.comentario;
        detalleInfo.appendChild(comentario);
    }
    const guardado = document.createElement('p');
    guardado.className = 'detalle-guardado';
    guardado.textContent = textoDondeSeGuardo(c);
    detalleInfo.appendChild(guardado);

    detalleDescargar.hidden = !c.archivo;
    detalleDrive.hidden = !c.driveLink;
    if (c.driveLink) detalleDrive.href = c.driveLink;

    detalle.hidden = false;
}

// "✓ En Google Drive › Obra X › fotos del plantel técnico"
function textoDondeSeGuardo(c) {
    const ruta = [c.obraNombre ? 'TIMEDRIVE · ' + c.obraNombre : CARPETA_DRIVE];
    if (c.plantel) ruta.push(CARPETA_PLANTEL);
    if (c.estado === 'subido') {
        return t('✓ En Google Drive') + ' › ' + ruta.join(' › ') + (c.archivo ? '' : ' ' + t('(sin copia en el celular)'));
    }
    if (c.estado === 'pendiente') {
        return (sesionActiva() ? t('☁ Subiendo a Google Drive') : t('📱 En el celular · se subirá a Drive')) + ' › ' + ruta.join(' › ');
    }
    return t('📱 Guardada solo en este celular');
}

// Eliminar: se borra del celular y, si ya estaba en Drive, va a la papelera de Drive
// (desde la papelera de Drive se puede recuperar durante 30 días)
document.getElementById('detalle-eliminar').addEventListener('click', async () => {
    const c = capturaDetalle;
    if (!c) return;
    if (subiendoIds.has(c.id)) {
        mostrarAviso(t('Espera a que termine de subirse para eliminarla.'));
        return;
    }

    let mensaje = t(c.tipo === 'video' ? '¿Eliminar este video?' : '¿Eliminar esta foto?') + '\n\n';
    if (c.driveId && sesionActiva()) mensaje += t('Se borrará de la app y se enviará a la papelera de Google Drive (se puede recuperar desde ahí durante 30 días).');
    else if (c.driveId) mensaje += t('Se borrará de la app. La copia en Google Drive no se tocará porque no hay sesión iniciada.');
    else mensaje += t('Se borrará de la app. No se puede deshacer.');
    if (!confirm(mensaje)) return;

    if (c.driveId && sesionActiva()) {
        try {
            await enviarAPapeleraDrive(c.driveId);
        } catch (error) {
            if (!confirm(t('No se pudo enviar a la papelera de Drive ({e}).\n¿Eliminarla solo de la app?', { e: error.message }))) return;
        }
    }

    await eliminarCaptura(c.id);
    // Si hay más fotos en la lista, se pasa a la siguiente en vez de cerrar
    listaDetalle.splice(indiceDetalle, 1);
    if (listaDetalle.length) {
        indiceDetalle = Math.min(indiceDetalle, listaDetalle.length - 1);
        mostrarCapturaDetalle(0);
    } else {
        cerrarDetalle();
    }
    await refrescarUltimaMiniatura();
    avisarCambioCapturas();
    mostrarAviso(t('Eliminada.'));
});

function cerrarDetalle() {
    detalle.hidden = true;
    detalleMedio.innerHTML = '';
    if (urlDetalle) URL.revokeObjectURL(urlDetalle);
    urlDetalle = null;
    capturaDetalle = null;
    archivoDetalle = null;
    listaDetalle = [];
}

document.getElementById('detalle-cerrar').addEventListener('click', cerrarDetalle);

// ---------- Deslizar entre fotos ----------

// paso: 1 = la siguiente, -1 = la anterior. Devuelve false si no hay más.
function moverDetalle(paso) {
    const nuevo = indiceDetalle + paso;
    if (nuevo < 0 || nuevo >= listaDetalle.length) return false;
    indiceDetalle = nuevo;
    mostrarCapturaDetalle(paso);
    return true;
}

detalleAnterior.addEventListener('click', () => moverDetalle(-1));
detalleSiguiente.addEventListener('click', () => moverDetalle(1));

// En la computadora: flechas del teclado
document.addEventListener('keydown', (evento) => {
    if (detalle.hidden) return;
    if (evento.key === 'ArrowLeft') moverDetalle(-1);
    if (evento.key === 'ArrowRight') moverDetalle(1);
    if (evento.key === 'Escape') cerrarDetalle();
});

// En el celular: la foto sigue al dedo; si se arrastra lo suficiente, cambia
let arrastreDetalle = null;

detalleMedio.addEventListener('pointerdown', (evento) => {
    if (listaDetalle.length < 2) return;
    // En un video, la parte de abajo es la barra de reproducción: ahí no se desliza
    const medio = detalleMedio.firstElementChild;
    if (medio && medio.tagName === 'VIDEO') {
        const caja = medio.getBoundingClientRect();
        if (evento.clientY > caja.bottom - 60) return;
    }
    arrastreDetalle = { x: evento.clientX, y: evento.clientY, moviendo: false };
});

detalleMedio.addEventListener('pointermove', (evento) => {
    if (!arrastreDetalle) return;
    const dx = evento.clientX - arrastreDetalle.x;
    const dy = evento.clientY - arrastreDetalle.y;
    if (!arrastreDetalle.moviendo) {
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
        arrastreDetalle.moviendo = true;
        detalleMedio.setPointerCapture(evento.pointerId);
    }
    // En la primera o la última foto, se mueve menos (como un resorte)
    const enBorde = (dx > 0 && indiceDetalle === 0) || (dx < 0 && indiceDetalle === listaDetalle.length - 1);
    const medio = detalleMedio.firstElementChild;
    if (medio) {
        medio.style.transition = 'none';
        medio.style.transform = 'translateX(' + (enBorde ? dx / 3 : dx) + 'px)';
    }
});

function terminarArrastreDetalle(evento) {
    if (!arrastreDetalle) return;
    const { moviendo, x } = arrastreDetalle;
    arrastreDetalle = null;
    if (!moviendo) return;
    const dx = evento.clientX - x;
    if (Math.abs(dx) > 60 && moverDetalle(dx < 0 ? 1 : -1)) return;
    // No alcanzó: la foto vuelve a su lugar
    const medio = detalleMedio.firstElementChild;
    if (medio) {
        medio.style.transition = 'transform 0.2s ease';
        medio.style.transform = '';
    }
}

detalleMedio.addEventListener('pointerup', terminarArrastreDetalle);
detalleMedio.addEventListener('pointercancel', terminarArrastreDetalle);

// ---------- Compartir esta foto por WhatsApp ----------

document.getElementById('detalle-compartir').addEventListener('click', () => {
    const c = capturaDetalle;
    if (!c) return;
    if (!archivoDetalle) {
        if (c.driveId && sesionActiva()) mostrarAviso(t('Trayendo la foto de Drive… intenta de nuevo en un momento.'));
        else mostrarAviso(t('Esta foto solo está en Drive. Inicia sesión para compartirla.'), 5000);
        return;
    }
    compartirArchivo(archivoDetalle, c.nombre, c.mime || archivoDetalle.type,
        textoParaCompartir(c, c.comentario, c.alerta, c.obraNombre));
});

detalleDescargar.addEventListener('click', () => {
    if (capturaDetalle && capturaDetalle.archivo) {
        descargarArchivo(capturaDetalle.archivo, capturaDetalle.nombre);
    }
});

// Si cambian las capturas (nueva foto, subida terminada), se actualiza lo que se ve
document.addEventListener('capturas-cambiaron', () => {
    if (pantallaActual === 'calendario') renderCalendario();
    if (pantallaActual === 'dia') renderDia();
    if (pantallaActual === 'evidencias') renderEvidencias();
    if (pantallaActual === 'lugar') renderLugar();
});
