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
let ordenAscendente = true;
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

async function abrirDia(clave) {
    diaAbierto = clave;
    diaSeleccionado = clave;
    const fecha = fechaDeClave(clave);
    mesVisible = new Date(fecha.getFullYear(), fecha.getMonth(), 1);
    mostrarPantalla('dia');
    await renderDia();
}

async function renderDia() {
    if (!diaAbierto) return;
    capturasCalendario = await capturasDeLaObra();
    const capturas = capturasCalendario.filter((c) => claveDia(c.fecha) === diaAbierto);
    if (!ordenAscendente) capturas.reverse();

    const fecha = fechaDeClave(diaAbierto);
    diaTitulo.textContent = textoDiaMes(fecha);
    diaSubtitulo.textContent = mayusculaInicial(DIAS_LARGOS[fecha.getDay()]) + ' · ' +
        fecha.getFullYear() + ' · ' + textoCantidad(capturas.length);

    ordenBoton.textContent = t('Hora de captura') + ' ' + (ordenAscendente ? '↑' : '↓');
    ordenTexto.textContent = ordenAscendente ? t('De primera a última') : t('De última a primera');

    listaDia.innerHTML = '';
    capturas.forEach((c) => listaDia.appendChild(crearTarjetaFoto(c)));

    const pendientes = capturas.filter((c) => c.estado === 'pendiente').length;
    diaPie.textContent = pendientes
        ? tn(pendientes, '1 captura pendiente de subir a Drive.', '{n} capturas pendientes de subir a Drive.')
        : '';
}

function crearTarjetaFoto(c) {
    const tarjeta = document.createElement('button');
    tarjeta.className = 'tarjeta-foto';
    tarjeta.innerHTML =
        '<div class="tarjeta-foto-imagen"><img alt=""></div>' +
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

    tarjeta.addEventListener('click', () => abrirDetalle(c.id));
    return tarjeta;
}

ordenBoton.addEventListener('click', () => {
    ordenAscendente = !ordenAscendente;
    renderDia();
});

document.getElementById('volver-calendario').addEventListener('click', () => mostrarPantalla('calendario'));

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
let urlDetalle = null;
let capturaDetalle = null;

async function abrirDetalle(id) {
    const c = await leerCaptura(id);
    if (!c) return;
    capturaDetalle = c;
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
    detalleMedio.appendChild(medio);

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
    cerrarDetalle();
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
}

document.getElementById('detalle-cerrar').addEventListener('click', cerrarDetalle);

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
