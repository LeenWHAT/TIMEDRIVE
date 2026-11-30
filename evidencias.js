// =====================================================
// EVIDENCIAS DE LA OBRA (TIMEDRIVE COWORKER)
// Banner, logo y nombre de la obra, colaboradores y las evidencias del día
// agrupadas por persona: primero las mías (fotos y videos), después las de
// los demás, ordenadas por quién tomó la última captura.
// =====================================================

const evidenciasLogo = document.getElementById('evidencias-logo');
const evidenciasNombre = document.getElementById('evidencias-nombre');
const evidenciasResumen = document.getElementById('evidencias-resumen');
const colaboradoresCaja = document.getElementById('colaboradores');
const gruposEvidencias = document.getElementById('grupos-evidencias');
const evidenciasPie = document.getElementById('evidencias-pie');

let diaEvidencias = null;
const colaboradoresDrive = {};   // obraId → lista de personas con acceso (si se pudo leer)

function abrirEvidencias(dia) {
    diaEvidencias = dia;
    mostrarPantalla('evidencias');
    renderEvidencias();
}

document.getElementById('evidencias-volver').addEventListener('click', () => mostrarPantalla('calendario'));

// Compartir por WhatsApp: abre las fotos del día con todas marcadas
document.getElementById('evidencias-compartir').addEventListener('click', () => {
    compartirFotosDelDia(diaEvidencias || claveDia(Date.now()));
});

// Círculo con la foto de la persona o su inicial
function crearAvatar(nombre, foto, clase = '') {
    const avatar = document.createElement('span');
    avatar.className = 'avatar-persona ' + clase;
    avatar.title = nombre || t('Sin nombre');
    if (foto) {
        const img = document.createElement('img');
        img.src = foto;
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        avatar.appendChild(img);
    } else {
        avatar.textContent = (nombre || '?').trim().charAt(0).toUpperCase() || '?';
    }
    return avatar;
}

// Tira horizontal de miniaturas
function crearTira(capturas) {
    const tira = document.createElement('div');
    tira.className = 'tira-horizontal';
    capturas.forEach((c) => {
        const item = document.createElement('button');
        item.className = 'tira-item' + (c.tipo === 'video' ? ' es-video' : '') +
            (c.alerta ? ' es-alerta' : '') + (c.plantel ? ' es-plantel' : '');
        item.setAttribute('aria-label', t(c.tipo === 'video' ? 'Video de las {h}' : 'Foto de las {h}', { h: horaMinutos(new Date(c.fecha)) }));
        const img = document.createElement('img');
        img.src = c.miniatura;
        img.alt = '';
        const hora = document.createElement('span');
        hora.className = 'tira-hora';
        hora.textContent = horaMinutos(new Date(c.fecha));
        item.append(img, hora);
        item.addEventListener('click', () => abrirDetalle(c.id, capturas.map((x) => x.id)));
        tira.appendChild(item);
    });
    return tira;
}

// Capturas del equipo: por ahora solo existen las de este celular (las mías).
// Cuando se active la sincronización con Drive llegarán con deEquipo = true.
function esMia(captura) {
    return !captura.deEquipo;
}

async function renderEvidencias() {
    const obra = obraActiva();
    const dia = diaEvidencias || claveDia(Date.now());
    const fecha = fechaDeClave(dia);

    // Portada (foto de fondo del banner)
    aplicarPortada(bannerImg, obra && obra.portada, obra && obra.portadaPos);
    document.getElementById('banner-editar').hidden = !obra;

    // Cabecera de la obra
    evidenciasNombre.textContent = obra ? obra.nombre : t('Sin obra');
    evidenciasLogo.innerHTML = '';
    if (obra && obra.logo) {
        const img = document.createElement('img');
        img.src = obra.logo;
        img.alt = '';
        evidenciasLogo.appendChild(img);
    } else {
        evidenciasLogo.textContent = t('Sin logo');
    }

    const capturas = (await capturasDeLaObra()).filter((c) => claveDia(c.fecha) === dia);
    const alertas = capturas.filter((c) => c.alerta).length;
    document.getElementById('evidencias-compartir').hidden = capturas.length === 0;
    evidenciasResumen.textContent =
        mayusculaInicial(DIAS_LARGOS[fecha.getDay()]) + ' ' + textoDiaMes(fecha) +
        ' · ' + textoCantidad(capturas.length) + (alertas ? ' · ⚠ ' + alertas : '');

    // Agrupar por persona
    const mias = capturas.filter(esMia);
    const delEquipo = {};
    capturas.filter((c) => !esMia(c)).forEach((c) => {
        const clave = c.autorCorreo || c.autorNombre || 'desconocido';
        (delEquipo[clave] = delEquipo[clave] || []).push(c);
    });
    // Los demás se ordenan por quién tomó la ÚLTIMA captura (el más reciente primero)
    const otros = Object.values(delEquipo).sort((a, b) =>
        Math.max(...b.map((c) => c.fecha)) - Math.max(...a.map((c) => c.fecha)));

    renderColaboradores(obra, otros);

    gruposEvidencias.innerHTML = '';

    // 1. Mis evidencias: fotos y videos por separado
    const miGrupo = document.createElement('section');
    miGrupo.className = 'grupo';
    miGrupo.appendChild(cabeceraGrupo(
        t('Mis evidencias'),
        perfil.cargo ? t(perfil.cargo) : t('Completa tu cargo en Perfil'),
        crearAvatar(perfil.nombre || (usuarioGoogle && usuarioGoogle.nombre), perfil.foto || (usuarioGoogle && usuarioGoogle.foto)),
        mias
    ));
    const misFotos = mias.filter((c) => c.tipo === 'foto').reverse();
    const misVideos = mias.filter((c) => c.tipo === 'video').reverse();
    miGrupo.appendChild(subtitulo(t('Fotos'), misFotos.length));
    miGrupo.appendChild(misFotos.length ? crearTira(misFotos) : vacio(t('Sin fotos este día.')));
    miGrupo.appendChild(subtitulo(t('Videos'), misVideos.length));
    miGrupo.appendChild(misVideos.length ? crearTira(misVideos) : vacio(t('Sin videos este día.')));
    gruposEvidencias.appendChild(miGrupo);

    // 2. Los demás integrantes
    otros.forEach((lista) => {
        const persona = lista[lista.length - 1];
        const grupo = document.createElement('section');
        grupo.className = 'grupo';
        grupo.appendChild(cabeceraGrupo(
            (persona.autorCargo && t(persona.autorCargo)) || persona.autorNombre || t('Integrante'),
            persona.autorNombre || '',
            crearAvatar(persona.autorNombre, persona.autorFoto),
            lista
        ));
        grupo.appendChild(crearTira(lista.slice().reverse()));
        gruposEvidencias.appendChild(grupo);
    });

    evidenciasPie.textContent = otros.length === 0
        ? t('Las evidencias de los demás integrantes aparecerán aquí cuando se active la sincronización del equipo con Drive.')
        : '';
}

function cabeceraGrupo(titulo, detalle, avatar, capturas) {
    const cabecera = document.createElement('div');
    cabecera.className = 'grupo-cabecera';
    const textos = document.createElement('div');
    textos.className = 'grupo-textos';
    const fuerte = document.createElement('strong');
    fuerte.textContent = titulo;
    const chico = document.createElement('small');
    const ultima = capturas.length ? ' · ' + t('última {h}', { h: horaMinutos(new Date(capturas[capturas.length - 1].fecha)) }) : '';
    chico.textContent = (detalle || '') + ultima;
    textos.append(fuerte, chico);
    cabecera.append(avatar, textos);
    return cabecera;
}

function subtitulo(texto, cantidad) {
    const p = document.createElement('p');
    p.className = 'grupo-subtitulo';
    p.textContent = texto + ' (' + cantidad + ')';
    return p;
}

function vacio(texto) {
    const p = document.createElement('p');
    p.className = 'grupo-vacio';
    p.textContent = texto;
    return p;
}

// Colaboradores: yo, quienes tienen evidencias y (si creé la obra) quienes tienen acceso en Drive
async function renderColaboradores(obra, otros) {
    colaboradoresCaja.innerHTML = '';
    const vistos = new Set();

    const miNombre = perfil.nombre || (usuarioGoogle && usuarioGoogle.nombre) || t('Yo');
    colaboradoresCaja.appendChild(crearAvatar(miNombre, perfil.foto || (usuarioGoogle && usuarioGoogle.foto), 'soy-yo'));
    if (usuarioGoogle) vistos.add(usuarioGoogle.correo);

    otros.forEach((lista) => {
        const p = lista[lista.length - 1];
        const clave = p.autorCorreo || p.autorNombre;
        if (vistos.has(clave)) return;
        vistos.add(clave);
        colaboradoresCaja.appendChild(crearAvatar(p.autorNombre, p.autorFoto));
    });

    // Personas con acceso a la carpeta (solo lo puede leer quien creó la obra)
    if (obra && obra.rol === 'creador' && sesionActiva()) {
        if (!colaboradoresDrive[obra.id]) {
            try {
                colaboradoresDrive[obra.id] = await listarColaboradoresDrive(obra);
            } catch (error) {
                colaboradoresDrive[obra.id] = [];
            }
        }
        colaboradoresDrive[obra.id].forEach((p) => {
            if (vistos.has(p.emailAddress)) return;
            vistos.add(p.emailAddress);
            colaboradoresCaja.appendChild(crearAvatar(p.displayName || p.emailAddress, p.photoLink));
        });
    }

    if (colaboradoresCaja.children.length === 1) {
        const ayuda = document.createElement('span');
        ayuda.className = 'colaboradores-ayuda';
        ayuda.textContent = obra && obra.rol === 'creador'
            ? t('Invita a tu equipo desde Perfil › Mis obras.')
            : t('Solo tú por ahora.');
        colaboradoresCaja.appendChild(ayuda);
    }
}

// =====================================================
// FOTO DE PORTADA DEL BANNER
// Se guarda en esta obra (en el celular) con su posición y zoom:
//   portadaPos = { x: 0–100, y: 0–100, zoom: 1–3 }
// x / y indican qué parte de la foto queda al centro (50, 50 = centrada).
// =====================================================

const bannerImg = document.getElementById('banner-img');
const portadaImg = document.getElementById('portada-img');
const portadaEditor = document.getElementById('portada-editor');
const portadaVacia = document.getElementById('portada-vacia');
const portadaZoom = document.getElementById('portada-zoom');

let portadaTemporal = null;                      // foto elegida (aún sin guardar)
let posTemporal = { x: 50, y: 50, zoom: 1 };

function aplicarPortada(img, foto, pos) {
    if (!foto) {
        img.hidden = true;
        img.removeAttribute('src');
        return;
    }
    const p = pos || { x: 50, y: 50, zoom: 1 };
    img.src = foto;
    img.style.objectPosition = p.x + '% ' + p.y + '%';
    img.style.transformOrigin = p.x + '% ' + p.y + '%';
    img.style.transform = 'scale(' + p.zoom + ')';
    img.hidden = false;
}

function pintarEditorPortada() {
    aplicarPortada(portadaImg, portadaTemporal, posTemporal);
    portadaVacia.hidden = Boolean(portadaTemporal);
    portadaZoom.value = posTemporal.zoom;
}

document.getElementById('banner-editar').addEventListener('click', () => {
    const obra = obraActiva();
    if (!obra) return;
    portadaTemporal = obra.portada || null;
    posTemporal = Object.assign({ x: 50, y: 50, zoom: 1 }, obra.portadaPos);
    pintarEditorPortada();
    abrirHoja('hoja-portada');
});

document.getElementById('portada-archivo').addEventListener('change', async (evento) => {
    const archivo = evento.target.files[0];
    if (!archivo) return;
    try {
        // 1400 px de lado: buena calidad sin ocupar mucho espacio
        portadaTemporal = await redimensionarImagen(archivo, 1400, 0.82);
        posTemporal = { x: 50, y: 50, zoom: 1 };
        pintarEditorPortada();
    } catch (error) {
        mostrarAviso(t('No se pudo leer esa imagen.'));
    }
    evento.target.value = '';
});

portadaZoom.addEventListener('input', () => {
    posTemporal.zoom = Number(portadaZoom.value);
    pintarEditorPortada();
});

document.getElementById('portada-centrar').addEventListener('click', () => {
    posTemporal = { x: 50, y: 50, zoom: 1 };
    pintarEditorPortada();
});

document.getElementById('portada-quitar').addEventListener('click', () => {
    portadaTemporal = null;
    pintarEditorPortada();
});

// Arrastrar con el dedo (o el mouse) para mover la foto
let arrastre = null;

portadaEditor.addEventListener('pointerdown', (evento) => {
    if (!portadaTemporal) return;
    arrastre = { x: evento.clientX, y: evento.clientY, inicio: Object.assign({}, posTemporal) };
    portadaEditor.setPointerCapture(evento.pointerId);
});

portadaEditor.addEventListener('pointermove', (evento) => {
    if (!arrastre) return;
    const caja = portadaEditor.getBoundingClientRect();
    // Mover la foto hacia la derecha muestra más de su lado izquierdo (el % baja)
    const dx = (evento.clientX - arrastre.x) / caja.width * 100 / posTemporal.zoom;
    const dy = (evento.clientY - arrastre.y) / caja.height * 100 / posTemporal.zoom;
    posTemporal.x = Math.min(100, Math.max(0, arrastre.inicio.x - dx));
    posTemporal.y = Math.min(100, Math.max(0, arrastre.inicio.y - dy));
    pintarEditorPortada();
});

['pointerup', 'pointercancel'].forEach((tipo) => {
    portadaEditor.addEventListener(tipo, () => { arrastre = null; });
});

document.getElementById('portada-guardar').addEventListener('click', () => {
    const obra = obraActiva();
    if (!obra) return;
    obra.portada = portadaTemporal;
    obra.portadaPos = portadaTemporal ? Object.assign({}, posTemporal) : null;
    guardarObras();
    cerrarHoja('hoja-portada');
    renderEvidencias();
});

// Cada minuto se vuelve a ordenar (quien tomó la última foto sube)
setInterval(() => {
    if (pantallaActual === 'evidencias') renderEvidencias();
}, 60000);
