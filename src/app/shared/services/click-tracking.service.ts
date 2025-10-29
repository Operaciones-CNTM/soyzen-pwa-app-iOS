import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

/**
 * Servicio profesional para manejar el seguimiento de click_id
 * Utiliza BehaviorSubject para mantener el estado reactivo y permitir
 * el intercambio de datos entre componentes de manera profesional
 */
@Injectable({
  providedIn: 'root'
})
export class ClickTrackingService {
  
  private readonly STORAGE_KEY = 'current_click_id';
  private clickIdSubject = new BehaviorSubject<string | null>(null);
  
  /**
   * Observable público para suscribirse a cambios del click_id
   */
  public clickId$: Observable<string | null> = this.clickIdSubject.asObservable();
  
  // Variable temporal para el click_id capturado inicialmente
  private temporaryClickId: string | null = null;

  constructor() {
    // Recuperar el click_id almacenado si existe al inicializar el servicio
    this.loadStoredClickId();
    
    // Exponer servicio para debugging (solo en desarrollo)
    if (typeof window !== 'undefined') {
      (window as any).clickTrackingDebug = this;
    }
  }

  /**
   * Captura el click_id desde los parámetros de la URL (solo lo guarda temporalmente)
   * @param params QueryParams de Angular Router
   */
  captureClickIdFromUrl(params: any): void {
    //console.log('🔍 [STEP 1] Verificando parámetros de URL:', params);
    const clickId = params['click_id'];
    
    if (clickId && typeof clickId === 'string' && clickId.trim()) {
      this.temporaryClickId = clickId.trim();
      //console.log('📝 [STEP 1 SUCCESS] Click ID capturado temporalmente:', this.temporaryClickId);
      //console.log('📝 Estado actual - Temporal:', this.temporaryClickId, 'Persistente:', this.clickIdSubject.value);
    } /*else {
      console.log('⚠️ [STEP 1 FAIL] No se encontró click_id en los parámetros:', params);
    }*/
  }

  /**
   * Confirma y persiste el click_id cuando el usuario selecciona pago con Stripe
   * Solo debe llamarse cuando el usuario definitivamente va a pagar con Stripe
   */
  confirmStripePayment(): void {
    //console.log('🔒 [STEP 2] Confirmando pago con Stripe...');
    //console.log('🔒 [STEP 2] Estado antes - Temporal:', this.temporaryClickId, 'Persistente:', this.clickIdSubject.value);
    
    if (this.temporaryClickId) {
      this.setClickId(this.temporaryClickId);
      //console.log('✅ [STEP 2 SUCCESS] Click ID confirmado para pago con Stripe:', this.temporaryClickId);
      //console.log('🔒 [STEP 2] Estado después - Temporal:', this.temporaryClickId, 'Persistente:', this.clickIdSubject.value);
    } /*else {
      console.log('⚠️ [STEP 2 FAIL] No hay click_id temporal disponible para confirmar');
      console.log('⚠️ [STEP 2 FAIL] Estado actual - Temporal:', this.temporaryClickId, 'Persistente:', this.clickIdSubject.value);
    }*/
  }
  
  /**
   * Establece el click_id y notifica a todos los suscriptores
   * @param clickId El valor del click_id a almacenar
   */
  private setClickId(clickId: string): void {
    // Almacenar en sessionStorage para persistencia durante la sesión
    sessionStorage.setItem(this.STORAGE_KEY, clickId);
    
    // Notificar a todos los suscriptores
    this.clickIdSubject.next(clickId);
    
    //console.log('✅ Click ID capturado y almacenado:', clickId);
  }

  /**
   * Obtiene el click_id actual de manera síncrona
   * @returns El click_id actual o null si no existe
   */
  getCurrentClickId(): string | null {
    return this.clickIdSubject.value;
  }

  /**
   * Obtiene el click_id con un valor por defecto si no existe
   * @param defaultValue Valor por defecto a retornar si no hay click_id
   * @returns El click_id actual o el valor por defecto
   * @deprecated Use getCurrentClickId() and check for null instead
   */
  getClickIdOrDefault(defaultValue: string = 'GOA1'): string {
    const currentClickId = this.getCurrentClickId();
    return currentClickId || defaultValue;
  }

  /**
   * Obtiene el click_id solo si existe, sin valores por defecto
   * @returns El click_id actual o null si no existe
   */
  getClickIdIfExists(): string | null {
    const currentClickId = this.getCurrentClickId();
    /*console.log('📋 [STEP 3] Obteniendo click_id para enviar al servidor...');
    console.log('📋 [STEP 3] Estado actual - Temporal:', this.temporaryClickId, 'Persistente:', currentClickId);
    console.log('📋 [STEP 3] SessionStorage:', sessionStorage.getItem(this.STORAGE_KEY));
    console.log('📋 [STEP 3] Retornando:', currentClickId);*/
    return currentClickId;
  }

  /**
   * Limpia el click_id almacenado (útil al cerrar sesión o cambiar de usuario)
   */
  clearClickId(): void {
    /*console.log('⚠️ 🔥 LIMPIANDO CLICK_ID!');
    console.log('⚠️ Estado antes de limpiar - Temporal:', this.temporaryClickId, 'Persistente:', this.clickIdSubject.value);
    console.log('⚠️ SessionStorage antes:', sessionStorage.getItem(this.STORAGE_KEY));
    console.log('⚠️ Stack trace:', new Error().stack);*/
    
    sessionStorage.removeItem(this.STORAGE_KEY);
    this.clickIdSubject.next(null);
    //console.log('🧹 Click ID limpiado completamente');
  }

  /**
   * Carga el click_id almacenado desde sessionStorage al inicializar
   */
  private loadStoredClickId(): void {
    const storedClickId = sessionStorage.getItem(this.STORAGE_KEY);
    if (storedClickId) {
      this.clickIdSubject.next(storedClickId);
      //console.log('🔄 Click ID recuperado de sessionStorage:', storedClickId);
    } /*else {
      console.log('ℹ️ No hay click_id almacenado en sessionStorage');
    }*/
  }

  /**
   * Verifica si existe un click_id válido
   * @returns true si existe un click_id válido
   */
  hasValidClickId(): boolean {
    const clickId = this.getCurrentClickId();
    return !!(clickId && clickId.trim());
  }

  /**
   * Limpia el click_id si el usuario navega a rutas que no son de paywall
   * Debe ser llamado desde el router o componentes principales
   */
  checkRouteAndCleanup(currentRoute: string): void {
    //console.log('🛨️ Verificando ruta:', currentRoute);
    
    // Lista más amplia de rutas permitidas, incluyendo posibles redirects de Stripe
    /*const paywallRoutes = [
      '/paywall',
      '/paywall-payment-international', 
      '/paywall-payment-mobile',
      '/paywall-register',
      '/paywall-pay-stripe',
      '/premium/subscription-success',
      '/premium/operator',
      // Posibles rutas de Stripe o redirects
      '/stripe',
      '/checkout',
      '/payment',
      '/success',
      '/return'
    ];*/
    
    // Solo limpiamos si está navegando a rutas completamente diferentes como home, auth, etc.
    const safeRoutes = ['/home', '/auth', '/profile', '/biblioteca', '/programa'];
    const isSafeRoute = safeRoutes.some(route => currentRoute.startsWith(route));
    //const isInPaywallFlow = paywallRoutes.some(route => currentRoute.startsWith(route));
    
    //console.log('🛨️ ¿Está en flujo de paywall?', isInPaywallFlow);
    //console.log('🛨️ ¿Es ruta segura para limpiar?', isSafeRoute);
    //console.log('🛨️ ¿Tiene click_id válido?', this.hasValidClickId());
    
    // Solo limpiar si está en una ruta claramente fuera del flujo Y tiene click_id
    if (isSafeRoute && this.hasValidClickId()) {
      //console.log('🛡️ 🚨 Navegación a ruta segura detectada, limpiando click_id');
      this.clearClickId();
    } /*else {
      console.log('🛨️ ✅ Ruta permitida o no es necesario limpiar');
    }*/
  }

  /**
   * Fuerza la limpieza completa del click_id (temporal y persistente)
   * Útil para limpiar manualmente desde la consola del navegador
   */
  forceCleanup(): void {
    this.temporaryClickId = null;
    this.clearClickId();
    //console.log('🧹✨ Click ID completamente limpiado (temporal y persistente)');
  }

  /**
   * Método de debug para verificar el estado completo del servicio
   * Se puede llamar desde la consola del navegador
   */
  debugStatus(): void {
    console.log('=== CLICK TRACKING SERVICE DEBUG ===');
    console.log('Temporary click_id:', this.temporaryClickId);
    console.log('Current click_id (BehaviorSubject):', this.clickIdSubject.value);
    console.log('SessionStorage value:', sessionStorage.getItem(this.STORAGE_KEY));
    console.log('Has valid click_id:', this.hasValidClickId());
    console.log('Current URL:', typeof window !== 'undefined' ? window.location.pathname : 'N/A');
    console.log('====================================');
  }
}