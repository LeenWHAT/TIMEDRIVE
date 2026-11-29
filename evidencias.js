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

// Círculo con la foto de la persona o su inicial
function crearAvatar(nombre, foto, clase = '') {
    const avatar = document.createElement('span');
    avatar.className = 'avatar-persona ' + clase;
    avatar.title = nombre || 'Sin nombre';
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
        item.className = 'tira-item' + (c.tipo === 'video' ? ' es-video' : '') + (c.alerta ? ' es-alerta' : '');
        item.setAttribute('aria-label', (c.tipo === 'video' ? 'Video' : 'Foto') + ' de las ' + horaMinutos(new Date(c.fecha)));
        const img = document.createElement('img');
        img.src = c.miniatura;
        img.alt = '';
        const hora = document.createElement('span');
        hora.className = 'tira-hora';
        hora.textContent = horaMinutos(new Date(c.fecha));
        item.append(img, hora);
        item.addEventListener('click', () => abrirDetalle(c.id));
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

    // Cabecera de la obra
    evidenciasNombre.textContent = obra ? obra.nombre : 'Sin obra';
    evidenciasLogo.innerHTML = '';
    if (obra && obra.logo) {
        const img = document.createElement('img');
        img.src = obra.logo;
        img.alt = '';
        evidenciasLogo.appendChild(img);
    } else {
        evidenciasLogo.textContent = 'Sin logo';
    }

    const capturas = (await capturasDeLaObra()).filter((c) => claveDia(c.fecha) === dia);
    const alertas = capturas.filter((c) => c.alerta).length;
    evidenciasResumen.textContent =
        mayusculaInicial(DIAS_LARGOS[fecha.getDay()]) + ' ' + fecha.getDate() + ' de ' + MESES_LARGOS[fecha.getMonth()] +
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
        'Mis evidencias',
        perfil.cargo || 'Completa tu cargo en Perfil',
        crearAvatar(perfil.nombre || (usuarioGoogle && usuarioGoogle.nombre), perfil.foto || (usuarioGoogle && usuarioGoogle.foto)),
        mias
    ));
    const misFotos = mias.filter((c) => c.tipo === 'foto').reverse();
    const misVideos = mias.filter((c) => c.tipo === 'video').reverse();
    miGrupo.appendChild(subtitulo('Fotos', misFotos.length));
    miGrupo.appendChild(misFotos.length ? crearTira(misFotos) : vacio('Sin fotos este día.'));
    miGrupo.appendChild(subtitulo('Videos', misVideos.length));
    miGrupo.appendChild(misVideos.length ? crearTira(misVideos) : vacio('Sin videos este día.'));
    gruposEvidencias.appendChild(miGrupo);

    // 2. Los demás integrantes
    otros.forEach((lista) => {
        const persona = lista[lista.length - 1];
        const grupo = document.createElement('section');
        grupo.className = 'grupo';
        grupo.appendChild(cabeceraGrupo(
            persona.autorCargo || persona.autorNombre || 'Integrante',
            persona.autorNombre || '',
            crearAvatar(persona.autorNombre, persona.autorFoto),
            lista
        ));
        grupo.appendChild(crearTira(lista.slice().reverse()));
        gruposEvidencias.appendChild(grupo);
    });

    evidenciasPie.textContent = otros.length === 0
        ? 'Las evidencias de los demás integrantes aparecerán aquí cuando se active la sincronización del equipo con Drive.'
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
    const ultima = capturas.length ? ' · última ' + horaMinutos(new Date(capturas[capturas.length - 1].fecha)) : '';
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

    const miNombre = perfil.nombre || (usuarioGoogle && usuarioGoogle.nombre) || 'Yo';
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
            ? 'Invita a tu equipo desde Perfil › Mis obras.'
            : 'Solo tú por ahora.';
        colaboradoresCaja.appendChild(ayuda);
    }
}

// Cada minuto se vuelve a ordenar (quien tomó la última foto sube)
setInterval(() => {
    if (pantallaActual === 'evidencias') renderEvidencias();
}, 60000);
