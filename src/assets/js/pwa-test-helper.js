/**
 * Script de ayuda para la instalación de PWA
 * Facilita la detección y presentación de prompts de instalación
 */

(function() {
    console.log('[PWA] Inicializando soporte para PWA');
    
    // Verificar si el navegador soporta PWA
    const isPwaSupported = 'serviceWorker' in navigator && window.isSecureContext;
    
    if (!isPwaSupported) {
        console.warn('[PWA] Este navegador no soporta PWA correctamente');
        return;
    }
    
    // Función para detectar la plataforma
    function detectPlatform() {
        const userAgent = navigator.userAgent || navigator.vendor || window.opera;
        const isAndroid = /android/i.test(userAgent);
        const isIOS = /iPad|iPhone|iPod/.test(userAgent) && !window.MSStream;
        const isMobile = isAndroid || isIOS || window.innerWidth <= 768;
        
        return { isAndroid, isIOS, isMobile };
    }
    
    // Verificar inmediatamente la existencia del componente
    setTimeout(() => {
        const { isAndroid, isIOS, isMobile } = detectPlatform();
        const pwaDialog = document.querySelector('app-pwa-install-dialog');
        
        console.log('[PWA] Entorno detectado:', { 
            pwaSupported: isPwaSupported,
            isAndroid, 
            isIOS, 
            isMobile,
            dialogComponenteFound: !!pwaDialog
        });
        
        if (pwaDialog) {
            console.log('[PWA] Componente PWA encontrado en el DOM');
            
            // En Android siempre forzamos mostrar el diálogo para asegurar compatibilidad
            if (isAndroid) {
                console.log('[PWA] Dispositivo Android detectado, forzando mostrar diálogo');
                window.dispatchEvent(new Event('show-pwa-dialog'));
                pwaDialog.dispatchEvent(new CustomEvent('show-dialog', { 
                    detail: { force: true, platform: 'android' } 
                }));
                
                // Si no hay un prompt disponible, simular uno para pruebas
                if (!window.deferredPrompt && Math.random() < 0.5) {
                    console.log('[PWA] Simulando prompt en Android para pruebas');
                    simulatePromptForAndroid();
                }
            }
            // En iOS o con prompt disponible, mostrar normalmente
            else if (isIOS || window.deferredPrompt) {
                console.log('[PWA] Enviando evento para mostrar diálogo');
                window.dispatchEvent(new Event('show-pwa-dialog'));
                pwaDialog.dispatchEvent(new CustomEvent('show-dialog'));
            }
        }
    }, 2000);
    
    // Función para simular un prompt en Android (solo para pruebas)
    function simulatePromptForAndroid() {
        if (!window.deferredPrompt) {
            window.deferredPrompt = {
                prompt: function() { 
                    console.log('[PWA] Simulando prompt nativo en Android'); 
                    return Promise.resolve();
                },
                userChoice: Promise.resolve({ outcome: 'accepted' })
            };
            
            // Notificar a la aplicación
            window.dispatchEvent(new CustomEvent('pwa-prompt-available', { 
                detail: window.deferredPrompt 
            }));
            
            return true;
        }
        return false;
    }
    
    // Función para comprobar si la PWA está instalada
    function isPwaInstalled() {
        return window.matchMedia('(display-mode: standalone)').matches || 
               window.matchMedia('(display-mode: fullscreen)').matches || 
               window.matchMedia('(display-mode: minimal-ui)').matches ||
               window.navigator.standalone === true;
    }
    
    // Verificar periódicamente el estado del componente
    setInterval(() => {
        // No hacer nada si ya está instalada la app
        if (isPwaInstalled()) {
            return;
        }
        
        const { isMobile } = detectPlatform();
        const pwaDialog = document.querySelector('app-pwa-install-dialog');
        const dialogElement = document.querySelector('.pwa-install-dialog');
        const promptAvailable = !!window.deferredPrompt;
        
        const status = {
            componenteEncontrado: !!pwaDialog,
            dialogoEncontrado: !!dialogElement,
            dialogoVisible: dialogElement && window.getComputedStyle(dialogElement).display !== 'none',
            promptDisponible: promptAvailable,
            esMobil: isMobile
        };
        
        // Log menos frecuente para no saturar la consola
        if (Math.random() < 0.2) {
            console.log('[PWA] Verificación periódica:', status);
        }
        
        // Si el componente existe, hay prompt disponible o estamos en móvil pero el diálogo no es visible, intentar mostrarlo
        if (pwaDialog && (promptAvailable || isMobile) && !status.dialogoVisible) {
            console.log('[PWA] Componente encontrado pero diálogo no visible, intentando mostrarlo');
            window.dispatchEvent(new Event('show-pwa-dialog'));
            pwaDialog.dispatchEvent(new CustomEvent('show-dialog'));
        }
    }, 10000); // Verificar cada 10 segundos
    
    // Exponer funciones de ayuda al ámbito global
    window.pwaHelper = {
        // Ver si podemos mostrar el diálogo
        checkCanShowDialog: function() {
            const { isAndroid, isIOS, isMobile } = detectPlatform();
            const promptAvailable = !!window.deferredPrompt;
            const isInstalled = isPwaInstalled();
            
            return {
                canShow: (promptAvailable || isMobile) && !isInstalled,
                isInstalled,
                promptAvailable,
                isAndroid,
                isIOS,
                isMobile
            };
        },
        
        // Forzar mostrar diálogo
        showDialog: function() {
            console.log('[PWA] Intentando forzar mostrar diálogo');
            
            // Buscar el componente
            const pwaDialog = document.querySelector('app-pwa-install-dialog');
            if (pwaDialog) {
                console.log('[PWA] Componente encontrado, enviando evento show-dialog');
                pwaDialog.dispatchEvent(new CustomEvent('show-dialog', { detail: { force: true } }));
            }
            
            // Disparar evento global
            window.dispatchEvent(new Event('show-pwa-dialog'));
            
            return {
                componenteEncontrado: !!pwaDialog
            };
        },
        
        // Simular prompt disponible (solo para depuración)
        simulatePrompt: function() {
            if (!window.deferredPrompt) {
                // Crear un objeto que simule el evento deferredPrompt 
                window.deferredPrompt = {
                    prompt: function() { 
                        console.log('[PWA] Simulando prompt nativo'); 
                        return Promise.resolve();
                    },
                    userChoice: Promise.resolve({ outcome: 'accepted' })
                };
                
                // Disparar eventos como si hubiera un prompt disponible
                window.dispatchEvent(new CustomEvent('pwa-can-install', { detail: window.deferredPrompt }));
                window.dispatchEvent(new CustomEvent('pwa-prompt-available', { detail: window.deferredPrompt }));
                
                console.log('[PWA] Prompt simulado creado correctamente');
                return true;
            }
            
            return false;
        }
    };
})(); 