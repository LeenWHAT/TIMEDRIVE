// =====================================================
// ESTADO GUARDADO EN EL CELULAR
// Ajustes, datos del perfil y obras. Se guardan en "localStorage",
// un pequeño almacén de texto del navegador que sobrevive al recargar.
// =====================================================

function leerJSON(clave, porDefecto) {
    try {
        const texto = localStorage.getItem(clave);
        return texto ? JSON.parse(texto) : porDefecto;
    } catch (error) {
        return porDefecto;
    }
}

function escribirJSON(clave, valor) {
    try {
        localStorage.setItem(clave, JSON.stringify(valor));
    } catch (error) {
        console.log('No se pudo guardar ' + clave + ':', error);
    }
}

// ---------- Ajustes ----------
const AJUSTES_INICIALES = {
    guardado: 'drive',     // 'drive' o 'local'
    copiaLocal: true,      // dejar una copia en el celular después de subir
    soloWifi: false,       // subir solo con WiFi
    calidad: 'alta',       // 'alta' o 'normal'
    selloMapa: true,
    selloCalle: true,
    selloCoordenadas: true
};

let ajustes = Object.assign({}, AJUSTES_INICIALES, leerJSON('timedrive-ajustes', {}));

function guardarAjustes() {
    escribirJSON('timedrive-ajustes', ajustes);
}

// ---------- Perfil ----------
let perfil = Object.assign(
    { nombre: '', cargo: '', cip: '', empresa: '', foto: '', logoEmpresa: '' },
    leerJSON('timedrive-perfil', {})
);

function guardarPerfil() {
    escribirJSON('timedrive-perfil', perfil);
}

// Texto del autor para el sello: "Ing. Ana Pérez · Especialista SSOMA · CIP 123456"
function textoAutor() {
    if (!perfil.nombre) return '';
    const partes = [perfil.nombre];
    if (perfil.cargo) partes.push(perfil.cargo);
    if (perfil.cip) partes.push('CIP ' + perfil.cip);
    return partes.join(' · ');
}

// ---------- Obras ----------
// Cada obra: { id (ID de la carpeta en Drive), nombre, logo (imagen en texto), rol: 'creador' | 'miembro' }
let obras = leerJSON('timedrive-obras', []);
let obraActivaId = leerJSON('timedrive-obra-activa', null);

function guardarObras() {
    escribirJSON('timedrive-obras', obras);
    escribirJSON('timedrive-obra-activa', obraActivaId);
}

function obraActiva() {
    return obras.find((obra) => obra.id === obraActivaId) || null;
}

function activarObra(id) {
    obraActivaId = id;
    guardarObras();
    cargarLogoObra();
}

// Qué logo va en el sello: el de la obra; si no hay obra o no tiene logo,
// el logo de mi empresa (Perfil); si tampoco hay, ninguno.
function logoParaObra(obra) {
    return (obra && obra.logo) || perfil.logoEmpresa || '';
}

// El logo se prepara como imagen para dibujarlo en el sello
let imagenLogo = null;

function cargarLogoObra() {
    const fuente = logoParaObra(obraActiva());
    imagenLogo = null;
    if (fuente) {
        const img = new Image();
        img.onload = () => { imagenLogo = img; };
        img.src = fuente;
    }
}

// ---------- Utilidades compartidas ----------
const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
    'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS_LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

function dosDigitos(n) {
    return String(n).padStart(2, '0');
}

function mayusculaInicial(texto) {
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function horaMinutos(fecha) {
    return dosDigitos(fecha.getHours()) + ':' + dosDigitos(fecha.getMinutes());
}

// Reduce una imagen elegida por el usuario (logo, foto de perfil) para que ocupe poco.
// Se pinta sobre fondo blanco para que los logos con fondo transparente no salgan negros.
function redimensionarImagen(archivo, ladoMaximo, calidad = 0.85) {
    return new Promise((resolve, reject) => {
        const lector = new FileReader();
        lector.onerror = reject;
        lector.onload = () => {
            const img = new Image();
            img.onerror = reject;
            img.onload = () => {
                const escala = Math.min(1, ladoMaximo / Math.max(img.width, img.height));
                const lienzo = document.createElement('canvas');
                lienzo.width = Math.round(img.width * escala);
                lienzo.height = Math.round(img.height * escala);
                const ctx = lienzo.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, lienzo.width, lienzo.height);
                ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
                resolve(lienzo.toDataURL('image/jpeg', calidad));
            };
            img.src = lector.result;
        };
        lector.readAsDataURL(archivo);
    });
}
