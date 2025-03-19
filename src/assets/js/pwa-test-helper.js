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
    
    // Verificar inmediatamente la existencia del componente (para diagnóstico)
    setTimeout(() => {
        const pwaDialog = document.querySelector('app-pwa-install-dialog');
        console.log('[PWA] ¿Componente PWA encontrado en el DOM?', !!pwaDialog);
        if (pwaDialog) {
            console.log('[PWA] Componente encontrado:', pwaDialog);
            
            // Intentar mostrar el diálogo directamente
            console.log('[PWA] Forzando mostrar el diálogo directamente');
            window.dispatchEvent(new Event('show-pwa-dialog'));
            
            // También intentar con un evento personalizado
            pwaDialog.dispatchEvent(new CustomEvent('show-dialog', { detail: { force: true } }));
        }
    }, 2000);
    
    // Verificar periódicamente el estado del componente
    setInterval(() => {
        const pwaDialog = document.querySelector('app-pwa-install-dialog');
        const dialogElement = document.querySelector('.pwa-install-dialog');
        
        console.log('[PWA] Verificación periódica:', {
            componenteEncontrado: !!pwaDialog,
            dialogoEncontrado: !!dialogElement,
            dialogoVisible: dialogElement && window.getComputedStyle(dialogElement).display !== 'none'
        });
        
        // Si el componente existe pero el diálogo no es visible, intentar mostrarlo
        if (pwaDialog && !dialogElement) {
            console.log('[PWA] Componente encontrado pero diálogo no visible, intentando mostrarlo');
            window.dispatchEvent(new Event('show-pwa-dialog'));
            pwaDialog.dispatchEvent(new CustomEvent('show-dialog'));
        }
    }, 10000); // Verificar cada 10 segundos
    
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
        }
    };
})(); 