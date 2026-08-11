import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { PostMediaType } from '@interfaces/post';
import { SearchItem } from '@shared/components/search/search.component';

@Injectable({
  providedIn: 'root'
})
export class NavigationService {
  private readonly router = inject(Router);
  private readonly GOBACK_KEY = 'goback';

  /**
   * Guarda la ubicación actual para el retorno posterior usando localStorage mejorado
   */
  saveCurrentLocationForReturn(): void {
    const currentUrl = this.router.url;
    let goBackLocation: string;
    
    // Si estamos en home principal, regresar a home
    if (currentUrl === '/home' || currentUrl === '/home/') {
      goBackLocation = '/home';
    }
    // Si estamos en explorar, regresar a explorar
    else if (currentUrl.includes('/explorar')) {
      goBackLocation = '/explorar';
    }
    // Si estamos en una sección específica, regresar a esa sección
    else if (currentUrl.includes('/home/section/')) {
      goBackLocation = currentUrl;
    }
    // Fallback a home
    else {
      goBackLocation = '/home';
    }
    
    localStorage.setItem(this.GOBACK_KEY, goBackLocation);
  }

  /**
   * Navega de regreso a la ubicación anterior guardada con lógica mejorada
   */
  goBack(): void {
    const savedLocation = localStorage.getItem(this.GOBACK_KEY);
    localStorage.removeItem(this.GOBACK_KEY);
    if (savedLocation === '/home' || savedLocation === 'home') {
      this.router.navigateByUrl('/home');
    } else if (savedLocation) {
      this.router.navigateByUrl(savedLocation);
    } else {
      this.router.navigateByUrl('/home');
    }
  }

  /**
   * Navega al contenido según el tipo de post
   * Usa la misma lógica que el header.openDialog original
   */
  navigateToContent(item: SearchItem): void {
    // Guardar la ubicación actual antes de navegar
    this.saveCurrentLocationForReturn();
    
    const postType = item.posttype;
    
    if (postType === PostMediaType.ads) {
      this.router.navigateByUrl('home');
      return;
    }

    // Para todos los tipos de contenido (video, audio, blog)
    this.navigateBySlug(item.slug);
  }

  /**
   * Navega usando el slug del contenido
   */
  navigateBySlug(slug: string): void {
    const slugParts = slug.split('/');
    if (slugParts.length >= 3) {
      this.router.navigate(['/home', slugParts[0], slugParts[1], slugParts[2]]);
    } else {
      this.router.navigateByUrl('home');
    }
  }

  /**
   * Navega a una ruta específica
   */
  navigateTo(route: string | string[]): void {
    if (typeof route === 'string') {
      this.router.navigateByUrl(route);
    } else {
      this.router.navigate(route);
    }
  }

  /**
   * Navega a home
   */
  navigateToHome(): void {
    this.router.navigateByUrl('/home');
  }

  /**
   * Navega a perfil
   */
  navigateToProfile(): void {
    this.router.navigateByUrl('/profile');
  }

  /**
   * Navega a sección específica
   */
  navigateToSection(category: string, subcategory?: string, slug?: string): void {
    const route = ['/home', category];
    
    if (subcategory) {
      route.push(subcategory);
    }
    
    if (slug) {
      route.push(slug);
    }
    
    this.router.navigate(route);
  }

  /**
   * Obtiene la URL actual
   */
  getCurrentUrl(): string {
    return this.router.url;
  }

  /**
   * Verifica si estamos en una ruta específica
   */
  isCurrentRoute(route: string): boolean {
    return this.router.url.includes(route);
  }

  /**
   * Verifica si debemos mostrar el buscador en la ruta actual
   */
  shouldShowSearchInCurrentRoute(hideOnRoutes: string[] = []): boolean {
    const currentRoute = this.getCurrentUrl();
    return !hideOnRoutes.some(route => currentRoute.includes(route));
  }
}
