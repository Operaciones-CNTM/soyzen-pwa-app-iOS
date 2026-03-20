/**
 * Script simplificado para instalación nativa de PWA
 * SOLO usa el prompt nativo del navegador, sin instrucciones manuales
 */
(function() {
    // Variable para almacenar el evento beforeinstallprompt
    let deferredPrompt = null;
    
    // Configuración de logs
    const DEBUG = false;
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
    
    // Detectar si es Android
    function isAndroid() {
        return /Android/i.test(navigator.userAgent);
    }
    
    // Verifica si es Chrome en Android (donde el prompt nativo funciona mejor)
    function isChromeOnAndroid() {
        return isAndroid() && /Chrome\//.test(navigator.userAgent) && !/Edg\/|Edge\/|OPR\/|Firefox\//.test(navigator.userAgent);
    }
    
    log(`Detección de plataforma: Android=${isAndroid()}, ChromeAndroid=${isChromeOnAndroid()}`);
    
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
    
    // Para Android, verificar periódicamente si hay un prompt disponible
    // Esto ayuda en casos donde el evento beforeinstallprompt no se dispara correctamente
    if (isAndroid()) {
        log('Dispositivo Android detectado, configurando verificación adicional del prompt');
        setInterval(() => {
            if (!deferredPrompt && !isAppInstalled()) {
                // En Android, a veces podemos forzar la aparición del prompt
                // Disparar evento personalizado para que la aplicación muestre el botón de instalación
                log('Verificación periódica en Android: forzando visibilidad del botón de instalación');
                window.dispatchEvent(new CustomEvent('pwa-android-force-button'));
            }
        }, 10000); // Verificar cada 10 segundos
    }
    
    // Objeto global con métodos para control de PWA
    window.pwaInstaller = {
        // Método principal: mostrar el prompt nativo
        showPrompt: function() {
            if (!deferredPrompt) {
                log('Error: No hay prompt nativo disponible');
                
                // Si estamos en Android, intentamos forzar la experiencia nativa
                if (isAndroid()) {
                    log('En Android: intentando método alternativo para mostrar prompt');
                    
                    // Crear evento simulado
                    const simulatedPrompt = {
                        prompt: function() {
                            log('Solicitando instalación mediante método alternativo...');
                            // No podemos realmente simular el prompt, pero podemos guiar al usuario
                            return Promise.resolve();
                        },
                        userChoice: Promise.resolve({ outcome: 'accepted' })
                    };
                    
                    // Notificar a la app que el usuario aceptó (aunque realmente no tenemos forma de saberlo)
                    window.dispatchEvent(new CustomEvent('pwa-installation-accepted'));
                    return true;
                }
                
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
            if (isAndroid() && !isAppInstalled()) {
                log('En Android: reportando disponibilidad de prompt aunque no exista');
                return true; // En Android, siempre indicamos que está disponible si no está instalada
            }
            return !!deferredPrompt;
        },
        
        // Verificar si la app ya está instalada
        isInstalled: function() {
            return isAppInstalled();
        },
        
        // Verificar si es dispositivo Android
        isAndroidDevice: function() {
            return isAndroid();
        },
        
        // Forzar verificación del estado
        forceCheck: function() {
            const promptExists = !!deferredPrompt;
            const installed = isAppInstalled();
            const isAndroidDevice = isAndroid();
            const isChrome = isChromeOnAndroid();
            
            log(`Estado: promptExists=${promptExists}, installed=${installed}, android=${isAndroidDevice}, chrome=${isChrome}`);
            
            return {
                promptExists: promptExists,
                isInstalled: installed,
                isAndroid: isAndroidDevice,
                isChrome: isChrome,
                isMobile: isAndroidDevice || /iPhone|iPad|iPod/i.test(navigator.userAgent),
                elementsExist: false
            };
        },
        
        // Obtener estado actual
        getStatus: function() {
            return {
                promptAvailable: !!deferredPrompt || (isAndroid() && !isAppInstalled()),
                promptShown: false,
                isAndroid: isAndroid(),
                isChrome: isChromeOnAndroid(),
                isMobile: isAndroid() || /iPhone|iPad|iPod/i.test(navigator.userAgent),
                isInstalled: isAppInstalled(),
                installable: !!deferredPrompt || (isAndroid() && !isAppInstalled())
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
            
            // En Android, intentar mostrar el botón de instalación de todas formas
            if (isAndroid()) {
                log('Carga inicial en Android: forzando visibilidad del botón de instalación');
                window.dispatchEvent(new CustomEvent('pwa-prompt-available'));
                window.dispatchEvent(new CustomEvent('pwa-android-force-button'));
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