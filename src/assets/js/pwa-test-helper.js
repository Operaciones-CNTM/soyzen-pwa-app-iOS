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
    
    // Exponer funciones de ayuda al ámbito global
    window.pwaTestHelper = {
        simulateBeforeInstallPromptEvent: simulateBeforeInstallPromptEvent,
        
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
})(); 