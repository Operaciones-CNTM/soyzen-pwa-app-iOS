/**
 * Script de ayuda para la instalación de PWA
 * Solo se usa para capturar el evento beforeinstallprompt y proporcionar detección de instalación
 */

(function() {
    console.log('[PWA] Inicializando soporte para PWA');
    
    // Verificar si el navegador soporta PWA
    const isPwaSupported = 'serviceWorker' in navigator && window.isSecureContext;
    
    if (!isPwaSupported) {
        console.warn('[PWA] Este navegador no soporta PWA correctamente');
        return;
    }
    
    // Exponer funciones de ayuda al ámbito global - solo para diagnóstico si es necesario
    window.pwaHelper = {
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
            
            console.log('[PWA] Estado de la PWA:');
            console.log('- Instalada (standalone): ' + isStandalone);
            console.log('- Marcada como instalada: ' + isInstalled);
            console.log('- Diálogo descartado: ' + isDismissed);
            
            return {
                isStandalone,
                isInstalled,
                isDismissed
            };
        },
        
        // Resetear estado (solo para diagnóstico)
        resetPwaState: function() {
            localStorage.removeItem('pwa-installed');
            localStorage.removeItem('pwa-install-dismissed');
            console.log('[PWA] Estado de PWA reseteado');
        }
    };
})(); 