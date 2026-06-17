import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs';
import { FormGroup } from '@angular/forms';
import { AuthService } from './auth.service';
import { LocationService } from './location.service';
import { RoleService } from '../../services/role.service';

/**
 * Datos necesarios para procesar una suscripción
 */
export interface SubscriptionRequest {
  firstname: string;
  lastname: string;
  email: string;
  password?: string;
  productIdStripe: string;
  locale?: string;
}

/**
 * Contexto del usuario para determinar cómo procesar la suscripción
 */
export interface SubscriptionContext {
  hasToken: boolean;
  isGuestEmail: boolean;
  selectedPlan: any;
  user?: any;
}

/**
 * Resultado del procesamiento de suscripción
 */
export interface SubscriptionResult {
  success: boolean;
  error?: any;
  shouldRedirect: boolean;
  redirectUrl?: string;
  data?: any;
}

/**
 * Configuración para el procesamiento de suscripción
 */
export interface SubscriptionConfig {
  successRedirectUrl?: string;
  errorRedirectUrl?: string;
  saveToken?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class SubscriptionProcessorService {
  private authService = inject(AuthService);
  private router = inject(Router);
  private locationService = inject(LocationService);
  private readonly roleService = inject(RoleService);

  countryCode = signal<string>('null');

  constructor() {
    this.locationService.countryCode$.subscribe((countryCode: string) => {
      this.countryCode.set(countryCode);
    })
  }

  /**
   * Procesa una suscripción con los datos proporcionados
   * @param context Contexto del usuario
   * @param formData Datos del formulario (opcional, usado en el componente)
   * @param config Configuración adicional
   * @returns Observable con el resultado del procesamiento
   */
  processSubscription(
    context: SubscriptionContext,
    formData?: FormGroup,
    config: SubscriptionConfig = {}
  ): Observable<SubscriptionResult> {
    
    if (!context.selectedPlan) {
      console.error('No hay plan seleccionado');
      return of({
        success: false,
        error: 'No hay plan seleccionado',
        shouldRedirect: !!config.errorRedirectUrl,
        redirectUrl: config.errorRedirectUrl
      });
    }

    const subscriptionData = this.buildSubscriptionData(context, formData);
    
    return this.authService.stripeSubscription(subscriptionData, this.countryCode()).pipe(
      map(response => this.handleSuccessResponse(response, context, config)),
      catchError(error => this.handleErrorResponse(error, config))
    );
  }

  /**
   * Construye los datos de suscripción según el contexto
   */
  private buildSubscriptionData(
    context: SubscriptionContext,
    formData?: FormGroup
  ): SubscriptionRequest {
    const { hasToken, isGuestEmail, selectedPlan, user } = context;
    const email = localStorage.getItem('email');

    let subscriptionData: SubscriptionRequest;

    if (hasToken && user) {
      // Usuario logueado - usar datos del usuario y del formulario si está disponible
      subscriptionData = {
        firstname: formData?.get('firstname')?.value || user.firstname,
        lastname: formData?.get('lastname')?.value || user.lastname,
        email: formData?.get('email')?.value || user.email || '',
        productIdStripe: selectedPlan?.productIdStripe || selectedPlan?.id
      };

      // Agregar password si es email de soyzenguest
      if (email && email.includes('@soyzenguest.com') && formData) {
        subscriptionData.password = formData.get('password')?.value;
      }
    } else {
      // Usuario no logueado - usar datos del formulario
      if (!formData) {
        throw new Error('FormData es requerido para usuarios no logueados');
      }

      subscriptionData = {
        firstname: formData.get('firstname')?.value,
        lastname: formData.get('lastname')?.value,
        email: formData.get('email')?.value,
        password: formData.get('password')?.value,
        productIdStripe: selectedPlan?.productIdStripe || selectedPlan?.id
      };
    }

    subscriptionData.locale = this.resolveStripeLocale();
    return subscriptionData;
  }

  private resolveStripeLocale(): string {
    const rawWeglot = (window as any).Weglot?.getCurrentLang?.();
    const fromWeglot = this.normalizeStripeLocale(rawWeglot);
    if (fromWeglot) return fromWeglot;

    const fromStorage = this.normalizeStripeLocale(localStorage.getItem("weglot_selected_language"));
    if (fromStorage) return fromStorage;

    const fromBrowser = this.normalizeStripeLocale(
      typeof navigator !== "undefined" ? navigator.language : null
    );
    return fromBrowser || "auto";
  }

  private normalizeStripeLocale(value: unknown): string | null {
    if (typeof value !== "string" || !value.trim()) return null;
    const base = value.trim().toLowerCase().replace("_", "-").split("-")[0];
    const supported = new Set(["es", "en", "ro"]);
    return supported.has(base) ? base : null;
  }

  /**
   * Maneja la respuesta exitosa de la suscripción
   */
  private handleSuccessResponse(
    response: any,
    context: SubscriptionContext,
    config: SubscriptionConfig
  ): SubscriptionResult {
    
    // Verificar si la respuesta tiene responseStripe
    if (!response.responseStripe) {
      console.error('No se recibió responseStripe en la respuesta');
      return {
        success: false,
        error: 'No se recibieron datos de pago',
        shouldRedirect: false
      };
    }

    // Guardar datos del usuario en localStorage
    this.saveUserData(response, context, config);

    // Retornar resultado exitoso
    return {
      success: true,
      shouldRedirect: true,
      redirectUrl: config.successRedirectUrl || '/paywall-pay-stripe',
      data: response
    };
  }

  /**
   * Guarda los datos del usuario en localStorage
   */
  private saveUserData(response: any, context: SubscriptionContext, config: SubscriptionConfig): void {
    localStorage.setItem('name', response.firstname);
    localStorage.setItem('email', response.email);
    this.roleService.role = response?.tier?.name;
    localStorage.setItem('userId', response.id.toString());
    
    if (!context.hasToken) {
      localStorage.setItem('token', response.token);
    }
    
    localStorage.setItem('stripeCheckoutData', JSON.stringify(response.responseStripe));
  }

  /**
   * Maneja los errores en el procesamiento de suscripción
   */
  private handleErrorResponse(error: any, config: SubscriptionConfig): Observable<SubscriptionResult> {
    console.error('Error en la suscripción:', error);
    
    return of({
      success: false,
      error: error,
      shouldRedirect: false,
      data: {
        message: error?.error?.message || 'Error al procesar la suscripción. Intenta nuevamente.',
        status: error.status
      }
    });
  }

  /**
   * Valida que los datos de suscripción estén completos
   */
  validateSubscriptionData(data: SubscriptionRequest): boolean {
    return !!(data.firstname && data.lastname && data.email && data.productIdStripe);
  }

  /**
   * Obtiene el plan seleccionado desde localStorage
   */
  getSelectedPlan(): any | null {
    const planData = localStorage.getItem('selectedPlan');
    return planData ? JSON.parse(planData) : null;
  }

  /**
   * Construye el contexto de suscripción desde los datos disponibles
   */
  buildSubscriptionContext(user?: any): SubscriptionContext {
    const tokenValue = localStorage.getItem('token');
    const selectedPlan = this.getSelectedPlan();
    const email = localStorage.getItem('email');
    const hasGuestEmail = user?.email?.includes('@soyzenguest.com') || 
                         email?.includes('@soyzenguest.com') || false;

    return {
      hasToken: !!tokenValue,
      isGuestEmail: hasGuestEmail,
      selectedPlan,
      user
    };
  }

  /**
   * Realiza la redirección después del procesamiento exitoso
   */
  executeRedirection(redirectUrl: string): Promise<boolean> {
    return this.router.navigate([redirectUrl]).then((navigationResult) => {
      if (!navigationResult) {
        console.error(`Falló la redirección a ${redirectUrl}`);
        window.location.href = redirectUrl;
        return false;
      }
      return true;
    }).catch((error) => {
      console.error('Error durante la navegación:', error);
      window.location.href = redirectUrl;
      return false;
    });
  }
}
