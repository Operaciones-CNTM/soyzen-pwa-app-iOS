/**
 * Script para verificar y arreglar problemas con Service Workers
 */
(function() {
    // Comprobar si hay soporte para Service Worker
    if (!('serviceWorker' in navigator)) {
        console.error('[SW-CHECK] Este navegador no soporta Service Workers');
        return;
    }
    
    // Intentar registrar directamente el SW de Angular
    function registerAngularServiceWorker() {
        return navigator.serviceWorker.register('/ngsw-worker.js')
            .then(registration => {
                // Forzar la activación inmediata
                if (registration.installing) {
                    registration.installing.addEventListener('statechange', event => {
                        if (event.target.state === 'installed') {
                            registration.waiting.postMessage({ type: 'SKIP_WAITING' });
                        }
                    });
                }
                
                if (registration.waiting) {
                    registration.waiting.postMessage({ type: 'SKIP_WAITING' });
                }
                
                return registration;
            })
            .catch(error => {
                console.error('[SW-CHECK] Error al registrar Service Worker Angular:', error);
                throw error;
            });
    }
    
    // Intentar registrar el SW de CleverTap como fallback
    function registerCleverTapServiceWorker() {
        return navigator.serviceWorker.register('/clevertap_sw.js')
            .then(registration => {
                return registration;
            })
            .catch(error => {
                console.error('[SW-CHECK] Error al registrar Service Worker CleverTap:', error);
                throw error;
            });
    }
    
    // Verificar si hay Service Workers registrados
    navigator.serviceWorker.getRegistrations().then(registrations => {
        // Si no hay ninguno registrado, intentar registrar
        if (registrations.length === 0) {
            console.warn('[SW-CHECK] No hay Service Workers registrados, intentando registrar');
            registerAngularServiceWorker()
                .catch(() => registerCleverTapServiceWorker())
                .catch(err => {
                    console.error('[SW-CHECK] No se pudo registrar ningún Service Worker:', err);
                });
        } else {
            // Verificar si están activos
            let activeCount = 0;
            let angularSWExists = false;
            
            registrations.forEach(registration => {
                // Verificar si es el SW de Angular
                if (registration.scope.includes(window.location.origin)) {
                    angularSWExists = true;
                }
                
                if (registration.active) {
                    activeCount++;
                } else if (registration.waiting) {
                    // Activar el waiting SW
                    registration.waiting.postMessage({ type: 'SKIP_WAITING' });
                }
            });
            
            if (activeCount === 0) {
                console.warn('[SW-CHECK] No hay Service Workers activos, intentando registrar uno nuevo');
                registerAngularServiceWorker()
                    .catch(() => registerCleverTapServiceWorker())
                    .catch(err => {
                        console.error('[SW-CHECK] No se pudo registrar ningún Service Worker:', err);
                    });
            } else if (!angularSWExists) {
                // Si no existe el SW de Angular, intentar registrarlo
                console.warn('[SW-CHECK] No se encontró el SW de Angular, intentando registrarlo');
                registerAngularServiceWorker().catch(err => {
                    console.error('[SW-CHECK] No se pudo registrar el SW de Angular:', err);
                });
            }
        }
    }).catch(error => {
        console.error('[SW-CHECK] Error al verificar Service Workers:', error);
    });
    
    // Función para registrar el Service Worker (Versión antigua, mantenida para compatibilidad)
    function registerServiceWorker() {
        // Intentar con el SW predeterminado de Angular
        registerAngularServiceWorker()
            .catch(() => {
                // Intentar con el SW de CleverTap como alternativa
                return registerCleverTapServiceWorker();
            })
            .catch(error => {
                console.error('[SW-CHECK] Error al registrar Service Workers:', error);
            });
    }
    
    // Función para reactivar el Service Worker
    function refreshServiceWorker() {
        navigator.serviceWorker.getRegistrations()
            .then(registrations => {
                registrations.forEach(registration => {
                    registration.update();

                    if (registration.waiting) {
                        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
                    }
                });
            })
            .catch(error => {
                console.error('[SW-CHECK] Error al actualizar Service Workers:', error);
            });
    }
    
    // Verificación periódica
    setInterval(refreshServiceWorker, 60000); // Verificar cada minuto
    
    // Exposición de utilidades
    window.serviceWorkerUtils = {
        check: () => {
            return navigator.serviceWorker.getRegistrations();
        },
        refresh: refreshServiceWorker,
        register: registerServiceWorker,
        registerAngular: registerAngularServiceWorker,
        registerCleverTap: registerCleverTapServiceWorker
    };
})(); 