import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { PostMediaType } from '@interfaces/post';
import { ModalService, MediaItem } from './modal.service';
import { SearchItem } from '@shared/components/search/search.component';

@Injectable({
  providedIn: 'root'
})
export class NavigationService {
  private router = inject(Router);
  private modalService = inject(ModalService);

  constructor() { }

  /**
   * Navega al contenido según el tipo de post
   */
  navigateToContent(item: SearchItem): void {
    const postType = item.posttype;
    
    if (postType === PostMediaType.ads) {
      this.router.navigateByUrl('home');
      return;
    }

    if (postType === PostMediaType.audio) {
      this.openAudioContent(item);
    } else if (postType === PostMediaType.video) {
      this.openVideoContent(item);
    } else {
      // Para blog posts y otros tipos, navegar usando el slug
      this.navigateBySlug(item.slug);
    }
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
   * Abre contenido de audio
   */
  private openAudioContent(item: SearchItem): void {
    const mediaItem: MediaItem = {
      id: item.id,
      title: item.title,
      category: item.category,
      thumbnail: item.thumbnail,
      audioUrl: item.audioUrl,
      videoUrl: item.videoUrl,
      posttype: item.posttype
    };

    this.modalService.openAudioModal(mediaItem);
  }

  /**
   * Abre contenido de video
   */
  private openVideoContent(item: SearchItem): void {
    const mediaItem: MediaItem = {
      id: item.id,
      title: item.title,
      category: item.category,
      thumbnail: item.thumbnail,
      audioUrl: item.audioUrl,
      videoUrl: item.videoUrl,
      posttype: item.posttype
    };

    this.modalService.openVideoModal(mediaItem);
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
