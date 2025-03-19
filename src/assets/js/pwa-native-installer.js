/**
 * Script para mostrar el prompt nativo de instalación PWA
 * 
 * Este script se encarga de:
 * 1. Detectar si es un dispositivo móvil
 * 2. Capturar el evento beforeinstallprompt
 * 3. Mostrar el prompt nativo después de 35 segundos
 */
(function() {
    // Variable para almacenar el evento beforeinstallprompt
    let deferredPrompt = null;
    
    // Función para detectar si es un dispositivo móvil
    function isMobileDevice() {
        const userAgent = navigator.userAgent || navigator.vendor || window.opera;
        const isAndroid = /android/i.test(userAgent);
        const isIOS = /iPad|iPhone|iPod/.test(userAgent) && !window.MSStream;
        const isMobile = isAndroid || isIOS || window.innerWidth <= 768;
        
        return isMobile;
    }
    
    // Función para verificar si la PWA ya está instalada
    function isPwaInstalled() {
        return window.matchMedia('(display-mode: standalone)').matches || 
               window.matchMedia('(display-mode: fullscreen)').matches || 
               window.matchMedia('(display-mode: minimal-ui)').matches ||
               window.navigator.standalone === true;
    }
    
    // Escuchar el evento beforeinstallprompt
    window.addEventListener('beforeinstallprompt', (e) => {
        console.log('[PWA-INSTALLER] Evento beforeinstallprompt interceptado');
        
        // Prevenir que Chrome muestre el prompt automáticamente
        e.preventDefault();
        
        // Guardar el evento para usarlo más tarde
        deferredPrompt = e;
        
        // Guardar el evento en window para que esté disponible en todas partes
        window.deferredPrompt = e;
        
        // Notificar a otros componentes que el prompt está disponible
        window.dispatchEvent(new CustomEvent('pwa-prompt-available'));
        
        console.log('[PWA-INSTALLER] Prompt guardado, se mostrará después de 35 segundos');
    });
    
    // Escuchar cuando la app se instala para limpiar el prompt
    window.addEventListener('appinstalled', () => {
        console.log('[PWA-INSTALLER] PWA instalada correctamente');
        deferredPrompt = null;
        window.deferredPrompt = null;
    });
    
    // Función para mostrar el prompt nativo
    function showNativePrompt() {
        if (!deferredPrompt) {
            console.log('[PWA-INSTALLER] No hay prompt disponible para mostrar');
            return;
        }
        
        console.log('[PWA-INSTALLER] Mostrando prompt nativo');
        
        // Mostrar prompt nativo
        deferredPrompt.prompt();
        
        // Esperar a que el usuario responda al prompt
        deferredPrompt.userChoice.then((choiceResult) => {
            if (choiceResult.outcome === 'accepted') {
                console.log('[PWA-INSTALLER] Usuario aceptó la instalación');
            } else {
                console.log('[PWA-INSTALLER] Usuario rechazó la instalación');
            }
            
            // Limpiar el prompt después de usarlo
            deferredPrompt = null;
            window.deferredPrompt = null;
        });
    }
    
    // Esperar a que el documento esté cargado
    window.addEventListener('load', () => {
        // Verificar si es un dispositivo móvil y si la PWA no está instalada
        if (isMobileDevice() && !isPwaInstalled()) {
            console.log('[PWA-INSTALLER] Dispositivo móvil detectado, programando prompt en 35 segundos');
            
            // Esperar 35 segundos antes de mostrar el prompt
            setTimeout(() => {
                if (deferredPrompt) {
                    console.log('[PWA-INSTALLER] Mostrando prompt después de 35 segundos');
                    showNativePrompt();
                } else {
                    console.log('[PWA-INSTALLER] No hay prompt disponible después de esperar 35 segundos');
                }
            }, 35000); // 35 segundos
        } else {
            console.log('[PWA-INSTALLER] No es dispositivo móvil o la PWA ya está instalada');
        }
    });
    
    // Exponer funciones útiles al ámbito global
    window.pwaInstaller = {
        showPrompt: showNativePrompt,
        isAvailable: () => !!deferredPrompt,
        isMobile: isMobileDevice,
        isInstalled: isPwaInstalled,
        getStatus: () => ({
            promptAvailable: !!deferredPrompt,
            isMobile: isMobileDevice(),
            isInstalled: isPwaInstalled()
        })
    };
})(); 