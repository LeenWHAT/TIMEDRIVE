// =====================================================
// PERFIL: cuenta de Google, datos del profesional, obras y guardado
// =====================================================

// ---------- Cuenta de Google ----------

const cuentaAvatar = document.getElementById('cuenta-avatar');
const cuentaNombre = document.getElementById('cuenta-nombre');
const cuentaCorreo = document.getElementById('cuenta-correo');
const botonSesion = document.getElementById('boton-sesion');

function actualizarCuentaUI() {
    if (accessToken && usuarioGoogle) {
        cuentaAvatar.textContent = usuarioGoogle.nombre.charAt(0).toUpperCase();
        cuentaAvatar.classList.add('conectado');
        cuentaNombre.textContent = usuarioGoogle.nombre;
        cuentaCorreo.textContent = usuarioGoogle.correo;
        botonSesion.textContent = t('Cerrar sesión');
        botonSesion.classList.remove('boton-principal');
    } else {
        cuentaAvatar.textContent = 'G';
        cuentaAvatar.classList.remove('conectado');
        cuentaNombre.textContent = t('Sin sesión');
        cuentaCorreo.textContent = t('Inicia sesión para guardar en Google Drive.');
        botonSesion.textContent = t('Iniciar sesión con Google');
        botonSesion.classList.add('boton-principal');
    }
}

botonSesion.addEventListener('click', () => {
    if (accessToken) {
        if (confirm(t('¿Cerrar la sesión de Google?'))) cerrarSesion();
    } else {
        iniciarSesion();
    }
});

// ---------- Mis datos ----------

const campoNombre = document.getElementById('perfil-nombre');
const campoCargo = document.getElementById('perfil-cargo');
const campoCip = document.getElementById('perfil-cip');
const campoEmpresa = document.getElementById('perfil-empresa');
const fotoPerfil = document.getElementById('perfil-foto');
const fotoInicial = document.getElementById('perfil-foto-inicial');
const fotoArchivo = document.getElementById('perfil-foto-archivo');

function renderDatos() {
    campoNombre.value = perfil.nombre;
    campoCargo.value = perfil.cargo;
    campoCip.value = perfil.cip;
    campoEmpresa.value = perfil.empresa;
    if (perfil.foto) {
        fotoPerfil.src = perfil.foto;
        fotoPerfil.hidden = false;
        fotoInicial.hidden = true;
    } else {
        fotoPerfil.hidden = true;
        fotoInicial.hidden = false;
    }
}

// Se guarda solo mientras se escribe
[
    [campoNombre, 'nombre'],
    [campoCargo, 'cargo'],
    [campoCip, 'cip'],
    [campoEmpresa, 'empresa']
].forEach(([campo, clave]) => {
    const evento = campo.tagName === 'SELECT' ? 'change' : 'input';
    campo.addEventListener(evento, () => {
        perfil[clave] = campo.value.trim();
        guardarPerfil();
    });
});

fotoArchivo.addEventListener('change', async () => {
    const archivo = fotoArchivo.files[0];
    if (!archivo) return;
    try {
        perfil.foto = await redimensionarImagen(archivo, 200, 0.8);
        guardarPerfil();
        renderDatos();
    } catch (error) {
        mostrarAviso(t('No se pudo leer esa imagen.'));
    }
    fotoArchivo.value = '';
});

// ---------- Logo de mi empresa ----------
// Se guarda en el celular. Se usa cuando no hay obra o la obra no tiene logo.

const logoEmpresaPrevia = document.getElementById('logo-empresa-previa');
const logoEmpresaArchivo = document.getElementById('logo-empresa-archivo');
const logoEmpresaQuitar = document.getElementById('logo-empresa-quitar');

function renderLogoEmpresa() {
    logoEmpresaPrevia.innerHTML = '';
    if (perfil.logoEmpresa) {
        const img = document.createElement('img');
        img.src = perfil.logoEmpresa;
        img.alt = t('Logo de mi empresa');
        logoEmpresaPrevia.appendChild(img);
    } else {
        logoEmpresaPrevia.textContent = t('Sin logo');
    }
    logoEmpresaQuitar.hidden = !perfil.logoEmpresa;
}

logoEmpresaArchivo.addEventListener('change', async () => {
    const archivo = logoEmpresaArchivo.files[0];
    if (!archivo) return;
    try {
        perfil.logoEmpresa = await redimensionarImagen(archivo, 256, 0.9);
        guardarPerfil();
        cargarLogoObra();      // el sello de la cámara lo usa de inmediato
        renderLogoEmpresa();
        mostrarAviso(t('✅ Logo guardado. Ya aparece en tu cámara.'));
    } catch (error) {
        mostrarAviso(t('No se pudo leer esa imagen.'));
    }
    logoEmpresaArchivo.value = '';
});

logoEmpresaQuitar.addEventListener('click', () => {
    perfil.logoEmpresa = '';
    guardarPerfil();
    cargarLogoObra();
    renderLogoEmpresa();
});

// ---------- Mis obras ----------

const listaObras = document.getElementById('lista-obras');

function renderObras() {
    listaObras.innerHTML = '';

    if (obras.length === 0) {
        const vacio = document.createElement('p');
        vacio.className = 'texto-vacio';
        vacio.textContent = t('Aún no tienes obras. Crea una o abre el enlace de invitación que te envíen.');
        listaObras.appendChild(vacio);
        return;
    }

    obras.forEach((obra) => {
        const fila = document.createElement('div');
        fila.className = 'obra' + (obra.id === obraActivaId ? ' activa' : '');
        fila.innerHTML =
            '<span class="obra-logo"></span>' +
            '<span class="obra-datos"><strong></strong><small></small></span>' +
            '<span class="obra-acciones"></span>';

        const logo = fila.querySelector('.obra-logo');
        if (obra.logo) {
            const img = document.createElement('img');
            img.src = obra.logo;
            img.alt = '';
            logo.appendChild(img);
        } else {
            logo.textContent = t('Sin logo');
        }

        fila.querySelector('strong').textContent = obra.nombre;
        fila.querySelector('small').textContent =
            (obra.rol === 'creador' ? t('Creada por ti') : t('Miembro')) +
            (obra.id === obraActivaId ? ' · ' + t('Activa en la cámara') : '');

        const acciones = fila.querySelector('.obra-acciones');
        const usar = document.createElement('button');
        if (obra.id === obraActivaId) {
            usar.textContent = t('Activa');
            usar.className = 'usar-activa';
            usar.addEventListener('click', () => {
                activarObra(null);
                renderObras();
            });
        } else {
            usar.textContent = t('Usar');
            usar.addEventListener('click', () => {
                activarObra(obra.id);
                renderObras();
                mostrarAviso(t('Obra activa: {o}', { o: obra.nombre }));
            });
        }
        acciones.appendChild(usar);

        if (obra.rol === 'creador') {
            const invitar = document.createElement('button');
            invitar.textContent = t('Invitar');
            invitar.addEventListener('click', () => abrirInvitar(obra));
            acciones.appendChild(invitar);
        }

        listaObras.appendChild(fila);
    });
}

// ---------- Crear obra ----------

const obraNombre = document.getElementById('obra-nombre');
const obraLogo = document.getElementById('obra-logo');
const obraLogoPrevia = document.getElementById('obra-logo-previa');
const botonCrearObra = document.getElementById('obra-crear');
let logoNuevaObra = null;       // logo para el sello (hasta 256 px)
let logoNuevaObraChico = null;  // logo pequeño para el enlace de invitación

document.getElementById('boton-crear-obra').addEventListener('click', () => {
    obraNombre.value = '';
    obraLogo.value = '';
    obraLogoPrevia.hidden = true;
    logoNuevaObra = null;
    logoNuevaObraChico = null;
    abrirHoja('hoja-crear-obra');
});

obraLogo.addEventListener('change', async () => {
    const archivo = obraLogo.files[0];
    if (!archivo) return;
    try {
        logoNuevaObra = await redimensionarImagen(archivo, 256, 0.9);
        logoNuevaObraChico = await redimensionarImagen(archivo, 128, 0.8);
        obraLogoPrevia.src = logoNuevaObra;
        obraLogoPrevia.hidden = false;
    } catch (error) {
        mostrarAviso(t('No se pudo leer esa imagen.'));
    }
});

botonCrearObra.addEventListener('click', async () => {
    const nombre = obraNombre.value.trim();
    if (!nombre) {
        mostrarAviso(t('Escribe el nombre de la obra.'));
        return;
    }
    if (!sesionActiva()) {
        mostrarAviso(t('Inicia sesión con Google: la obra se crea como una carpeta en tu Drive.'), 5000);
        return;
    }

    botonCrearObra.disabled = true;
    botonCrearObra.textContent = t('Creando…');
    try {
        const id = await crearObraEnDrive(nombre, logoNuevaObra);
        obras.push({
            id: id,
            nombre: nombre,
            logo: logoNuevaObra,
            logoChico: logoNuevaObraChico,
            rol: 'creador'
        });
        activarObra(id);
        cerrarHoja('hoja-crear-obra');
        renderObras();
        mostrarAviso(t('✅ Obra creada y activa en la cámara. Ahora invita a tu equipo.'), 5000);
    } catch (error) {
        mostrarAviso(t('No se pudo crear la obra ({e}).', { e: error.message }), 6000);
    } finally {
        botonCrearObra.disabled = false;
        botonCrearObra.textContent = t('Crear obra');
    }
});

// ---------- Invitar ----------

const invitarTitulo = document.getElementById('invitar-titulo');
const invitarCorreos = document.getElementById('invitar-correos');
const botonInvitar = document.getElementById('invitar-enviar');
let obraParaInvitar = null;

// Enlace que abre la app con la obra. El nombre y el logo pequeño van después
// del "#", una parte del enlace que nunca se envía a ningún servidor.
function enlaceInvitacion(obra) {
    const base = location.origin + location.pathname;
    const datos = { n: obra.nombre, l: obra.logoChico || '' };
    return base + '?obra=' + encodeURIComponent(obra.id) + '#' + encodeURIComponent(JSON.stringify(datos));
}

function abrirInvitar(obra) {
    obraParaInvitar = obra;
    invitarTitulo.textContent = t('Invitar a {o}', { o: obra.nombre });
    invitarCorreos.value = '';
    abrirHoja('hoja-invitar');
}

botonInvitar.addEventListener('click', async () => {
    const correos = invitarCorreos.value.split(/[\s,;]+/).map((c) => c.trim()).filter(Boolean);
    if (correos.length === 0) {
        mostrarAviso(t('Escribe al menos un correo.'));
        return;
    }
    if (!sesionActiva()) {
        mostrarAviso(t('Inicia sesión con Google para dar acceso.'));
        return;
    }

    botonInvitar.disabled = true;
    const enlace = enlaceInvitacion(obraParaInvitar);
    const fallidos = [];
    for (const correo of correos) {
        try {
            await darAccesoAObra(obraParaInvitar, correo, enlace);
        } catch (error) {
            fallidos.push(correo + ' (' + error.message + ')');
        }
    }
    botonInvitar.disabled = false;

    if (fallidos.length) {
        mostrarAviso(t('No se pudo invitar a: {l}', { l: fallidos.join(', ') }), 8000);
    } else {
        invitarCorreos.value = '';
        mostrarAviso(t('✅ Acceso dado. Google les envió un correo con el enlace.'), 5000);
    }
});

// Compartir el enlace (en el celular abre WhatsApp, etc.; en la PC lo copia)
document.getElementById('invitar-compartir').addEventListener('click', async () => {
    const enlace = enlaceInvitacion(obraParaInvitar);
    const texto = t('Únete a la obra "{o}" en TIMEDRIVE', { o: obraParaInvitar.nombre });
    try {
        if (navigator.share) {
            await navigator.share({ title: 'TIMEDRIVE', text: texto, url: enlace });
        } else {
            await navigator.clipboard.writeText(enlace);
            mostrarAviso(t('Enlace copiado. Pégalo en WhatsApp o en un correo.'));
        }
    } catch (error) {
        if (error.name !== 'AbortError') mostrarAviso(t('No se pudo compartir el enlace.'));
    }
});

// ---------- Invitación recibida ----------

let invitacionPendiente = null; // { id, nombre, logo }

// Al abrir la app, se revisa si el enlace trae una invitación
function revisarInvitacion() {
    const parametros = new URLSearchParams(location.search);
    const id = parametros.get('obra');
    if (!id) return;

    let datos = {};
    try {
        datos = JSON.parse(decodeURIComponent(location.hash.slice(1)));
    } catch (error) {
        datos = {};
    }
    invitacionPendiente = { id: id, nombre: datos.n || t('Obra compartida'), logo: datos.l || '' };

    // Quitar la invitación de la barra de direcciones
    history.replaceState(null, '', location.pathname);

    if (obras.some((obra) => obra.id === id)) {
        activarObra(id);
        mostrarAviso(t('Ya eras parte de esta obra. Quedó activa en la cámara.'));
        return;
    }

    document.getElementById('invitacion-nombre').textContent = invitacionPendiente.nombre;
    const logo = document.getElementById('invitacion-logo');
    logo.hidden = !invitacionPendiente.logo;
    if (invitacionPendiente.logo) logo.src = invitacionPendiente.logo;
    abrirHoja('hoja-invitacion');
}

document.getElementById('invitacion-unirme').addEventListener('click', completarUnion);

async function completarUnion() {
    if (!invitacionPendiente) return;
    if (!GOOGLE_API_KEY) {
        mostrarAviso(t('Falta configurar la clave de API de Google (GOOGLE_API_KEY en google.js) para unirse a obras.'), 8000);
        return;
    }
    if (!sesionActiva()) {
        iniciarSesion(completarUnion);
        return;
    }

    try {
        const carpeta = await confirmarCarpetaConPicker(invitacionPendiente.id);
        if (!carpeta) {
            mostrarAviso(t('No se completó la unión a la obra.'));
            return;
        }
        if (carpeta.id !== invitacionPendiente.id) {
            mostrarAviso(t('Elegiste otra carpeta. Vuelve a abrir el enlace y elige la carpeta de la obra.'), 6000);
            return;
        }
        obras.push({
            id: carpeta.id,
            nombre: invitacionPendiente.nombre,
            logo: invitacionPendiente.logo,
            logoChico: invitacionPendiente.logo,
            rol: 'miembro'
        });
        activarObra(carpeta.id);
        cerrarHoja('hoja-invitacion');
        mostrarAviso(t('✅ Te uniste a "{o}". Su logo ya aparece en tu cámara.', { o: invitacionPendiente.nombre }), 5000);
        invitacionPendiente = null;
        renderObras();
    } catch (error) {
        mostrarAviso(t('No se pudo abrir la ventana de Google ({e}).', { e: error.message || error }), 6000);
    }
}

// ---------- Guardado ----------

const radiosGuardado = document.querySelectorAll('input[name="guardado"]');
const ajusteCopia = document.getElementById('ajuste-copia');
const ajusteWifi = document.getElementById('ajuste-wifi');
const ajusteCalidad = document.getElementById('ajuste-calidad');
const botonSubirPendientes = document.getElementById('boton-subir-pendientes');

async function renderGuardado() {
    radiosGuardado.forEach((radio) => { radio.checked = radio.value === ajustes.guardado; });
    ajusteCopia.checked = ajustes.copiaLocal;
    ajusteWifi.checked = ajustes.soloWifi;
    ajusteCalidad.value = ajustes.calidad;

    const pendientes = await contarPendientes();
    botonSubirPendientes.textContent = pendientes
        ? t('Subir pendientes ({n})', { n: pendientes })
        : t('No hay pendientes');
    botonSubirPendientes.disabled = pendientes === 0;
}

radiosGuardado.forEach((radio) => {
    radio.addEventListener('change', () => {
        ajustes.guardado = radio.value;
        guardarAjustes();
    });
});

ajusteCopia.addEventListener('change', () => {
    ajustes.copiaLocal = ajusteCopia.checked;
    guardarAjustes();
});

ajusteWifi.addEventListener('change', () => {
    ajustes.soloWifi = ajusteWifi.checked;
    guardarAjustes();
});

ajusteCalidad.addEventListener('change', () => {
    ajustes.calidad = ajusteCalidad.value;
    guardarAjustes();
});

botonSubirPendientes.addEventListener('click', () => procesarCola(true));

document.addEventListener('capturas-cambiaron', () => {
    if (pantallaActual === 'perfil') renderGuardado();
});

// ---------- Pantalla completa ----------

function renderPerfil() {
    actualizarCuentaUI();
    renderDatos();
    renderLogoEmpresa();
    renderObras();
    renderGuardado();
}
