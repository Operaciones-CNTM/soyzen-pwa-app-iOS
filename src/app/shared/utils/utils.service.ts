import { Injectable } from '@angular/core';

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
} 