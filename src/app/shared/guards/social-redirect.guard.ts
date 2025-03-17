import { Injectable } from '@angular/core';
import { Router, UrlTree, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SocialRedirectGuard {
  constructor(private router: Router) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    
    // Verificar si hay parámetros de redes sociales
    const hasSocialParams = 
      this.hasParam(state.url, 'fbclid') || 
      this.hasParam(state.url, 'utm_source') ||
      this.hasParam(state.url, 'utm_medium') ||
      this.hasParam(state.url, 'utm_campaign');
    
    if (hasSocialParams) {
      // Obtener la ruta base sin parámetros
      const baseUrl = this.getBaseUrl(state.url);
      console.log('Redirigiendo desde URL con parámetros sociales:', state.url);
      console.log('A URL limpia:', baseUrl);
      
      // Crear una URL Tree para navegar
      return this.router.parseUrl(baseUrl);
    }
    
    return true;
  }

  /**
   * Verifica si la URL contiene un parámetro específico
   */
  private hasParam(url: string, param: string): boolean {
    return url.includes(`?${param}=`) || url.includes(`&${param}=`);
  }

  /**
   * Obtiene la URL base sin parámetros
   */
  private getBaseUrl(url: string): string {
    // Eliminar todos los parámetros de la URL
    return url.split('?')[0];
  }
} 