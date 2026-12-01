// =====================================================
// SERVICE WORKER: el "ayudante" que permite instalar TIMEDRIVE
// como app y abrirla aunque no haya internet (en obra pasa seguido).
//
// Estrategia "primero internet, si no, la copia":
//  - Con señal: se descarga la versión más nueva y se guarda una copia.
//  - Sin señal: se usa la última copia guardada.
// Solo se guardan los archivos de la propia app. Google (inicio de sesión,
// Drive) y los mapas siempre van directo a internet.
// =====================================================

const CACHE = 'timedrive-v1';

const ARCHIVOS_APP = [
    './',
    './index.html',
    './manifest.json',
    './iconos/icono-192.png',
    './iconos/icono-512.png'
];

// Al instalarse: guardar lo básico para abrir sin internet
self.addEventListener('install', (evento) => {
    evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ARCHIVOS_APP)));
    self.skipWaiting();
});

// Al activarse: borrar copias de versiones viejas del ayudante
self.addEventListener('activate', (evento) => {
    evento.waitUntil(
        caches.keys()
            .then((nombres) => Promise.all(nombres.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (evento) => {
    const pedido = evento.request;
    // Solo lecturas (GET) de nuestro propio sitio. Subidas a Drive, Google, mapas: no se tocan.
    if (pedido.method !== 'GET' || new URL(pedido.url).origin !== self.location.origin) return;

    evento.respondWith(
        fetch(pedido)
            .then((respuesta) => {
                if (respuesta.ok) {
                    const copia = respuesta.clone();
                    caches.open(CACHE).then((cache) => cache.put(pedido, copia));
                }
                return respuesta;
            })
            .catch(() =>
                caches.match(pedido).then((guardada) =>
                    // Si se abre la app sin señal con una dirección rara, se muestra la página principal
                    guardada ||
                    (pedido.mode === 'navigate' ? caches.match('./index.html') : Response.error())
                )
            )
    );
});
