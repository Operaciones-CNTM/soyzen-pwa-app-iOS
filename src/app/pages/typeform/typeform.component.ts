import { AfterViewInit, Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-typeform',
  standalone: true,
  imports: [],
  templateUrl: './typeform.component.html',
  styleUrl: './typeform.component.scss',
  schemas:[CUSTOM_ELEMENTS_SCHEMA]
})
export default class TypeformComponent implements AfterViewInit  {
  formId: string = '';
  isIOS: boolean = false;
  footerHeight: number = 60; // Altura predeterminada del footer
  constructor(private router: Router) {
    // Determinar qué formulario mostrar según la ruta
    if (this.router.url.includes('test-lenguaje-amor')) {
      this.formId = '01JKE1CJ2K72GRBSVDKM1VPP44';
    } else if (this.router.url.includes('calendario-lunar')) {
      this.formId = '01JMWRGJHTMTGNAKFAR3WVC04X';
    } else if (this.router.url.includes('manejo-efectivo-del-estres')) {
      this.formId = '01JRT6ZDE8TE1DTEP9HVNEVJ92';
    } else if (this.router.url.includes('cual-es-tu-gema-del-alma')) {
      this.formId = '01JRT76EFCY4T24WJ9NEN0FGQ1';
    }else{
      this.formId = '01JKE1CJ2K72GRBSVDKM1VPP44';
    }

       // Detectar si es iOS
       this.isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
  }

 

  ngAfterViewInit(): void {
    this.loadTypeform();
    this.setupIframeResizer();
    this.ensureFooterVisibility();
  }

  loadTypeform(){
    const script = document.createElement('script');
    script.src = 'https://embed.typeform.com/next/embed.js';
    script.async = true;
    document.body.appendChild(script);
  }
  setupIframeResizer() {
    // Esperar a que el iframe se cargue completamente
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.addedNodes.length) {
          // Buscar el iframe dentro del contenedor
          const iframe = document.querySelector('.typeform-container iframe');
          if (iframe) {
            // Forzar el tamaño del iframe
            this.resizeIframe(iframe);
            observer.disconnect();
          }
        }
      });
    });
    
    // Observar cambios en el DOM dentro del contenedor
    const container = document.querySelector('.typeform-container');
    if (container) {
      observer.observe(container, {
        childList: true,
        subtree: true
      });
    }
  }
  
  ensureFooterVisibility() {
    const footer = document.querySelector('footer') || document.querySelector('.footer');
    if (footer) {
      // Asegurar que el footer sea visible
      (footer as HTMLElement).style.display = 'block';
      (footer as HTMLElement).style.visibility = 'visible';
      (footer as HTMLElement).style.opacity = '1';
      (footer as HTMLElement).style.zIndex = '20';
      (footer as HTMLElement).style.marginTop = '0';
      
      // Eliminar espacio entre el formulario y el footer
      const typeformContainer = document.querySelector('.typeform-container') as HTMLElement;
      if (typeformContainer) {
        typeformContainer.style.marginBottom = '0';
      }
    }
  }
  
  resizeIframe(iframe: Element) {
    // Función para ajustar el iframe
    const setProperHeight = () => {
      const iframeEl = iframe as HTMLElement;
      
      if (this.isIOS) {
        // Para iOS, usamos una altura específica que permite el scroll
        iframeEl.style.height = '100%';
        iframeEl.style.overflow = 'auto';
        (iframeEl.style as any)['-webkit-overflow-scrolling'] = 'touch'; // Mejora el scroll en iOS
        iframeEl.style.marginBottom = '0';
        this.enableIOSScroll(iframeEl);
      } else {
        // Para otros dispositivos
        iframeEl.style.height = '100%';
        iframeEl.style.marginBottom = '0';
      }
      
      // También ajustar elementos padres si es necesario
      const parents = this.getParents(iframe);
      parents.forEach(parent => {
        const parentEl = parent as HTMLElement;
        parentEl.style.height = '100%';
        parentEl.style.marginBottom = '0';
        parentEl.style.paddingBottom = '0';
      });
    };
    
    // Aplicar inmediatamente y cada vez que cambie el tamaño de la ventana
    setProperHeight();
    window.addEventListener('resize', () => {
      setProperHeight();
      this.ensureFooterVisibility();
    });
  }
  
  enableIOSScroll(element: HTMLElement) {
    // Para iOS, configurar el comportamiento de scroll
    const container = document.querySelector('.typeform-container') as HTMLElement;
    if (container) {
      container.style.overflow = 'auto';
      container.style.marginBottom = '0';
      container.style.paddingBottom = '0';
      (container.style as any)['-webkit-overflow-scrolling'] = 'touch';
    }
    
    // Permitir que el scroll funcione adecuadamente en iOS
    document.body.style.position = '';
    document.body.style.overflow = '';
  }
  
  getParents(element: Element): Element[] {
    const parents: Element[] = [];
    let currentElement = element.parentElement;
    
    while (currentElement && !currentElement.classList.contains('typeform-container')) {
      parents.push(currentElement);
      currentElement = currentElement.parentElement;
    }
    
    return parents;
  }
}
