/**
 * Script para verificar y arreglar problemas con Service Workers
 */
(function() {
    console.log('[SW-CHECK] Iniciando verificación del Service Worker');
    
    // Comprobar si hay soporte para Service Worker
    if (!('serviceWorker' in navigator)) {
        console.error('[SW-CHECK] Este navegador no soporta Service Workers');
        return;
    }
    
    // Verificar si hay Service Workers registrados
    navigator.serviceWorker.getRegistrations().then(registrations => {
        console.log(`[SW-CHECK] Service Workers registrados: ${registrations.length}`);
        
        // Si no hay ninguno registrado y estamos en producción, intentar registrar
        if (registrations.length === 0) {
            console.warn('[SW-CHECK] No hay Service Workers registrados, intentando registrar');
            registerServiceWorker();
        } else {
            // Verificar si están activos
            let activeCount = 0;
            registrations.forEach(registration => {
                if (registration.active) {
                    activeCount++;
                    console.log(`[SW-CHECK] Service Worker activo: ${registration.scope}`);
                } else if (registration.installing) {
                    console.log(`[SW-CHECK] Service Worker instalándose: ${registration.scope}`);
                } else if (registration.waiting) {
                    console.log(`[SW-CHECK] Service Worker esperando: ${registration.scope}`);
                    // Activar el waiting SW
                    registration.waiting.postMessage({ type: 'SKIP_WAITING' });
                }
            });
            
            if (activeCount === 0) {
                console.warn('[SW-CHECK] No hay Service Workers activos, intentando registrar uno nuevo');
                registerServiceWorker();
            }
        }
    }).catch(error => {
        console.error('[SW-CHECK] Error al verificar Service Workers:', error);
    });
    
    // Función para registrar el Service Worker
    function registerServiceWorker() {
        // Intentar con el SW predeterminado de Angular
        navigator.serviceWorker.register('/ngsw-worker.js')
            .then(registration => {
                console.log('[SW-CHECK] Service Worker registrado con éxito:', registration.scope);
                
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
            })
            .catch(error => {
                console.error('[SW-CHECK] Error al registrar Service Worker:', error);
                
                // Intentar con el SW de CleverTap como alternativa
                navigator.serviceWorker.register('/clevertap_sw.js')
                    .then(registration => {
                        console.log('[SW-CHECK] Service Worker CleverTap registrado con éxito:', registration.scope);
                    })
                    .catch(error => {
                        console.error('[SW-CHECK] Error al registrar Service Worker alternativo:', error);
                    });
            });
    }
    
    // Función para reactivar el Service Worker
    function refreshServiceWorker() {
        navigator.serviceWorker.getRegistrations()
            .then(registrations => {
                registrations.forEach(registration => {
                    registration.update();
                    console.log('[SW-CHECK] Actualizando Service Worker:', registration.scope);
                    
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
            console.log('[SW-CHECK] Verificación manual iniciada');
            return navigator.serviceWorker.getRegistrations();
        },
        refresh: refreshServiceWorker,
        register: registerServiceWorker
    };
})(); 