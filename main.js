// =====================================================
// INICIO DE LA APP
// Este archivo va al final para que todas las funciones ya existan.
// =====================================================

async function iniciarApp() {
    cargarLogoObra();          // logo de la obra activa en el sello
    actualizarOrientacion();   // ¿el celular ya está horizontal?
    actualizarCuentaUI();

    // Miniatura de la última captura en el botón "Galería"
    try {
        const capturas = await leerTodasLasCapturas();
        if (capturas.length) {
            mostrarUltimaMiniatura(capturas[capturas.length - 1].miniatura);
            pintarIconoEstado(capturas[capturas.length - 1]);
        }
    } catch (error) {
        console.log('No se pudo leer el almacén:', error);
    }

    encenderCamara();
    iniciarGPS();
    requestAnimationFrame(dibujarFotograma);

    revisarInvitacion();       // ¿se abrió la app con un enlace de invitación?
}

iniciarApp();

// =====================================================
// APP INSTALABLE
// =====================================================

// El "service worker" (sw.js) permite instalar la app y abrirla sin internet
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch((error) => {
            console.log('No se pudo activar el modo app:', error);
        });
    });
}

// Chrome avisa cuando la app se puede instalar: ahí aparece el botón en Perfil
const botonInstalar = document.getElementById('boton-instalar');
let pedidoInstalacion = null;

window.addEventListener('beforeinstallprompt', (evento) => {
    evento.preventDefault();          // en vez del aviso de Chrome, usamos nuestro botón
    pedidoInstalacion = evento;
    botonInstalar.hidden = false;
});

botonInstalar.addEventListener('click', async () => {
    if (!pedidoInstalacion) return;
    pedidoInstalacion.prompt();       // muestra la ventana "¿Instalar TIMEDRIVE?"
    await pedidoInstalacion.userChoice;
    pedidoInstalacion = null;
    botonInstalar.hidden = true;
});

window.addEventListener('appinstalled', () => {
    botonInstalar.hidden = true;
    mostrarAviso(t('✅ TIMEDRIVE quedó instalada. Ábrela desde la pantalla de inicio.'), 5000);
});
