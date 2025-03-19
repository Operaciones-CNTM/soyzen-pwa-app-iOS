/**
 * Script de ayuda para probar la instalación de PWA
 * Este script simula el evento beforeinstallprompt para pruebas
 */

(function() {
    console.log('[PWA-Helper] Inicializando script de ayuda para PWA');
    
    // Verificar si el navegador soporta PWA
    const isPwaSupported = 'serviceWorker' in navigator && window.isSecureContext;
    
    if (!isPwaSupported) {
        console.warn('[PWA-Helper] Este navegador no soporta PWA correctamente');
        return;
    }
    
    // Función para simular un evento beforeinstallprompt válido
    function simulateBeforeInstallPromptEvent() {
        console.log('[PWA-Helper] Simulando evento beforeinstallprompt');
        
        // Crear un evento personalizado que imita el comportamiento del evento beforeinstallprompt
        const simulatedEvent = new CustomEvent('beforeinstallprompt', {
            bubbles: true,
            cancelable: true
        });
        
        // Agregar las propiedades y métodos necesarios
        simulatedEvent.prompt = function() {
            console.log('[PWA-Helper] Método prompt() llamado');
            return Promise.resolve();
        };
        
        simulatedEvent.userChoice = Promise.resolve({ outcome: 'accepted' });
        simulatedEvent.platforms = ['web'];
        
        // Establecer el evento como confiable (aunque esto no puede establecerse realmente)
        // Object.defineProperty(simulatedEvent, 'isTrusted', { value: true });
        
        // Disparar el evento
        window.dispatchEvent(simulatedEvent);
        
        console.log('[PWA-Helper] Evento simulado disparado');
        return simulatedEvent;
    }
    
    // Función para mostrar el diálogo directamente (dispara un evento global)
    function triggerDialogEvent() {
        console.log('[PWA-Helper] Disparando evento global show-pwa-dialog');
        window.dispatchEvent(new Event('show-pwa-dialog'));
        
        // También intentamos acceder al componente directamente
        setTimeout(function() {
            const pwaComponent = document.querySelector('app-pwa-install-dialog');
            if (pwaComponent) {
                console.log('[PWA-Helper] Componente encontrado, enviando evento personalizado');
                pwaComponent.dispatchEvent(new CustomEvent('show-dialog', { detail: { force: true } }));
            } else {
                console.warn('[PWA-Helper] No se encontró el componente de diálogo');
            }
            
            // Como último recurso, intentar forzar la visualización a través del window.pwaDebug
            if (window.pwaDebug && window.pwaDebug.forceShowDirectly) {
                console.log('[PWA-Helper] Llamando a pwaDebug.forceShowDirectly()');
                window.pwaDebug.forceShowDirectly();
            }
        }, 500);
        
        return true;
    }
    
    // Función para forzar mostrar diálogo sin condiciones
    function forceShowDialog() {
        // Primero intentamos usando el método de debug
        if (window.pwaDebug && window.pwaDebug.forceShowDirectly) {
            console.log('[PWA-Helper] Forzando mostrar diálogo usando pwaDebug.forceShowDirectly()');
            window.pwaDebug.forceShowDirectly();
            return true;
        }
        
        // Luego intentamos con eventos
        triggerDialogEvent();
        
        // Finalmente intentamos manipular el DOM directamente
        setTimeout(() => {
            const appComponent = document.querySelector('app-pwa-install-dialog');
            if (appComponent) {
                console.log('[PWA-Helper] Intentando forzar visibilidad directamente en el DOM');
                
                // Intentamos agregar un estilo para forzar la visibilidad
                const styleElement = document.createElement('style');
                styleElement.innerHTML = `
                    .pwa-install-dialog {
                        display: block !important;
                        visibility: visible !important;
                        opacity: 1 !important;
                        z-index: 9999 !important;
                    }
                    .pwa-backdrop {
                        display: block !important;
                        visibility: visible !important;
                        opacity: 1 !important;
                        z-index: 9990 !important;
                    }
                `;
                document.head.appendChild(styleElement);
                
                // Crear un backdrop y diálogo manualmente como último recurso
                setTimeout(() => {
                    if (!document.querySelector('.pwa-install-dialog')) {
                        console.log('[PWA-Helper] Creando diálogo falso como último recurso');
                        const backdropDiv = document.createElement('div');
                        backdropDiv.className = 'pwa-backdrop';
                        backdropDiv.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:9990;';
                        
                        const dialogDiv = document.createElement('div');
                        dialogDiv.className = 'pwa-install-dialog android';
                        dialogDiv.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:80%;max-width:400px;background:white;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.2);z-index:9999;padding:20px;';
                        dialogDiv.innerHTML = `
                            <h2 style="margin-top:0;text-align:center;">Agregar a pantalla de inicio</h2>
                            <p>Instala esta aplicación para acceder más fácilmente.</p>
                            <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:20px;">
                                <button onclick="this.parentNode.parentNode.remove();document.querySelector('.pwa-backdrop').remove();" style="padding:8px 16px;background:transparent;border:none;">Cancelar</button>
                                <button onclick="alert('Esta es una versión simulada del diálogo. Para instalar, use el menú del navegador.');this.parentNode.parentNode.remove();document.querySelector('.pwa-backdrop').remove();" style="padding:8px 16px;background:#7b1fa2;color:white;border:none;border-radius:4px;">Instalar</button>
                            </div>
                        `;
                        
                        document.body.appendChild(backdropDiv);
                        document.body.appendChild(dialogDiv);
                    }
                }, 1000);
            }
        }, 500);
        
        return true;
    }
    
    // Exponer funciones de ayuda al ámbito global
    window.pwaTestHelper = {
        simulateBeforeInstallPromptEvent: simulateBeforeInstallPromptEvent,
        triggerDialogEvent: triggerDialogEvent,
        forceShowDialog: forceShowDialog,
        
        // Verificar si la PWA está instalada
        isPwaInstalled: function() {
            return window.matchMedia('(display-mode: standalone)').matches || 
                   window.matchMedia('(display-mode: fullscreen)').matches || 
                   window.matchMedia('(display-mode: minimal-ui)').matches;
        },
        
        // Verificar estado PWA
        checkPwaStatus: function() {
            const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
            const isInstalled = localStorage.getItem('pwa-installed') === 'true';
            const isDismissed = localStorage.getItem('pwa-install-dismissed') === 'true';
            
            console.log('[PWA-Helper] Estado de la PWA:');
            console.log('- Instalada (standalone): ' + isStandalone);
            console.log('- Marcada como instalada: ' + isInstalled);
            console.log('- Diálogo descartado: ' + isDismissed);
            
            return {
                isStandalone,
                isInstalled,
                isDismissed
            };
        },
        
        // Resetear estado
        resetPwaState: function() {
            localStorage.removeItem('pwa-installed');
            localStorage.removeItem('pwa-install-dismissed');
            console.log('[PWA-Helper] Estado de PWA reseteado');
        }
    };
    
    console.log('[PWA-Helper] Funciones de ayuda disponibles en window.pwaTestHelper');
    
    // Intento inmediato de mostrar el diálogo después de 5 segundos
    setTimeout(() => {
        console.log('[PWA-Helper] Intentando mostrar diálogo automáticamente después de 5 segundos...');
        forceShowDialog();
    }, 5000);
})(); 