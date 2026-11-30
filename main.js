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
