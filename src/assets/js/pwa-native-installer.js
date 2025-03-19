/**
 * Script simplificado para instalación nativa de PWA
 * SOLO usa el prompt nativo del navegador, sin instrucciones manuales
 */
(function() {
    // Variable para almacenar el evento beforeinstallprompt
    let deferredPrompt = null;
    
    // Configuración de logs
    const DEBUG = true;
    function log(message) {
        if (DEBUG) console.log(`[PWA] ${message}`);
    }
    
    log('Inicializando instalador PWA nativo');
    
    // Detectar si la app ya está instalada
    function isAppInstalled() {
        return window.matchMedia('(display-mode: standalone)').matches || 
               window.matchMedia('(display-mode: fullscreen)').matches || 
               window.matchMedia('(display-mode: minimal-ui)').matches || 
               (window.navigator.standalone === true);
    }
    
    // Paso 1: Capturar el evento beforeinstallprompt
    window.addEventListener('beforeinstallprompt', (e) => {
        log('Evento beforeinstallprompt capturado');
        
        // Prevenir que el navegador muestre automáticamente el prompt
        e.preventDefault();
        
        // Guardar el evento para usarlo cuando el usuario haga clic en instalar
        deferredPrompt = e;
        window.deferredPrompt = e;
        
        // Notificar a la aplicación que el prompt está disponible
        window.dispatchEvent(new CustomEvent('pwa-prompt-available'));
        
        log('Prompt guardado, esperando acción del usuario');
    });
    
    // Escuchar evento de instalación exitosa
    window.addEventListener('appinstalled', (event) => {
        log('PWA instalada exitosamente');
        deferredPrompt = null;
        window.deferredPrompt = null;
        window.dispatchEvent(new CustomEvent('pwa-installed-success'));
    });
    
    // Objeto global con métodos para control de PWA
    window.pwaInstaller = {
        // Método principal: mostrar el prompt nativo
        showPrompt: function() {
            if (!deferredPrompt) {
                log('Error: No hay prompt nativo disponible');
                return false;
            }
            
            log('Mostrando diálogo nativo de instalación');
            
            try {
                // Mostrar el diálogo nativo de instalación
                deferredPrompt.prompt();
                
                // Esperar a que el usuario decida
                deferredPrompt.userChoice.then((choice) => {
                    if (choice.outcome === 'accepted') {
                        log('Usuario aceptó la instalación');
                        
                        // El navegador se encargará de la instalación automáticamente
                        // No necesitamos hacer nada más
                        
                        window.dispatchEvent(new CustomEvent('pwa-installation-accepted'));
                    } else {
                        log('Usuario rechazó la instalación');
                        window.dispatchEvent(new CustomEvent('pwa-installation-rejected'));
                    }
                    
                    // Limpiar el prompt después de usarlo
                    deferredPrompt = null;
                    window.deferredPrompt = null;
                }).catch(err => {
                    log('Error en userChoice: ' + err);
                });
                
                return true;
            } catch (err) {
                log('Error al mostrar el prompt nativo: ' + err);
                return false;
            }
        },
        
        // Verificar si el prompt está disponible
        isAvailable: function() {
            return !!deferredPrompt;
        },
        
        // Verificar si la app ya está instalada
        isInstalled: function() {
            return isAppInstalled();
        },
        
        // Forzar verificación del estado
        forceCheck: function() {
            const promptExists = !!deferredPrompt;
            const installed = isAppInstalled();
            const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
            
            log(`Estado: promptExists=${promptExists}, installed=${installed}, mobile=${isMobile}`);
            
            return {
                promptExists: promptExists,
                isInstalled: installed,
                isMobile: isMobile,
                elementsExist: false
            };
        },
        
        // Obtener estado actual
        getStatus: function() {
            return {
                promptAvailable: !!deferredPrompt,
                promptShown: false,
                isMobile: /Android|iPhone|iPad|iPod/i.test(navigator.userAgent),
                isInstalled: isAppInstalled(),
                installable: !!deferredPrompt
            };
        }
    };
    
    // Verificación inicial después de cargar la página
    window.addEventListener('load', function() {
        setTimeout(function() {
            // Si la PWA ya está instalada, no hacer nada
            if (isAppInstalled()) {
                log('La PWA ya está instalada');
                return;
            }
            
            // Verificar si hay un prompt disponible para notificar a la aplicación
            if (deferredPrompt) {
                log('Prompt disponible en carga inicial, notificando a la app');
                window.dispatchEvent(new CustomEvent('pwa-prompt-available'));
            } else {
                log('No hay prompt disponible en carga inicial');
            }
        }, 2000);
    });
})(); 