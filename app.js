// =====================================================
// TIMEDRIVE · Cámara con sello de fecha, hora, ubicación y minimapa
//
// Idea principal: la cámara NO se muestra directamente. Cada fotograma se
// dibuja en el canvas "vista" junto con el sello (logo, hora, dirección,
// minimapa). Así, lo que ves en pantalla es EXACTAMENTE lo que se guarda,
// tanto en las fotos como en los videos.
// =====================================================

// ---------- Elementos de la pantalla ----------
const video = document.getElementById('captura');      // cámara (oculta)
const vista = document.getElementById('vista');        // visor = foto final
const pincel = vista.getContext('2d');
const visor = document.getElementById('visor');
const minimapa = document.getElementById('minimapa');  // minimapa (oculto)
const disparador = document.getElementById('disparador');
const etiquetaDisparo = document.getElementById('etiqueta-disparo');
const botonesModo = document.querySelectorAll('.modo');
const insigniaRec = document.getElementById('rec');
const tiempoRec = document.getElementById('rec-tiempo');
const botonGaleria = document.getElementById('galeria');
const miniatura = document.getElementById('miniatura');
const errorMessage = document.getElementById('error-message');
const botonReintentar = document.getElementById('reintentar');

// Tamaño de la foto: 1080 × 1440 en vertical (3:4) o 1440 × 1080 en horizontal (4:3).
// Cambia al girar el celular (ver "ORIENTACIÓN").
let ANCHO = vista.width;
let ALTO = vista.height;
const ZOOM = 16;             // nivel de zoom del minimapa

// ---------- Estado de la cámara ----------
let modo = 'foto';           // 'foto' o 'video'
let camaraLista = false;

let latitud = null;
let longitud = null;
let mapaListo = false;
let ultimoMapaLat = null;    // última posición dibujada en el minimapa
let ultimoMapaLon = null;

let direccion = null;        // { calle, distrito, ciudad, departamento }
let ultimaGeoLat = null;     // última posición convertida en dirección
let ultimaGeoLon = null;
let buscandoDireccion = false;

// =====================================================
// MENSAJES
// =====================================================

let temporizadorAviso = null;

// Muestra un mensaje corto. Con duracionMs = 0 se queda hasta el siguiente mensaje.
function mostrarAviso(texto, duracionMs = 4000) {
    errorMessage.textContent = texto;
    errorMessage.hidden = false;
    clearTimeout(temporizadorAviso);
    if (duracionMs > 0) {
        temporizadorAviso = setTimeout(() => { errorMessage.hidden = true; }, duracionMs);
    }
}

// =====================================================
// NAVEGACIÓN ENTRE PANTALLAS (barra inferior)
// =====================================================

const pantallas = {
    camara: document.getElementById('pantalla-camara'),
    calendario: document.getElementById('pantalla-calendario'),
    dia: document.getElementById('pantalla-dia'),
    evidencias: document.getElementById('pantalla-evidencias'),
    lugar: document.getElementById('pantalla-lugar'),
    perfil: document.getElementById('pantalla-perfil')
};
const barra = document.getElementById('barra');
let pantallaActual = 'camara';

function mostrarPantalla(nombre) {
    if (grabando && nombre !== 'camara') {
        mostrarAviso(t('Detén la grabación antes de cambiar de pantalla.'));
        return;
    }
    pantallaActual = nombre;
    Object.entries(pantallas).forEach(([clave, elemento]) => {
        elemento.hidden = clave !== nombre;
    });

    // "Fotos del día", "Evidencias" y "Fotos de un lugar" son parte de la sección Registro
    const seccion = ['dia', 'evidencias', 'lugar'].includes(nombre) ? 'calendario' : nombre;
    barra.querySelectorAll('.barra-boton').forEach((boton) => {
        boton.classList.toggle('activo', boton.dataset.pantalla === seccion);
    });
    barra.classList.toggle('oscura', nombre === 'camara');
    appElemento.classList.toggle('camara-activa', nombre === 'camara');

    if (nombre === 'calendario') renderCalendario();
    if (nombre === 'perfil') renderPerfil();
}

barra.querySelectorAll('.barra-boton').forEach((boton) => {
    boton.addEventListener('click', () => mostrarPantalla(boton.dataset.pantalla));
});

// =====================================================
// HOJAS (ventanas que suben desde abajo)
// =====================================================

function abrirHoja(id) {
    document.getElementById(id).hidden = false;
}

function cerrarHoja(id) {
    document.getElementById(id).hidden = true;
}

// Botones con data-cerrar="id-de-la-hoja"
document.querySelectorAll('[data-cerrar]').forEach((boton) => {
    boton.addEventListener('click', () => cerrarHoja(boton.dataset.cerrar));
});

// Tocar el fondo oscuro también cierra la hoja
document.querySelectorAll('.hoja').forEach((hoja) => {
    hoja.addEventListener('click', (evento) => {
        if (evento.target === hoja) hoja.hidden = true;
    });
});

// =====================================================
// CÁMARA
// =====================================================

let camaraFrontal = false;   // false = cámara trasera, true = cámara delantera (selfie)
let streamCamara = null;

async function encenderCamara() {
    botonReintentar.hidden = true;
    try {
        // Algunos celulares no abren otra cámara si la anterior sigue encendida
        if (streamCamara) streamCamara.getTracks().forEach((pista) => pista.stop());

        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: { ideal: camaraFrontal ? 'user' : 'environment' },
                width: { ideal: 1920 },
                height: { ideal: 1080 }
            },
            audio: false
        });
        streamCamara = stream;
        video.srcObject = stream;
        await video.play();
        camaraLista = true;
    } catch (error) {
        camaraLista = false;
        mostrarAviso(t('No se pudo encender la cámara ({e}). Revisa los permisos del navegador.', { e: error.message }), 0);
        botonReintentar.hidden = false;
    }
}

botonReintentar.addEventListener('click', encenderCamara);

// Botón para cambiar entre la cámara trasera y la delantera
document.getElementById('girar-camara').addEventListener('click', () => {
    if (grabando) {
        mostrarAviso(t('Detén la grabación para cambiar de cámara.'));
        return;
    }
    camaraFrontal = !camaraFrontal;
    encenderCamara();
});

// Dibuja la cámara llenando todo el visor, recortando los bordes si hace falta.
// Si el celular está de costado (y la pantalla no giró), la imagen se gira.
function dibujarCamara(ctx, ancho = ANCHO, alto = ALTO, angulo = anguloRotacion) {
    const vw = video.videoWidth;
    const vh = video.videoHeight;

    if (!camaraLista || !vw) {
        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, ancho, alto);
        return;
    }

    // Con giro, la imagen se dibuja en un recuadro "acostado"
    const cajaAncho = angulo === 0 ? ancho : alto;
    const cajaAlto = angulo === 0 ? alto : ancho;

    const escala = Math.max(cajaAncho / vw, cajaAlto / vh);
    const anchoFuente = cajaAncho / escala;
    const altoFuente = cajaAlto / escala;
    const xFuente = (vw - anchoFuente) / 2;
    const yFuente = (vh - altoFuente) / 2;

    ctx.save();
    ctx.translate(ancho / 2, alto / 2);
    ctx.rotate(angulo * Math.PI / 180);
    ctx.drawImage(video, xFuente, yFuente, anchoFuente, altoFuente,
        -cajaAncho / 2, -cajaAlto / 2, cajaAncho, cajaAlto);
    ctx.restore();
}

// =====================================================
// ORIENTACIÓN (vertical / horizontal)
// Hay dos casos:
//  1. La pantalla del celular gira (rotación automática activada):
//     la página se pone horizontal y la cámara ya entrega la imagen horizontal.
//  2. La rotación está bloqueada: la página sigue vertical, pero el
//     acelerómetro detecta que el celular está de costado. Entonces la
//     imagen se gira 90° para que la foto salga horizontal y derecha.
// =====================================================

let anguloRotacion = 0;   // giro que se aplica a la imagen de la cámara: 0, 90 o -90
let giroDispositivo = 0;  // lo que indica el acelerómetro
const consultaHorizontal = window.matchMedia('(orientation: landscape)');
const appElemento = document.getElementById('app');

function actualizarOrientacion() {
    if (grabando) return; // un video mantiene su formato hasta que termina

    const paginaHorizontal = consultaHorizontal.matches;
    anguloRotacion = paginaHorizontal ? 0 : giroDispositivo;
    const horizontal = paginaHorizontal || giroDispositivo !== 0;

    const ancho = horizontal ? 1440 : 1080;
    const alto = horizontal ? 1080 : 1440;
    if (vista.width !== ancho || vista.height !== alto) {
        vista.width = ancho;
        vista.height = alto;
    }
    ANCHO = ancho;
    ALTO = alto;

    appElemento.classList.toggle('pagina-horizontal', paginaHorizontal);
    ajustarVistaGirada();
}

// Si la página está vertical pero la foto es horizontal, el visor se gira
// para que la persona (que tiene el celular de costado) la vea derecha
function ajustarVistaGirada() {
    if (anguloRotacion === 0) {
        vista.classList.remove('girada');
        vista.removeAttribute('style');
        return;
    }
    const caja = visor.getBoundingClientRect();
    vista.classList.add('girada');
    vista.style.width = caja.height + 'px';
    vista.style.height = caja.width + 'px';
    vista.style.left = (caja.width - caja.height) / 2 + 'px';
    vista.style.top = (caja.height - caja.width) / 2 + 'px';
    vista.style.transform = 'rotate(' + (-anguloRotacion) + 'deg)';
}

// Acelerómetro: indica hacia dónde está la gravedad.
// iPhone entrega los valores con el signo al revés que Android.
const esIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function leerGravedad(evento) {
    const g = evento.accelerationIncludingGravity;
    if (!g || g.x === null || g.y === null) return;
    const signo = esIOS ? -1 : 1;
    const x = g.x * signo;
    const y = g.y * signo;

    // Con un margen, para que no cambie a cada rato cuando está en diagonal
    let nuevo = giroDispositivo;
    if (Math.abs(x) > 6 && Math.abs(x) > Math.abs(y) + 2) {
        nuevo = x > 0 ? -90 : 90;   // de costado: hacia un lado o hacia el otro
    } else if (Math.abs(y) > 6 && Math.abs(y) > Math.abs(x) + 2) {
        nuevo = 0;                  // vertical
    }
    if (nuevo !== giroDispositivo) {
        giroDispositivo = nuevo;
        actualizarOrientacion();
    }
}

window.addEventListener('devicemotion', leerGravedad);
consultaHorizontal.addEventListener('change', actualizarOrientacion);
window.addEventListener('resize', ajustarVistaGirada);

// En iPhone, el acelerómetro necesita permiso; se pide con el primer toque
document.addEventListener('click', () => {
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        DeviceMotionEvent.requestPermission().catch(() => {});
    }
}, { once: true });

// Se repite en cada fotograma. Si la cámara no está a la vista (y no se graba),
// no se dibuja nada para ahorrar batería.
function dibujarFotograma() {
    if (pantallaActual === 'camara' || grabando) {
        dibujarCamara(pincel);
        dibujarSello(pincel, datosSelloActual());
    }
    requestAnimationFrame(dibujarFotograma);
}

// =====================================================
// SELLO: logo, marca, autor, hora, fecha, dirección y minimapa
// =====================================================

// Rectángulo con esquinas redondeadas
function rectanguloRedondeado(ctx, x, y, ancho, alto, radio) {
    ctx.beginPath();
    ctx.moveTo(x + radio, y);
    ctx.arcTo(x + ancho, y, x + ancho, y + alto, radio);
    ctx.arcTo(x + ancho, y + alto, x, y + alto, radio);
    ctx.arcTo(x, y + alto, x, y, radio);
    ctx.arcTo(x, y, x + ancho, y, radio);
    ctx.closePath();
}

// Recorta un texto con "…" si no entra en el ancho disponible
function ajustarTexto(ctx, texto, anchoMax) {
    if (ctx.measureText(texto).width <= anchoMax) return texto;
    while (texto.length > 1 && ctx.measureText(texto + '…').width > anchoMax) {
        texto = texto.slice(0, -1);
    }
    return texto + '…';
}

function formatoCoordenadas(lat, lon) {
    const ns = lat >= 0 ? 'N' : 'S';
    const eo = lon >= 0 ? 'E' : t('O');   // Oeste: "W" en inglés
    return Math.abs(lat).toFixed(4) + '° ' + ns + ', ' + Math.abs(lon).toFixed(4) + '° ' + eo;
}

// "San Isidro, Lima"
function textoLugar() {
    if (!direccion) return '';
    return [direccion.distrito, direccion.departamento || direccion.ciudad].filter(Boolean).join(', ');
}

// Textos del sello según la hora actual y la ubicación
function textosSello() {
    const ahora = new Date();
    let lugar = textoLugar();
    if (!lugar) lugar = latitud !== null ? t('Buscando dirección…') : t('Esperando GPS…');

    return {
        hora: horaMinutos(ahora),
        fecha: dosDigitos(ahora.getDate()) + ' ' + MESES[ahora.getMonth()] + ' ' + ahora.getFullYear(),
        lugar: lugar,
        calle: ajustes.selloCalle && direccion && direccion.calle ? direccion.calle : '',
        coordenadas: ajustes.selloCoordenadas && latitud !== null ? formatoCoordenadas(latitud, longitud) : ''
    };
}

// Todo lo que necesita el sello en este instante.
// (Al tomar una foto se guarda una copia de esto, para poder volver a dibujar
// el sello con otro logo si el usuario cambia de obra en la revisión.)
function datosSelloActual() {
    return {
        textos: textosSello(),
        logo: imagenLogo,
        mapa: ajustes.selloMapa && mapaListo ? minimapa : null,
        ancho: ANCHO,
        alto: ALTO
    };
}

// Recuadro blanco con borde negro y el logo adentro
function dibujarLogo(ctx, logo, x, y, ancho, alto) {
    rectanguloRedondeado(ctx, x, y, ancho, alto, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    // Borde negro: resalta el recuadro aunque la foto tenga fondo blanco
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#111111';
    ctx.stroke();
    const relleno = 14;
    const escala = Math.min((ancho - relleno * 2) / logo.width, (alto - relleno * 2) / logo.height);
    const w = logo.width * escala;
    const h = logo.height * escala;
    ctx.drawImage(logo, x + (ancho - w) / 2, y + (alto - h) / 2, w, h);
}

// Texto blanco con contorno negro (se lee sobre cualquier fondo)
function textoConContorno(ctx, texto, x, y, grosor) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = grosor;
    ctx.strokeStyle = '#000000';
    ctx.strokeText(texto, x, y);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(texto, x, y);
}

function dibujarSello(ctx, sello) {
    const m = 44; // margen
    const t = sello.textos;
    const logo = sello.logo;            // null si no hay obra o la obra no tiene logo
    const W = sello.ancho;
    const H = sello.alto;
    const horizontal = W > H;
    const logoAncho = 190;
    const logoAlto = 130;

    // 1. Degradado oscuro abajo para que el texto se lea sobre cualquier fondo
    const desde = horizontal ? 0.45 : 0.55;
    const degradado = ctx.createLinearGradient(0, H * desde, 0, H);
    degradado.addColorStop(0, 'rgba(0, 0, 0, 0)');
    degradado.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
    ctx.fillStyle = degradado;
    ctx.fillRect(0, H * desde, W, H * (1 - desde));

    // 2. Logo de la obra: en vertical va arriba a la izquierda.
    //    (En horizontal va abajo, al lado de la hora: ver el paso 5.)
    if (logo && !horizontal) dibujarLogo(ctx, logo, m, m, logoAncho, logoAlto);

    // 3. Marca TIMEDRIVE arriba a la derecha: letras blancas con contorno negro
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = '800 36px system-ui, sans-serif';
    textoConContorno(ctx, 'TIMEDRIVE', W - m, m + 32, 7);

    // 4. Minimapa abajo a la derecha
    const tam = horizontal ? 300 : 330;
    const mx = W - m - tam;
    const my = H - m - tam;
    const mostrarMapa = Boolean(sello.mapa);
    if (mostrarMapa) {
        ctx.save();
        rectanguloRedondeado(ctx, mx, my, tam, tam, 26);
        ctx.clip();
        ctx.drawImage(sello.mapa, mx, my, tam, tam);
        ctx.restore();
        rectanguloRedondeado(ctx, mx, my, tam, tam, 26);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 3;
        ctx.stroke();
    }

    // 5. Textos abajo a la izquierda (se dibujan de abajo hacia arriba).
    //    En horizontal y con logo, todo el bloque de texto va a la DERECHA del logo,
    //    como una sola columna: hora, fecha, lugar, calle y coordenadas.
    const conLogoAlLado = Boolean(logo && horizontal);
    const logoLadoAncho = 210;
    const logoLadoAlto = 170;
    const x = conLogoAlLado ? m + logoLadoAncho + 40 : m;
    const anchoMax = (mostrarMapa ? mx : W - m) - x - m;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 10;

    const yAbajo = H - m;
    let y = yAbajo - 4;

    if (t.coordenadas) {
        ctx.font = '30px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.fillText(ajustarTexto(ctx, t.coordenadas, anchoMax), x, y);
        y -= 46;
    }
    if (t.calle) {
        ctx.font = '32px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillText(ajustarTexto(ctx, t.calle, anchoMax), x, y);
        y -= 50;
    }
    ctx.font = '40px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(ajustarTexto(ctx, t.lugar, anchoMax), x, y);
    y -= 70;

    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(t.fecha, x, y);
    y -= 58;

    ctx.font = 'bold 150px system-ui, sans-serif';
    ctx.fillText(t.hora, x - 4, y);
    const yArriba = y - 108; // parte de arriba de los números de la hora

    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';

    // Logo a la izquierda, centrado con el bloque, y una línea que los separa
    if (conLogoAlLado) {
        const centro = (yArriba + yAbajo) / 2;
        dibujarLogo(ctx, logo, m, centro - logoLadoAlto / 2, logoLadoAncho, logoLadoAlto);
        ctx.beginPath();
        ctx.moveTo(m + logoLadoAncho + 20, yArriba + 6);
        ctx.lineTo(m + logoLadoAncho + 20, yAbajo - 6);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 3;
        ctx.stroke();
    }
}

// =====================================================
// GPS
// =====================================================

function iniciarGPS() {
    if (!('geolocation' in navigator)) {
        mostrarAviso(t('Este dispositivo no permite obtener la ubicación.'));
        return;
    }
    navigator.geolocation.watchPosition(
        (posicion) => {
            latitud = posicion.coords.latitude;
            longitud = posicion.coords.longitude;
            actualizarMinimapa();
            actualizarDireccion();
        },
        (error) => {
            mostrarAviso(t('GPS: {e}. Las fotos saldrán sin ubicación.', { e: error.message }), 6000);
        },
        { enableHighAccuracy: true, maximumAge: 5000 }
    );
}

// Distancia aproximada en metros entre dos puntos cercanos
function distanciaMetros(lat1, lon1, lat2, lon2) {
    const metrosPorGrado = 111320;
    const dy = (lat2 - lat1) * metrosPorGrado;
    const dx = (lon2 - lon1) * metrosPorGrado * Math.cos(lat1 * Math.PI / 180);
    return Math.sqrt(dx * dx + dy * dy);
}

// =====================================================
// MINIMAPA (OpenStreetMap)
// =====================================================

function calcularTesela(lat, lon, zoom) {
    const n = 2 ** zoom;
    const x = (lon + 180) / 360 * n;
    const rad = lat * Math.PI / 180;
    const y = (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2 * n;
    return { x: x, y: y };
}

function cargarTesela(x, y) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous'; // evita el error "tainted canvas"
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = `https://tile.openstreetmap.org/${ZOOM}/${x}/${y}.png`;
    });
}

async function actualizarMinimapa() {
    // Solo se vuelve a dibujar si te moviste más de 3 metros
    if (mapaListo && distanciaMetros(ultimoMapaLat, ultimoMapaLon, latitud, longitud) < 3) return;
    const lat = latitud;
    const lon = longitud;

    const t = calcularTesela(lat, lon, ZOOM);
    const izquierda = t.x * 256 - 128;
    const arriba = t.y * 256 - 128;
    const teselaX = Math.floor(izquierda / 256);
    const teselaY = Math.floor(arriba / 256);

    try {
        const teselas = await Promise.all([
            cargarTesela(teselaX, teselaY),
            cargarTesela(teselaX + 1, teselaY),
            cargarTesela(teselaX, teselaY + 1),
            cargarTesela(teselaX + 1, teselaY + 1)
        ]);

        const ctx = minimapa.getContext('2d');
        const posiciones = [[0, 0], [1, 0], [0, 1], [1, 1]];
        teselas.forEach((img, i) => {
            const dx = (teselaX + posiciones[i][0]) * 256 - izquierda;
            const dy = (teselaY + posiciones[i][1]) * 256 - arriba;
            ctx.drawImage(img, dx, dy);
        });

        dibujarDetallesMinimapa(ctx, lat);

        ultimoMapaLat = lat;
        ultimoMapaLon = lon;
        mapaListo = true;
    } catch (error) {
        console.log('No se pudo cargar el mapa:', error);
    }
}

// Marcador, norte, escala y crédito dentro del minimapa
function dibujarDetallesMinimapa(ctx, lat) {
    // Marcador de tu posición (centro)
    ctx.beginPath();
    ctx.arc(128, 128, 20, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(31, 42, 42, 0.22)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(128, 128, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(128, 128, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#1f2a2a';
    ctx.fill();

    // Indicador de Norte
    rectanguloRedondeado(ctx, 220, 10, 26, 26, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.fillStyle = '#111111';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', 233, 24);

    // Escala: metros por píxel según la latitud y el zoom
    const metrosPorPixel = 156543.03392 * Math.cos(lat * Math.PI / 180) / 2 ** ZOOM;
    const opciones = [20, 50, 100, 200, 500];
    let distancia = opciones[0];
    for (const d of opciones) {
        if (d / metrosPorPixel <= 80) distancia = d;
    }
    const largo = distancia / metrosPorPixel;
    const cajaAncho = Math.max(largo, 34) + 16;
    const cajaX = 256 - 10 - cajaAncho;
    const cajaY = 256 - 10 - 30;
    rectanguloRedondeado(ctx, cajaX, cajaY, cajaAncho, 30, 5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fill();
    ctx.fillStyle = '#111111';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(distancia + ' m', cajaX + cajaAncho / 2, cajaY + 10);
    ctx.fillRect(cajaX + (cajaAncho - largo) / 2, cajaY + 21, largo, 3);

    // Crédito obligatorio de OpenStreetMap
    ctx.font = '9px system-ui, sans-serif';
    const credito = '© OpenStreetMap';
    const anchoCredito = ctx.measureText(credito).width + 8;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillRect(0, 256 - 14, anchoCredito, 14);
    ctx.fillStyle = '#333333';
    ctx.textAlign = 'left';
    ctx.fillText(credito, 4, 256 - 7);
}

// =====================================================
// DIRECCIÓN (Nominatim de OpenStreetMap)
// Solo se pide una dirección nueva si te moviste más de 30 metros,
// porque Nominatim permite como máximo 1 pedido por segundo.
// =====================================================

async function actualizarDireccion() {
    if (buscandoDireccion) return;
    if (ultimaGeoLat !== null &&
        distanciaMetros(ultimaGeoLat, ultimaGeoLon, latitud, longitud) < 30) {
        return;
    }

    buscandoDireccion = true;
    ultimaGeoLat = latitud;
    ultimaGeoLon = longitud;

    try {
        const url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2' +
            '&lat=' + latitud + '&lon=' + longitud +
            '&zoom=18&addressdetails=1&accept-language=' + codigoIdioma();
        const respuesta = await fetch(url);
        const datos = await respuesta.json();
        const a = datos.address || {};

        let calle = a.road || a.pedestrian || a.square || a.footway || a.neighbourhood || '';
        if (calle && a.house_number) calle += ' ' + a.house_number;

        // En Perú, OpenStreetMap suele guardar el distrito en "suburb" o en "city"
        const distrito = a.suburb || a.city_district || a.city || a.town || a.village || '';

        // Si "city" es el mismo distrito, la ciudad se toma de la provincia
        let ciudad = a.city || a.town || '';
        if (!ciudad || ciudad === distrito) {
            ciudad = a.state_district || a.county || a.region || ciudad;
        }

        direccion = {
            calle: calle,
            distrito: distrito,
            ciudad: ciudad,
            departamento: a.state || a.region || ''
        };
    } catch (error) {
        // Si falla, se vuelve a intentar con la siguiente lectura del GPS
        ultimaGeoLat = null;
        ultimaGeoLon = null;
        console.log('No se pudo obtener la dirección:', error);
    } finally {
        buscandoDireccion = false;
    }
}

// =====================================================
// MODOS: FOTO / VIDEO
// =====================================================

botonesModo.forEach((boton) => {
    boton.addEventListener('click', () => cambiarModo(boton.dataset.modo));
});

function cambiarModo(nuevoModo) {
    if (grabando) return;
    modo = nuevoModo;
    botonesModo.forEach((b) => b.classList.toggle('activo', b.dataset.modo === modo));
    etiquetaDisparo.textContent = modo === 'foto' ? t('Tomar foto') : t('Grabar video');
    disparador.setAttribute('aria-label', etiquetaDisparo.textContent);
    if (modo === 'video') prepararMicrofono();
}

disparador.addEventListener('click', () => {
    if (!camaraLista) {
        mostrarAviso(t('La cámara todavía no está lista.'));
        return;
    }
    if (modo === 'foto') {
        tomarFoto();
    } else if (grabando) {
        detenerGrabacion();
    } else {
        iniciarGrabacion();
    }
});

// Nombre del archivo con la fecha y hora local: "TIMEDRIVE 2026-11-28 18-30-05.jpg"
function nombreArchivo(extension) {
    const a = new Date();
    return 'TIMEDRIVE ' + a.getFullYear() + '-' + dosDigitos(a.getMonth() + 1) + '-' + dosDigitos(a.getDate()) +
        ' ' + dosDigitos(a.getHours()) + '-' + dosDigitos(a.getMinutes()) + '-' + dosDigitos(a.getSeconds()) +
        '.' + extension;
}

// Copia pequeña de una imagen (el visor o la foto final) para el calendario
function crearMiniatura(origen = vista) {
    const lienzo = document.createElement('canvas');
    const horizontal = origen.width > origen.height;
    lienzo.width = horizontal ? 400 : 300;
    lienzo.height = horizontal ? 300 : 400;
    lienzo.getContext('2d').drawImage(origen, 0, 0, lienzo.width, lienzo.height);
    return lienzo.toDataURL('image/jpeg', 0.7);
}

// Datos que acompañan a cada captura (se guardan junto al archivo)
function datosDeCaptura() {
    const obra = obraActiva();
    return {
        fecha: Date.now(),
        lat: latitud,
        lon: longitud,
        lugar: textoLugar(),
        calle: direccion ? direccion.calle : '',
        autor: textoAutor(),
        // Quién tomó la captura (para agrupar las evidencias por persona)
        autorNombre: perfil.nombre || (usuarioGoogle ? usuarioGoogle.nombre : ''),
        autorCargo: perfil.cargo,
        autorCorreo: usuarioGoogle ? usuarioGoogle.correo : '',
        alerta: false,
        obraId: obra ? obra.id : null,
        obraNombre: obra ? obra.nombre : ''
    };
}

// =====================================================
// FOTO
// =====================================================

function tomarFoto() {
    // Destello blanco
    visor.classList.remove('flash');
    void visor.offsetWidth; // reinicia la animación
    visor.classList.add('flash');

    // 1. La imagen de la cámara SIN sello (para poder redibujar el sello si se cambia la obra)
    const cruda = document.createElement('canvas');
    cruda.width = ANCHO;
    cruda.height = ALTO;
    dibujarCamara(cruda.getContext('2d'));

    // 2. Copia del sello de este instante (hora, dirección y minimapa congelados)
    const sello = datosSelloActual();
    if (sello.mapa) {
        const copiaMapa = document.createElement('canvas');
        copiaMapa.width = minimapa.width;
        copiaMapa.height = minimapa.height;
        copiaMapa.getContext('2d').drawImage(minimapa, 0, 0);
        sello.mapa = copiaMapa;
    }

    // 3. Pantalla de revisión: obra, comentario y "Listo"
    abrirRevision({
        tipo: 'foto',
        nombre: nombreArchivo('jpg'),
        cruda: cruda,
        sello: sello,
        datos: datosDeCaptura()
    });
}

// =====================================================
// VIDEO
// Se graba el visor (cámara + sello) con MediaRecorder.
// =====================================================

let grabando = false;
let grabador = null;
let trozos = [];
let inicioGrabacion = 0;
let relojGrabacion = null;
let audioStream = null;
let microfonoRechazado = false;

async function prepararMicrofono() {
    if (audioStream || microfonoRechazado) return;
    try {
        audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
        microfonoRechazado = true;
        mostrarAviso(t('Sin permiso de micrófono: los videos se grabarán sin audio.'));
    }
}

// Elige un formato de video que el navegador sepa grabar (MP4 si se puede)
function elegirFormatoVideo() {
    const opciones = [
        'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
        'video/mp4',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm'
    ];
    return opciones.find((tipo) => MediaRecorder.isTypeSupported(tipo)) || '';
}

function iniciarGrabacion() {
    if (!window.MediaRecorder || !vista.captureStream) {
        mostrarAviso(t('Este navegador no permite grabar video.'));
        return;
    }

    const flujo = vista.captureStream(30);
    if (audioStream) {
        audioStream.getAudioTracks().forEach((pista) => flujo.addTrack(pista));
    }

    const formato = elegirFormatoVideo();
    try {
        grabador = new MediaRecorder(flujo, formato
            ? { mimeType: formato, videoBitsPerSecond: 5000000 }
            : { videoBitsPerSecond: 5000000 });
    } catch (error) {
        mostrarAviso(t('No se pudo iniciar la grabación: {e}', { e: error.message }));
        return;
    }

    trozos = [];
    const datos = datosDeCaptura();          // datos del momento en que empieza el video
    const imagenMiniatura = crearMiniatura();
    const nombreBase = nombreArchivo('');

    grabador.ondataavailable = (evento) => {
        if (evento.data && evento.data.size > 0) trozos.push(evento.data);
    };

    grabador.onstop = () => {
        const tipo = (grabador.mimeType || formato || 'video/webm').split(';')[0];
        const archivo = new Blob(trozos, { type: tipo });
        // Solo se detiene la pista de video del visor; el micrófono se reutiliza
        flujo.getVideoTracks().forEach((pista) => pista.stop());
        abrirRevision({
            tipo: 'video',
            mime: tipo,
            nombre: nombreBase + (tipo.includes('mp4') ? 'mp4' : 'webm'),
            archivo: archivo,
            miniatura: imagenMiniatura,
            datos: datos
        });
    };

    grabador.start(1000);
    grabando = true;
    inicioGrabacion = Date.now();

    disparador.classList.add('grabando');
    etiquetaDisparo.textContent = t('Detener');
    disparador.setAttribute('aria-label', t('Detener grabación'));
    insigniaRec.hidden = false;
    tiempoRec.textContent = '00:00';
    botonesModo.forEach((b) => { b.disabled = true; });
    botonGaleria.disabled = true;

    relojGrabacion = setInterval(() => {
        const segundos = Math.floor((Date.now() - inicioGrabacion) / 1000);
        tiempoRec.textContent = dosDigitos(Math.floor(segundos / 60)) + ':' + dosDigitos(segundos % 60);
    }, 250);
}

function detenerGrabacion() {
    if (grabador && grabador.state !== 'inactive') grabador.stop();
    grabando = false;
    clearInterval(relojGrabacion);

    disparador.classList.remove('grabando');
    etiquetaDisparo.textContent = t('Grabar video');
    disparador.setAttribute('aria-label', t('Grabar video'));
    insigniaRec.hidden = true;
    botonesModo.forEach((b) => { b.disabled = false; });
    botonGaleria.disabled = false;
    actualizarOrientacion(); // si el celular se giró durante el video, se aplica ahora
}

// Descarga un archivo al equipo (se usa desde el detalle de una captura)
function descargarArchivo(archivo, nombre) {
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Miniatura de la última captura en el botón "Galería"
function mostrarUltimaMiniatura(imagen) {
    miniatura.src = imagen;
    miniatura.hidden = false;
}

// "Galería" lleva al día de la última captura en el calendario
// (abrirUltimoDia está en calendario.js, que se carga después; por eso va dentro de una función)
botonGaleria.addEventListener('click', () => abrirUltimoDia());

// =====================================================
// AJUSTES RÁPIDOS DE LA CÁMARA (botón ⚙)
// =====================================================

// (La obra se elige ahora en la revisión de cada foto y en Perfil)
const interruptoresSello = {
    'rapido-mapa': 'selloMapa',
    'rapido-calle': 'selloCalle',
    'rapido-coordenadas': 'selloCoordenadas'
};

document.getElementById('abrir-ajustes').addEventListener('click', () => {
    Object.entries(interruptoresSello).forEach(([id, clave]) => {
        document.getElementById(id).checked = ajustes[clave];
    });
    abrirHoja('hoja-ajustes');
});

Object.entries(interruptoresSello).forEach(([id, clave]) => {
    document.getElementById(id).addEventListener('change', (evento) => {
        ajustes[clave] = evento.target.checked;
        guardarAjustes();
    });
});
