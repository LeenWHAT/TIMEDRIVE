// =====================================================
// REGISTRO › MAPA
// Un mapa grande con un pin rojo en cada lugar donde se tomaron fotos.
// Las fotos tomadas a menos de 50 m entre sí cuentan como el MISMO lugar
// (si no, cada foto de la misma obra sería un pin distinto).
// Al tocar un pin se abren las fotos de ese lugar: por mes y, dentro, por día.
//
// El mapa usa Leaflet (librería gratuita) con el mapa de OpenStreetMap.
// =====================================================

const RADIO_LUGAR = 50;                 // metros
let vistaRegistro = 'calendario';       // 'calendario' o 'mapa'
let mapaRegistro = null;                // el mapa de Leaflet (se crea la primera vez)
let capaPines = null;
let ajustarVistaMapa = true;            // encuadrar los pines solo al entrar, no a cada cambio
let lugarAbierto = null;                // { lat, lon } del lugar que se está viendo

const vistaMapa = document.getElementById('vista-mapa');
const vistaCalendario = document.getElementById('vista-calendario');
const mapaResumen = document.getElementById('mapa-resumen');
const mapaAyuda = document.getElementById('mapa-ayuda');

// ---------- Pestañas: Calendario / Mapa ----------

document.querySelectorAll('.pestana').forEach((pestana) => {
    pestana.addEventListener('click', () => cambiarVistaRegistro(pestana.dataset.vista));
});

function cambiarVistaRegistro(vista) {
    vistaRegistro = vista;
    document.querySelectorAll('.pestana').forEach((p) => {
        p.classList.toggle('activa', p.dataset.vista === vista);
        p.setAttribute('aria-selected', String(p.dataset.vista === vista));
    });
    vistaCalendario.hidden = vista !== 'calendario';
    vistaMapa.hidden = vista !== 'mapa';
    if (vista === 'mapa') {
        ajustarVistaMapa = true;
        renderMapa();
    }
}

// ---------- Agrupar las fotos por lugar ----------

function agruparPorLugar(capturas) {
    const lugares = [];
    capturas
        .filter((c) => c.lat !== null && c.lat !== undefined)
        .forEach((c) => {
            let lugar = lugares.find((l) => distanciaMetros(l.lat, l.lon, c.lat, c.lon) < RADIO_LUGAR);
            if (!lugar) {
                lugar = { lat: c.lat, lon: c.lon, capturas: [] };
                lugares.push(lugar);
            }
            lugar.capturas.push(c);
            // El centro del lugar es el promedio de sus fotos
            const n = lugar.capturas.length;
            lugar.lat += (c.lat - lugar.lat) / n;
            lugar.lon += (c.lon - lugar.lon) / n;
        });
    return lugares;
}

// Nombre del lugar: la calle o el distrito de la foto más reciente que lo tenga
function nombreLugar(lugar) {
    const conDatos = lugar.capturas.slice().reverse();
    const conCalle = conDatos.find((c) => c.calle);
    if (conCalle) return conCalle.calle;
    const conLugar = conDatos.find((c) => c.lugar);
    if (conLugar) return conLugar.lugar;
    return formatoCoordenadas(lugar.lat, lugar.lon);
}

// ---------- Pin rojo ----------

function iconoPin(cantidad, conAlerta) {
    return L.divIcon({
        className: 'pin-mapa' + (conAlerta ? ' con-alerta' : ''),
        html:
            '<svg viewBox="0 0 32 42" width="32" height="42" aria-hidden="true">' +
            '<path d="M16 1C7.7 1 1 7.6 1 15.8 1 27 16 41 16 41s15-14 15-25.2C31 7.6 24.3 1 16 1z" fill="#e02424" stroke="#fff" stroke-width="2"/>' +
            '<circle cx="16" cy="15.5" r="5.5" fill="#fff"/></svg>' +
            (cantidad > 1 ? '<span class="pin-cantidad">' + cantidad + '</span>' : ''),
        iconSize: [32, 42],
        iconAnchor: [16, 41]     // la punta del pin marca el lugar exacto
    });
}

// ---------- Dibujar el mapa ----------

function crearMapa() {
    mapaRegistro = L.map('mapa-registro', { zoomControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
    }).addTo(mapaRegistro);
    capaPines = L.layerGroup().addTo(mapaRegistro);
}

async function renderMapa() {
    if (typeof L === 'undefined') {
        mapaResumen.textContent = t('No se pudo cargar el mapa. Revisa tu conexión a internet.');
        return;
    }
    if (!mapaRegistro) crearMapa();

    const capturas = await capturasDeLaObra();
    const lugares = agruparPorLugar(capturas);
    const conGps = lugares.reduce((suma, l) => suma + l.capturas.length, 0);
    const sinGps = capturas.length - conGps;

    // Resumen arriba del mapa
    let resumen = lugares.length
        ? tn(lugares.length, '1 lugar', '{n} lugares') + ' · ' + textoCantidad(conGps)
        : t('Aún no hay fotos con GPS.');
    if (sinGps > 0) resumen += ' · ' + tn(sinGps, '1 sin GPS (no sale en el mapa)', '{n} sin GPS (no salen en el mapa)');
    mapaResumen.textContent = resumen;
    mapaAyuda.hidden = lugares.length === 0;

    // Pines
    capaPines.clearLayers();
    lugares.forEach((lugar) => {
        const pin = L.marker([lugar.lat, lugar.lon], {
            icon: iconoPin(lugar.capturas.length, lugar.capturas.some((c) => c.alerta)),
            title: nombreLugar(lugar),
            riseOnHover: true
        });
        pin.on('click', () => abrirLugar(lugar));
        capaPines.addLayer(pin);
    });

    // El mapa estaba oculto: hay que avisarle su tamaño real
    setTimeout(() => {
        mapaRegistro.invalidateSize();
        if (!ajustarVistaMapa) return;
        ajustarVistaMapa = false;
        if (lugares.length) {
            const limites = L.latLngBounds(lugares.map((l) => [l.lat, l.lon]));
            mapaRegistro.fitBounds(limites, { padding: [40, 40], maxZoom: 17 });
        } else if (latitud !== null) {
            mapaRegistro.setView([latitud, longitud], 15);   // donde estoy ahora
        } else {
            mapaRegistro.setView([-12.0464, -77.0428], 12);  // Lima
        }
    }, 0);
}

// ---------- Fotos de un lugar: por mes y por día ----------

const lugarTitulo = document.getElementById('lugar-titulo');
const lugarSubtitulo = document.getElementById('lugar-subtitulo');
const lugarMeses = document.getElementById('lugar-meses');

function abrirLugar(lugar) {
    lugarAbierto = { lat: lugar.lat, lon: lugar.lon };
    mostrarPantalla('lugar');
    renderLugar();
}

document.getElementById('volver-mapa').addEventListener('click', () => {
    mostrarPantalla('calendario');
    cambiarVistaRegistro('mapa');
});

async function renderLugar() {
    if (!lugarAbierto) return;
    // Se vuelve a agrupar (por si se borró o agregó una foto) y se busca el lugar más cercano
    const lugares = agruparPorLugar(await capturasDeLaObra());
    const lugar = lugares
        .map((l) => ({ l: l, d: distanciaMetros(l.lat, l.lon, lugarAbierto.lat, lugarAbierto.lon) }))
        .filter((x) => x.d < RADIO_LUGAR * 2)
        .sort((a, b) => a.d - b.d)
        .map((x) => x.l)[0];

    lugarMeses.innerHTML = '';
    if (!lugar) {
        // Ya no quedan fotos aquí (por ejemplo, se eliminaron)
        lugarTitulo.textContent = t('Sin fotos');
        lugarSubtitulo.textContent = '';
        return;
    }

    const capturas = lugar.capturas.slice().sort((a, b) => b.fecha - a.fecha); // más reciente primero
    const distrito = (capturas.find((c) => c.lugar) || {}).lugar;
    lugarTitulo.textContent = nombreLugar(lugar);
    lugarSubtitulo.textContent = [distrito, textoCantidad(capturas.length), formatoCoordenadas(lugar.lat, lugar.lon)]
        .filter(Boolean).join(' · ');

    // Agrupar por mes: "2026-11"
    const meses = {};
    capturas.forEach((c) => {
        const f = new Date(c.fecha);
        const clave = f.getFullYear() + '-' + dosDigitos(f.getMonth() + 1);
        (meses[clave] = meses[clave] || []).push(c);
    });

    Object.keys(meses).sort().reverse().forEach((claveMes, i) => {
        const delMes = meses[claveMes];
        const [anio, mes] = claveMes.split('-').map(Number);

        // Cada mes se abre y se cierra al tocarlo (el más reciente empieza abierto)
        const bloque = document.createElement('details');
        bloque.className = 'mes-lugar';
        bloque.open = i === 0;

        const titulo = document.createElement('summary');
        titulo.innerHTML = '<span class="mes-lugar-nombre"></span><span class="mes-lugar-cantidad"></span>';
        titulo.querySelector('.mes-lugar-nombre').textContent = mayusculaInicial(MESES_LARGOS[mes - 1]) + ' ' + anio;
        titulo.querySelector('.mes-lugar-cantidad').textContent = textoCantidad(delMes.length);
        bloque.appendChild(titulo);

        // Dentro del mes: un grupo por día
        const dias = agruparPorDia(delMes);
        Object.keys(dias).sort().reverse().forEach((claveDiaMes) => {
            const delDia = dias[claveDiaMes];
            const fecha = fechaDeClave(claveDiaMes);
            const dia = document.createElement('div');
            dia.className = 'dia-lugar';
            const cabecera = document.createElement('p');
            cabecera.className = 'dia-lugar-titulo';
            cabecera.innerHTML = '<span></span><small></small>';
            cabecera.querySelector('span').textContent = mayusculaInicial(DIAS_LARGOS[fecha.getDay()]) + ', ' + textoDiaMes(fecha);
            cabecera.querySelector('small').textContent = textoCantidad(delDia.length);
            dia.append(cabecera, crearTira(delDia));   // crearTira está en evidencias.js
            bloque.appendChild(dia);
        });

        lugarMeses.appendChild(bloque);
    });
}
