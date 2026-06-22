/**
 * Script para verificar y arreglar problemas con Service Workers
 */
(function() {
    if (!('serviceWorker' in navigator)) {
        console.error('[SW-CHECK] Este navegador no soporta Service Workers');
        return;
    }

    function registerAngularServiceWorker() {
        return navigator.serviceWorker.register('/ngsw-worker.js')
            .then(registration => {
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

    navigator.serviceWorker.getRegistrations().then(registrations => {
        if (registrations.length === 0) {
            console.warn('[SW-CHECK] No hay Service Workers registrados, intentando registrar');
            registerAngularServiceWorker()
                .catch(err => {
                    console.error('[SW-CHECK] No se pudo registrar el Service Worker:', err);
                });
        } else {
            let activeCount = 0;
            let angularSWExists = false;

            registrations.forEach(registration => {
                if (registration.scope.includes(window.location.origin)) {
                    angularSWExists = true;
                }

                if (registration.active) {
                    activeCount++;
                } else if (registration.waiting) {
                    registration.waiting.postMessage({ type: 'SKIP_WAITING' });
                }
            });

            if (activeCount === 0) {
                console.warn('[SW-CHECK] No hay Service Workers activos, intentando registrar uno nuevo');
                registerAngularServiceWorker()
                    .catch(err => {
                        console.error('[SW-CHECK] No se pudo registrar el Service Worker:', err);
                    });
            } else if (!angularSWExists) {
                console.warn('[SW-CHECK] No se encontró el SW de Angular, intentando registrarlo');
                registerAngularServiceWorker().catch(err => {
                    console.error('[SW-CHECK] No se pudo registrar el SW de Angular:', err);
                });
            }
        }
    }).catch(error => {
        console.error('[SW-CHECK] Error al verificar Service Workers:', error);
    });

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

    setInterval(refreshServiceWorker, 60000);

    window.serviceWorkerUtils = {
        check: () => navigator.serviceWorker.getRegistrations(),
        refresh: refreshServiceWorker,
        registerAngular: registerAngularServiceWorker
    };
})();
