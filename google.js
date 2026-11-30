// =====================================================
// INICIO DE SESIÓN CON GOOGLE
// Usa "Google Identity Services" (el script de accounts.google.com en index.html).
// Al iniciar sesión, Google nos da un "access token": una llave temporal
// (dura 1 hora) que permite subir archivos al Drive del usuario.
// =====================================================

// ID de cliente de Google Cloud. No es secreto: es normal que esté en el código.
const GOOGLE_CLIENT_ID = '7813083773-e3n4tdkg0l0elrq55rmoo5po8qmlpq85.apps.googleusercontent.com';

// Clave de API de Google (solo para unirse a una obra con el "Google Picker").
// Tampoco es secreta, pero conviene restringirla a tu dominio en Google Cloud.
// Ver las instrucciones para crearla. Mientras esté vacía, unirse a una obra no funciona.
const GOOGLE_API_KEY = '';

// Número del proyecto de Google Cloud (es la primera parte del ID de cliente)
const PROYECTO_NUMERO = GOOGLE_CLIENT_ID.split('-')[0];

// Permisos que pedimos:
//  - drive.file: SOLO los archivos que cree o abra esta app (no puede ver el resto de tu Drive)
//  - openid email profile: el nombre y el correo, para mostrar quién inició sesión
const GOOGLE_SCOPES = 'https://www.googleapis.com/auth/drive.file openid email profile';

let tokenClient = null;   // el objeto de Google que abre la ventana de inicio de sesión
let accessToken = null;   // la llave temporal (solo en memoria, no se guarda en el disco)
let tokenExpira = 0;      // momento en que vence la llave (en milisegundos)
let usuarioGoogle = null; // { nombre, correo, foto }
let accionTrasLogin = null; // algo que hacer apenas se inicie sesión (ej.: unirse a una obra)

function iniciarSesion(despues) {
    if (!window.google || !google.accounts || !google.accounts.oauth2) {
        mostrarAviso(t('Google todavía está cargando. Intenta de nuevo en unos segundos.'));
        return;
    }
    accionTrasLogin = despues || null;

    // Se crea una sola vez, la primera vez que alguien inicia sesión
    if (!tokenClient) {
        tokenClient = google.accounts.oauth2.initTokenClient({
            client_id: GOOGLE_CLIENT_ID,
            scope: GOOGLE_SCOPES,
            callback: alRecibirToken,
            error_callback: (error) => {
                // Por ejemplo, si el usuario cierra la ventana de Google
                mostrarAviso(t('No se completó el inicio de sesión ({e}).', { e: error.type }));
            }
        });
    }
    tokenClient.requestAccessToken();
}

// Google llama a esta función cuando el usuario acepta (o rechaza) los permisos
async function alRecibirToken(respuesta) {
    if (respuesta.error) {
        mostrarAviso(t('Google rechazó el inicio de sesión: {e}', { e: respuesta.error }));
        return;
    }

    // Revisar que el usuario haya aceptado el permiso de Drive
    if (!google.accounts.oauth2.hasGrantedAllScopes(respuesta,
        'https://www.googleapis.com/auth/drive.file')) {
        mostrarAviso(t('Necesitas aceptar el permiso de Google Drive para guardar las fotos.'), 6000);
        return;
    }

    accessToken = respuesta.access_token;
    tokenExpira = Date.now() + respuesta.expires_in * 1000;

    await cargarUsuario();
    actualizarCuentaUI();
    mostrarAviso(t('✅ Sesión iniciada. Tus capturas se guardarán en Google Drive.'));

    procesarCola();
    if (accionTrasLogin) {
        const accion = accionTrasLogin;
        accionTrasLogin = null;
        accion();
    }
}

// Pide a Google el nombre, correo y foto de quien inició sesión
async function cargarUsuario() {
    try {
        const respuesta = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: 'Bearer ' + accessToken }
        });
        const datos = await respuesta.json();
        usuarioGoogle = {
            nombre: datos.name || datos.given_name || 'Cuenta de Google',
            correo: datos.email || '',
            foto: datos.picture || ''
        };
    } catch (error) {
        usuarioGoogle = { nombre: 'Cuenta de Google', correo: '', foto: '' };
    }
}

function cerrarSesion() {
    if (accessToken && window.google) {
        google.accounts.oauth2.revoke(accessToken, () => {}); // anula la llave en Google
    }
    accessToken = null;
    tokenExpira = 0;
    usuarioGoogle = null;
    carpetaId = null;
    actualizarCuentaUI();
    avisarCambioCapturas();
    mostrarAviso(t('Sesión cerrada. Las capturas quedarán pendientes en el celular.'));
}

// true si la llave existe y no está por vencer (deja 1 minuto de margen)
function sesionActiva() {
    return accessToken !== null && Date.now() < tokenExpira - 60000;
}

// =====================================================
// GOOGLE DRIVE: carpetas y subida de fotos y videos
// =====================================================

const CARPETA_DRIVE = 'fotos obra';  // carpeta por defecto cuando no hay obra activa
let carpetaId = null;                // se recuerda el ID para no buscarla cada vez

// Lee el mensaje de error que devuelve Google
async function mensajeError(respuesta) {
    try {
        const datos = await respuesta.json();
        return datos.error ? datos.error.message : 'Error ' + respuesta.status;
    } catch (error) {
        return 'Error ' + respuesta.status;
    }
}

// Hace un pedido a la API de Google con la llave
async function pedirAGoogle(url, opciones = {}) {
    opciones.headers = Object.assign({}, opciones.headers, {
        Authorization: 'Bearer ' + accessToken
    });
    const respuesta = await fetch(url, opciones);
    if (!respuesta.ok) throw new Error(await mensajeError(respuesta));
    return respuesta.json();
}

// Crea una carpeta en Drive (opcionalmente dentro de otra)
async function crearCarpeta(nombre, padre) {
    const datos = { name: nombre, mimeType: 'application/vnd.google-apps.folder' };
    if (padre) datos.parents = [padre];
    const nueva = await pedirAGoogle('https://www.googleapis.com/drive/v3/files?fields=id', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos)
    });
    return nueva.id;
}

// Busca la carpeta "fotos obra" en Drive; si no existe, la crea
async function obtenerCarpeta() {
    if (carpetaId) return carpetaId;

    // Con el permiso drive.file solo aparecen carpetas creadas por esta app.
    const consulta = "name = '" + CARPETA_DRIVE + "'" +
        " and mimeType = 'application/vnd.google-apps.folder'" +
        " and trashed = false";
    const busqueda = await pedirAGoogle(
        'https://www.googleapis.com/drive/v3/files?q=' + encodeURIComponent(consulta) +
        '&fields=files(id,name)&spaces=drive'
    );

    carpetaId = busqueda.files.length > 0
        ? busqueda.files[0].id
        : await crearCarpeta(CARPETA_DRIVE);
    return carpetaId;
}

// Sube una foto o un video a una carpeta.
// Se usa la "subida reanudable" (resumable) porque los videos pueden pesar
// más de 5 MB, que es el límite de la subida simple (multipart).
//   Paso 1: se envían los datos del archivo (nombre, carpeta) y Google
//           responde con una dirección especial de subida.
//   Paso 2: se envía el archivo completo a esa dirección.
// El comentario (opcional) se guarda como "descripción" del archivo en Drive.
// "propiedades" son datos ocultos del archivo (autor, cargo, alerta, GPS) que
// servirán para armar el calendario compartido del equipo.
async function subirArchivoADrive(archivo, nombre, tipo, idCarpeta, comentario, propiedades) {
    const metadatos = { name: nombre, mimeType: tipo, parents: [idCarpeta] };
    if (comentario) metadatos.description = comentario;
    if (propiedades) metadatos.appProperties = propiedades;

    try {
        const inicio = await fetch(
            'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,webViewLink',
            {
                method: 'POST',
                headers: {
                    Authorization: 'Bearer ' + accessToken,
                    'Content-Type': 'application/json; charset=UTF-8'
                },
                body: JSON.stringify(metadatos)
            }
        );
        if (!inicio.ok) throw new Error(await mensajeError(inicio));

        const direccionSubida = inicio.headers.get('Location');
        if (!direccionSubida) {
            // Si el navegador no deja leer la dirección y el archivo es pequeño,
            // se usa la subida simple como respaldo
            if (archivo.size < 5 * 1024 * 1024) return await subidaSimple(archivo, metadatos);
            throw new Error('Drive no devolvió la dirección de subida');
        }

        const subida = await fetch(direccionSubida, {
            method: 'PUT',
            headers: { 'Content-Type': tipo },
            body: archivo
        });
        if (!subida.ok) throw new Error(await mensajeError(subida));
        return subida.json();
    } catch (error) {
        // Si alguien borró la carpeta por defecto, se busca de nuevo la próxima vez
        if (idCarpeta === carpetaId) carpetaId = null;
        throw error;
    }
}

// Subida simple (multipart): datos + archivo en un solo envío. Máximo 5 MB.
async function subidaSimple(archivo, metadatos) {
    const formulario = new FormData();
    formulario.append('metadata', new Blob([JSON.stringify(metadatos)], { type: 'application/json' }));
    formulario.append('file', archivo);
    return pedirAGoogle(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
        { method: 'POST', body: formulario }
    );
}

// Envía un archivo a la papelera de Drive (se puede recuperar desde ahí)
async function enviarAPapeleraDrive(idArchivo) {
    return pedirAGoogle('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(idArchivo) + '?fields=id', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trashed: true })
    });
}

// Subcarpeta dentro de otra (por ejemplo, "fotos del plantel técnico" dentro de la obra).
// Se busca una vez y se recuerda su ID.
const CARPETA_PLANTEL = 'fotos del plantel técnico';
const subcarpetas = {};

async function obtenerSubcarpeta(idPadre, nombre) {
    const clave = idPadre + '/' + nombre;
    if (subcarpetas[clave]) return subcarpetas[clave];

    const consulta = "'" + idPadre + "' in parents and name = '" + nombre + "'" +
        " and mimeType = 'application/vnd.google-apps.folder' and trashed = false";
    const busqueda = await pedirAGoogle(
        'https://www.googleapis.com/drive/v3/files?q=' + encodeURIComponent(consulta) + '&fields=files(id)'
    );
    subcarpetas[clave] = busqueda.files.length ? busqueda.files[0].id : await crearCarpeta(nombre, idPadre);
    return subcarpetas[clave];
}

// Agrega un comentario al archivo en Drive (se ve en el panel de comentarios de Drive)
async function comentarEnDrive(idArchivo, texto) {
    return pedirAGoogle(
        'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(idArchivo) + '/comments?fields=id',
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content: texto })
        }
    );
}

// =====================================================
// OBRAS COMPARTIDAS
// Una obra = una carpeta en el Drive de quien la crea, compartida con su equipo.
// =====================================================

// Crea la carpeta de la obra y guarda el logo dentro (como respaldo)
async function crearObraEnDrive(nombre, logoDataUrl) {
    const id = await crearCarpeta('TIMEDRIVE · ' + nombre);
    if (logoDataUrl) {
        try {
            const logo = await (await fetch(logoDataUrl)).blob();
            await subirArchivoADrive(logo, 'logo de la obra.jpg', 'image/jpeg', id);
        } catch (error) {
            console.log('No se pudo guardar el logo en Drive:', error);
        }
    }
    return id;
}

// Trae un archivo de Drive a la memoria (para compartirlo sin guardarlo en el celular)
async function descargarDeDrive(id) {
    const respuesta = await fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media', {
        headers: { Authorization: 'Bearer ' + accessToken }
    });
    if (!respuesta.ok) throw new Error(await mensajeError(respuesta));
    return respuesta.blob();
}

// Da acceso de edición a la carpeta de la obra (Google le envía un correo a cada uno)
async function darAccesoAObra(obra, correo, enlace) {
    const url = 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(obra.id) +
        '/permissions?sendNotificationEmail=true&emailMessage=' +
        encodeURIComponent(t('Te invito a la obra "{o}" en TIMEDRIVE. Abre este enlace en tu celular para unirte: {l}', { o: obra.nombre, l: enlace }));
    return pedirAGoogle(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'user', role: 'writer', emailAddress: correo })
    });
}

// Personas con acceso a la carpeta de la obra (solo lo puede leer quien la creó)
async function listarColaboradoresDrive(obra) {
    const datos = await pedirAGoogle(
        'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(obra.id) +
        '/permissions?fields=permissions(emailAddress,displayName,photoLink,role,type)'
    );
    return (datos.permissions || []).filter((p) => p.type === 'user');
}

// ---------- Google Picker ----------
// Por seguridad (permiso drive.file), quien recibe una invitación debe
// confirmar UNA VEZ, en una ventana de Google, que quiere usar esa carpeta.

function cargarPicker() {
    return new Promise((resolve, reject) => {
        if (window.google && google.picker) {
            resolve();
            return;
        }
        const script = document.createElement('script');
        script.src = 'https://apis.google.com/js/api.js';
        script.onload = () => gapi.load('picker', { callback: resolve, onerror: reject });
        script.onerror = reject;
        document.head.appendChild(script);
    });
}

async function confirmarCarpetaConPicker(idCarpeta) {
    await cargarPicker();
    return new Promise((resolve) => {
        const vistaDrive = new google.picker.DocsView(google.picker.ViewId.FOLDERS)
            .setIncludeFolders(true)
            .setSelectFolderEnabled(true)
            .setMimeTypes('application/vnd.google-apps.folder');
        // Mostrar solo la carpeta de la obra (si el navegador lo permite)
        if (typeof vistaDrive.setFileIds === 'function') vistaDrive.setFileIds(idCarpeta);

        const picker = new google.picker.PickerBuilder()
            .setAppId(PROYECTO_NUMERO)
            .setOAuthToken(accessToken)
            .setDeveloperKey(GOOGLE_API_KEY)
            .addView(vistaDrive)
            .setLocale(codigoIdioma())
            .setTitle(t('Selecciona la carpeta de la obra y presiona "Seleccionar"'))
            .setCallback((datos) => {
                if (datos.action === google.picker.Action.PICKED) resolve(datos.docs[0]);
                if (datos.action === google.picker.Action.CANCEL) resolve(null);
            })
            .build();
        picker.setVisible(true);
    });
}
