import { Injectable } from '@angular/core';

type PostType = 'audio' | 'video' | 'blog';

interface PostWidthConfig {
  mobileRatio?: number;
  mobile?: number;
  desktop: number;
}

const POST_WIDTH_CONFIG: Record<PostType | 'default', PostWidthConfig> = {
  audio: { mobileRatio: 0.44, desktop: 202 },
  video: { mobileRatio: 0.68, desktop: 310 },
  blog: { mobileRatio: 0.68, desktop: 372 },
  default: { mobile: 190, desktop: 202 }
} as const;

const LAYOUT_CONFIG = {
  CONTAINER_PADDING: 24,
  DESKTOP_CONTAINER_SCALE: 0.9
} as const;

@Injectable({
  providedIn: 'root'
})
export class UtilsService {

  constructor() { }

  /**
   * Detecta el tipo de dispositivo basándose en el user agent y el ancho de pantalla
   * @returns [isMobile, isTablet, isDesktop]
   */
  detectDevice(): [boolean, boolean, boolean] {
    const userAgent = navigator.userAgent;
    const screenWidth = window.innerWidth;

    // Detección por user agent
    const isMobileAgent = /Android|iPhone|iPod|BlackBerry|Windows Phone/i.test(userAgent);
    const isTabletAgent = /iPad|Tablet|PlayBook|Silk/i.test(userAgent);
    
    // Detección por ancho de pantalla (breakpoints comunes)
    const isMobileScreen = screenWidth < 768;
    const isTabletScreen = screenWidth >= 768 && screenWidth < 1024;
    const isDesktopScreen = screenWidth >= 1024;

    // Lógica combinada
    let isMobile = isMobileAgent || (isMobileScreen && !isTabletAgent);
    let isTablet = isTabletAgent || (isTabletScreen && !isMobileAgent);
    let isDesktop = !isMobile && !isTablet && isDesktopScreen;

    // Asegurar que al menos uno sea true
    if (!isMobile && !isTablet && !isDesktop) {
      isDesktop = true;
    }

    return [isMobile, isTablet, isDesktop];
  }

  /**
   * Calcula el ancho del contenedor para propósitos de layout
   */
  calculateContainerWidth(windowWidth: number, isMobile: boolean): number {
    const scale = isMobile ? 1 : LAYOUT_CONFIG.DESKTOP_CONTAINER_SCALE;
    return (windowWidth * scale) - LAYOUT_CONFIG.CONTAINER_PADDING;
  }

  /**
   * Obtiene el ancho de un post basado en su tipo y dispositivo
   */
  getPostWidth(postType: string, windowWidth: number, isMobile: boolean): number {
    if (windowWidth <= 0) {
      console.warn('Invalid window width, using fallback');
      return 200;
    }

    const type = postType as PostType;
    const config = POST_WIDTH_CONFIG[type] ?? POST_WIDTH_CONFIG.default;

    if (isMobile) {
      return config.mobileRatio 
        ? config.mobileRatio * windowWidth 
        : config.mobile ?? config.desktop;
    }
    
    return config.desktop;
  }
}
