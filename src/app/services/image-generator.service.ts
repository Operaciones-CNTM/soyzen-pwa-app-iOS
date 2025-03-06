import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';

// Interfaz para los datos de la imagen
export interface ImageData {
  quote: string;
  backgroundImage: string;
  author?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ImageGeneratorService {
  // Logo en base64 para evitar problemas de CORS
  private readonly logoBase64 = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNDAgODAiPjxzdHlsZT4uc3Qwe2ZpbGw6I2ZmZn08L3N0eWxlPjxwYXRoIGNsYXNzPSJzdDAiIGQ9Ik01MS40IDI5LjRjLTMuMSAwLTUuNyAyLjQtNS43IDUuNCAwIDMgMi42IDUuNCA1LjcgNS44czUuNy0yLjQgNS43LTUuNGMwLTMtMi42LTUuNC01LjRtNDEuMSAxMC43Yy0zLjEgMC01LjcgMi40LTUuNyA1LjQgMCAzIDIuNiA1LjQgNS43IDUuNHM1LjctMi40IDUuNy01LjRjMC0zLTIuNi01LjQtNS43LTUuNHptMTMwLjggMjkuNGMtOC4zIDAtMTUgNi43LTE1IDE1LjEgMCA4LjMgNi43IDE1LjEgMTUgMTUuMSA4LjMgMCAxNS02LjcgMTUtMTUuMSAwLTguMy02LjctMTUuMS0xNS0xNS4xem0tNjQuNSAwYy04LjMgMC0xNSA2LjctMTUgMTUuMSAwIDQuOCAyLjIgOSA1LjcgMTEuOGwyLjctNC44Yy0yLjQtMS45LTMuOS00LjktMy45LTguMyAwLTUuOCA0LjctMTAuNSAxMC41LTEwLjVzMTAuNSA0LjcgMTAuNSAxMC41YzAgMy4zLTEuNiA2LjMtNC4xIDguMmwyLjcgNC44YzMuNi0yLjggNS45LTcuMSA1LjktMTIgMC04LjMtNi43LTE1LjEtMTUtMTUuMXptNTAuNiAwYy04LjMgMC0xNSA2LjctMTUgMTUuMSAwIDguMyA2LjcgMTUuMSAxNSAxNS4xIDMuNyAwIDcuMS0xLjQgOS43LTMuOGwtMi45LTRjLTEuOCAxLjItMy45IDEuOS02LjIgMS45LTUuOCAwLTEwLjUtNC43LTEwLjUtMTAuNXM0LjctMTAuNSAxMC41LTEwLjVjMi4zIDAgNC40LjggNi4xIDIuMWwyLjktNC4xYy0yLjYtMi4zLTUuOS0zLjMtOS42LTMuM3ptMjguNCAyMC4yYzAgMy0yLjQgNS40LTUuNCA1LjRzLTUuNC0yLjQtNS40LTUuNGMwLTMgMi40LTUuNCA1LjQtNS40LjcgMCAxLjMuMSAxLjkuM2wtMyA0LjdoNi4zYy4yLjEuMi4zLjIuNHptNTggNWMtLjIgMC0uMy0uMi0uMy0uM3YtOS42YzAtLjIuMi0uMy4zLS4zaDcuM2MuNiAwIDEuMS0uNSAxLjEtMS4xcy0uNS0xLjEtMS4xLTEuMWgtNy4zYy0uMiAwLS4zLS4yLS4zLS4zVjMzLjJjMC0uMi4yLS4zLjMtLjNoOC43Yy42IDAgMS4xLS41IDEuMS0xLjFzLS41LTEuMS0xLjEtMS4xaC05LjhjLTEuNCAwLTIuNSAxLjEtMi41IDIuNXYxOS41YzAgMS40IDEuMSAyLjUgMi41IDIuNWg5LjhjLjYgMCAxLjEtLjUgMS4xLTEuMXMtLjUtMS4xLTEuMS0xLjFoLTguN3ptLTEzLjkgMGMtLjYgMC0xLjEtLjUtMS4xLTEuMVYzMi44YzAtLjYuNS0xLjEgMS4xLTEuMXMxLjEuNSAxLjEgMS4xdjIxLjIgMy0uMS0xLjF6bS0xNC43LTEuMWMwIC42LS41IDEuMS0xLjEgMS4xcy0xLjEtLjUtMS4xLTEuMVYzNS40YzAtLjItLjItLjMtLjMtLjNoLTQuNWMtLjYgMC0xLjEtLjUtMS4xLTEuMXMuNS0xLjEgMS4xLTEuMWg0LjVjMS40IDAgMi41IDEuMSAyLjUgMi41djE5LjJ6bS0yNS41LjhjLTMuOCAwLTcuMy0xLjYtOS45LTQuMi0uNC0uNC0uNC0xLjEgMC0xLjZzMS4xLS40IDEuNiAwYzIuMSAyLjEgNSAzLjQgOC4yIDMuNCAxLjcgMCAzLjMtLjQgNC44LTEuMS41LS4zIDEuMi0uMSAxLjQuNC4zLjUtLjEgMS4yLS40IDEuNS0xLjggMS0zLjcgMS42LTUuNyAxLjZ6Ii8+PC9zdmc+';

  // Plantilla HTML para la imagen
  private readonly imageTemplate = `
    <div class="soyzen-image-container">
      <div class="background-container">
        <div class="overlay"></div>
        <div class="content">
          <div class="logo">SOY ZEN</div>
          <div class="quote">"{quote}"</div>
          <div class="author" style="display: {authorDisplay};">{author}</div>
        </div>
      </div>
    </div>
  `;

  // Estilos CSS para la imagen
  private readonly imageStyles = `
    .soyzen-image-container {
      width: 1080px;
      height: 1350px;
      position: relative;
      font-family: 'Helvetica Neue', Arial, sans-serif;
    }
    .background-container {
      width: 100%;
      height: 100%;
      background-image: url('{backgroundImage}');
      background-size: cover;
      background-position: center;
      position: relative;
    }
    .overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: linear-gradient(180deg, rgba(0, 0, 0, 0.2) 0%, rgba(0, 0, 0, 0.8) 70%);
    }
    .content {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      padding: 40px;
      box-sizing: border-box;
    }
    .logo {
      color: white;
      font-size: 64px;
      font-weight: bold;
      margin-bottom: 48px;
      text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
    }
    .quote {
      color: white;
      font-size: 48px;
      font-style: italic;
      text-align: center;
      max-width: 80%;
      margin-bottom: 24px;
      text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
    }
    .author {
      color: white;
      font-size: 32px;
      text-align: center;
      text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
    }
  `;

  // Estilos para las fuentes locales
  private readonly fontStyles = `
    @font-face {
      font-family: 'Helvetica Neue';
      src: url('/assets/font/helvetica/Helvetica.woff') format('woff');
      font-weight: normal;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: 'Helvetica Neue';
      src: url('/assets/font/helvetica/Helvetica.woff') format('woff');
      font-weight: bold;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: 'Helvetica Neue';
      src: url('/assets/font/helvetica/Helvetica.woff') format('woff');
      font-weight: normal;
      font-style: italic;
      font-display: swap;
    }
  `;

  constructor(
    private http: HttpClient,
    private snackBar: MatSnackBar
  ) { }

  /**
   * Genera una imagen a partir de los datos proporcionados
   * @param data Datos para generar la imagen
   * @param platform Plataforma para la que se genera la imagen (instagram, facebook, etc.)
   * @returns Promise con la URL de datos de la imagen generada
   */
  async generateImage(data: ImageData, platform: string = 'instagram'): Promise<string> {
    try {
      // Mostrar indicador de carga
      this.snackBar.open('Preparando imagen...', '', {
        duration: 2000
      });

      console.log('Generando imagen con datos:', data);
      
      // Si tenemos una imagen de fondo externa, usamos el método de respaldo directamente
      // que maneja mejor las imágenes externas
      if (data.backgroundImage && 
          data.backgroundImage.startsWith('http') && 
          !data.backgroundImage.includes(window.location.hostname)) {
        console.log('Detectada imagen externa, usando método de respaldo directo');
        return this.generateFallbackImage(data);
      }

      // Crear el contenedor para la imagen
      const container = this.createImageContainer(data);
      
      // Añadir al DOM para renderizar
      document.body.appendChild(container);
      
      // Precargar la imagen de fondo y el logo
      const preloadPromises = [];
      
      if (data.backgroundImage) {
        preloadPromises.push(this.preloadImage(data.backgroundImage));
      }
      
      // Precargar el logo
      preloadPromises.push(this.preloadImage('assets/images/logoSZWhite.svg'));
      
      // Esperar a que todas las imágenes se carguen
      await Promise.all(preloadPromises);
      
      // Esperar a que las fuentes se carguen
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Importar html-to-image dinámicamente
      const htmlToImage = await import('html-to-image');
      
      // Generar la imagen
      console.log('Generando imagen con html-to-image...');
      const targetElement = container.querySelector('.soyzen-image-container');
      
      // Verificar que el elemento existe
      if (!targetElement) {
        throw new Error('No se pudo encontrar el elemento .soyzen-image-container');
      }
      
      // Verificar que las imágenes se han cargado
      const images = container.querySelectorAll('img');
      for (let i = 0; i < images.length; i++) {
        const img = images[i] as HTMLImageElement;
        console.log(`Imagen ${i+1}:`, img.src, 'Cargada:', img.complete);
        
        // Si la imagen no está cargada, esperar un poco más
        if (!img.complete) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
      
      const dataUrl = await htmlToImage.toJpeg(targetElement as HTMLElement, { 
        quality: 0.95,
        width: 398,  // Cambiado de 1080 a 398
        height: 480, // Cambiado de 1350 a 480
        cacheBust: true,
        skipFonts: false,
        fetchRequestInit: {
          mode: 'no-cors',
          cache: 'no-cache',
          credentials: 'include'
        }
      });
      
      console.log('Imagen generada correctamente');
      
      // Limpiar el DOM
      document.body.removeChild(container);
      
      return dataUrl;
    } catch (error) {
      console.error('Error al generar la imagen:', error);
      
      // Si falla, intentar con el método de respaldo
      return this.generateFallbackImage(data);
    }
  }

  /**
   * Convierte una imagen externa a data URI para evitar problemas de CORS
   * @param url URL de la imagen externa
   * @returns Promise con la data URI de la imagen
   */
  private async convertExternalImageToDataUri(url: string): Promise<string> {
    try {
      // Primero intentar con un proxy CORS
      const imageUrl = await this.getImageUrlThroughProxy(url);
      
      return new Promise((resolve, reject) => {
        // Crear un canvas temporal
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          reject(new Error('No se pudo obtener el contexto del canvas'));
          return;
        }
        
        // Cargar la imagen
        const img = new Image();
        img.crossOrigin = 'anonymous'; // Importante para CORS
        
        img.onload = () => {
          // Establecer el tamaño del canvas
          canvas.width = img.width;
          canvas.height = img.height;
          
          // Dibujar la imagen en el canvas
          ctx.drawImage(img, 0, 0);
          
          // Convertir el canvas a data URI
          try {
            const dataUri = canvas.toDataURL('image/jpeg', 0.95);
            resolve(dataUri);
          } catch (error) {
            console.error('Error al convertir canvas a data URI:', error);
            reject(error);
          }
        };
        
        img.onerror = (error) => {
          console.error('Error al cargar la imagen para convertir a data URI:', error);
          reject(error);
        };
        
        // Añadir un parámetro de tiempo para evitar caché
        const cacheBuster = `?t=${new Date().getTime()}`;
        img.src = imageUrl.includes('?') ? imageUrl : imageUrl + cacheBuster;
        
        // Establecer un tiempo máximo de espera
        setTimeout(() => reject(new Error('Tiempo de espera agotado al cargar la imagen')), 5000);
      });
    } catch (error) {
      console.error('Error al convertir imagen a data URI:', error);
      throw error;
    }
  }
  
  /**
   * Obtiene la URL de una imagen a través de un proxy para evitar problemas de CORS
   * @param url URL original de la imagen
   * @returns URL modificada a través de un proxy
   */
  private async getImageUrlThroughProxy(url: string): Promise<string> {
    // Intentar diferentes proxies en orden de preferencia
    
    // 1. Técnica: Usar un proxy CORS confiable
    const corsProxies = [
      'https://corsproxy.io/?url=',
      'https://api.codetabs.com/v1/proxy?quest=',
      'https://cors-anywhere.herokuapp.com/'
    ];
    
    // Intentar con el proxy interno de la aplicación si existe
    try {
      const response = await this.http.get('/api/proxy-image?url=' + encodeURIComponent(url), {
        responseType: 'blob'
      }).toPromise();
      
      if (response) {
        return URL.createObjectURL(response);
      }
    } catch (error) {
      console.warn('No se pudo usar el proxy interno:', error);
    }
    
    // Intentar con proxies públicos
    for (const proxy of corsProxies) {
      try {
        // Verificar si el proxy funciona
        const response = await fetch(proxy + url, {
          method: 'HEAD',
          mode: 'cors'
        });
        
        if (response.ok) {
          console.log('Usando proxy CORS:', proxy);
          return proxy + url;
        }
      } catch (error) {
        console.warn(`Proxy ${proxy} no disponible:`, error);
      }
    }
    
    // Si ningún proxy funciona, intentar con una técnica de URL de datos
    try {
      // Cargar la imagen directamente con no-cors
      const response = await fetch(url, {
        mode: 'no-cors',
        cache: 'no-cache'
      });
      
      // Esto no funciona para extraer datos debido a CORS, pero vale la pena intentarlo
      if (response) {
        console.log('Usando no-cors para la imagen');
        return url;
      }
    } catch (error) {
      console.warn('No se pudo usar no-cors:', error);
    }
    
    // 3. Como último recurso, devolver la URL original y manejar el error arriba
    console.warn('No se pudo obtener la imagen a través de un proxy, devolviendo URL original');
    return url;
  }

  /**
   * Descarga una imagen generada
   * @param dataUrl URL de datos de la imagen
   * @param fileName Nombre del archivo
   */
  downloadImage(dataUrl: string, fileName: string = 'soyzen-image.jpg'): void {
    try {
      // Crear un enlace de descarga
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = fileName;
      
      // Añadir al DOM, hacer clic y eliminar
      document.body.appendChild(link);
      link.click();
      
      // Limpiar después de la descarga
      setTimeout(() => {
        document.body.removeChild(link);
      }, 100);
      
      // Mostrar mensaje de éxito
      this.snackBar.open('Imagen lista para compartir', 'OK', {
        duration: 3000
      });
    } catch (error) {
      console.error('Error al descargar la imagen:', error);
      this.snackBar.open('No se pudo descargar la imagen', 'OK', {
        duration: 3000
      });
    }
  }

  /**
   * Crea el contenedor HTML para la imagen
   * @param data Datos para generar la imagen
   * @returns Elemento HTML con la imagen
   */
  private createImageContainer(data: ImageData): HTMLElement {
    // Crear el contenedor
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.top = '-9999px';
    container.style.left = '-9999px';
    container.style.width = '398px';  // Cambio de 1080px a 398px
    container.style.height = '480px'; // Cambio de 1350px a 480px
    
    // Verificar la URL de la imagen de fondo
    const backgroundUrl = data.backgroundImage || 'assets/images/backgrounds/default-bg.jpg';
    console.log('URL de imagen de fondo:', backgroundUrl);
    
    // Determinar si la imagen es externa (de otro dominio)
    const isExternalImage = backgroundUrl.startsWith('http') && !backgroundUrl.includes(window.location.hostname);
    console.log('¿Es imagen externa?', isExternalImage);
    
    // Crear el HTML directamente
    container.innerHTML = `
      <style>
        ${this.fontStyles}
        
        .soyzen-image-container {
          width: 398px;  /* Cambio de 1080px a 398px */
          height: 480px; /* Cambio de 1350px a 480px */
          position: relative;
          font-family: 'Helvetica Neue', Arial, sans-serif;
          background-color: #1a2a5a; /* Color de respaldo */
        }
        .background-container {
          width: 100%;
          height: 100%;
          ${isExternalImage 
            ? '' /* No usar background-image para imágenes externas, usaremos un img en su lugar */
            : `background-image: url('${backgroundUrl}');
               background-size: cover;
               background-position: center;`
          }
          position: relative;
        }
        .background-img {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .overlay {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: linear-gradient(180deg, rgba(0, 0, 0, 0.2) 0%, rgba(0, 0, 0, 0.8) 70%);
          z-index: 1;
        }
        .content {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 20px; /* Reducido de 40px a 20px */
          box-sizing: border-box;
          z-index: 2;
        }
        .logo {
          margin-bottom: 20px; /* Reducido de 48px a 20px */
          width: 120px; /* Reducido de 240px a 120px */
          height: auto;
        }
        .quote {
          color: white;
          font-size: 22px; /* Reducido de 48px a 22px */
          font-style: italic;
          text-align: center;
          max-width: 90%; /* Aumentado de 80% a 90% */
          margin-bottom: 10px; /* Reducido de 24px a 10px */
          text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.5); /* Reducido */
        }
        .author {
          color: white;
          font-size: 16px; /* Reducido de 32px a 16px */
          text-align: center;
          text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.5); /* Reducido */
        }
      </style>
      <div class="soyzen-image-container">
        <div class="background-container">
          ${isExternalImage 
            ? `<img src="${backgroundUrl}" alt="Background" class="background-img" crossorigin="anonymous" />`
            : ''
          }
          <div class="overlay"></div>
          <div class="content">
            <img src="assets/images/logoSZWhite.svg" alt="Soy Zen" class="logo">
            <div class="quote">"${data.quote}"</div>
            ${data.author ? `<div class="author">${data.author}</div>` : ''}
          </div>
        </div>
      </div>
    `;
    
    return container;
  }

  /**
   * Precarga una imagen para asegurar que se cargue correctamente
   * @param url URL de la imagen
   * @returns Promise que se resuelve cuando la imagen se ha cargado
   */
  private preloadImage(url: string): Promise<boolean> {
    return new Promise((resolve) => {
      console.log('Precargando imagen:', url);
      
      // Si la URL está vacía o es inválida, resolver inmediatamente
      if (!url || url === 'undefined' || url === 'null') {
        console.warn('URL de imagen inválida:', url);
        resolve(false);
        return;
      }
      
      const img = new Image();
      
      img.onload = () => {
        console.log('Imagen cargada correctamente:', url);
        resolve(true);
      };
      
      img.onerror = (error) => {
        console.error('Error al cargar la imagen:', url, error);
        resolve(false);
      };
      
      // Añadir un parámetro de tiempo para evitar caché
      const cacheBuster = `?t=${new Date().getTime()}`;
      img.src = url.includes('?') ? url : url + cacheBuster;
      
      // Establecer un tiempo máximo de espera
      setTimeout(() => {
        console.warn('Tiempo de espera agotado al cargar la imagen:', url);
        resolve(false);
      }, 3000);
    });
  }

  /**
   * Genera una imagen de respaldo usando Canvas API
   * @param data Datos para generar la imagen
   * @returns Promise con la URL de datos de la imagen generada
   */
  private async generateFallbackImage(data: ImageData): Promise<string> {
    try {
      console.log('Usando método de respaldo para generar la imagen');
      
      // Crear un canvas para dibujar manualmente
      const canvas = document.createElement('canvas');
      canvas.width = 398;  // Cambiado de 1080 a 398
      canvas.height = 480; // Cambiado de 1350 a 480
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        throw new Error('No se pudo obtener el contexto del canvas');
      }
      
      // Intentar cargar la imagen de fondo si existe
      let backgroundLoaded = false;
      if (data.backgroundImage) {
        try {
          console.log('Intentando cargar imagen de fondo en el método de respaldo');
          
          // Si la URL contiene soyzen.com, usamos un proxy especial
          let backgroundUrl = data.backgroundImage;
          if (backgroundUrl.includes('soyzen.com')) {
            console.log('Detectada imagen de soyzen.com, usando proxy específico');
            
            // Para imágenes de soyzen.com, usamos un proxy específico con credenciales
            try {
              // Usar corsproxy.io que es muy confiable para esto
              backgroundUrl = 'https://corsproxy.io/?url=' + backgroundUrl;
              console.log('URL con proxy:', backgroundUrl);
            } catch (error) {
              console.warn('Error al usar proxy para soyzen.com:', error);
            }
          }
          
          // Cargar la imagen con CORS
          const backgroundImg = await this.loadImageWithCORS(backgroundUrl);
          
          // Dibujar la imagen de fondo
          ctx.drawImage(backgroundImg, 0, 0, canvas.width, canvas.height);
          backgroundLoaded = true;
          console.log('Imagen de fondo cargada correctamente en el método de respaldo');
        } catch (error) {
          console.error('Error al cargar la imagen de fondo en el método de respaldo:', error);
          
          // Segundo intento: Usar un blob URL
          if (data.backgroundImage.startsWith('http')) {
            try {
              console.log('Intentando segundo método para cargar la imagen...');
              
              // Obtener la imagen a través de XMLHttpRequest con credenciales
              const blobUrl = await this.getBlobUrlWithCredentials(data.backgroundImage);
              const img = await this.loadImageWithCORS(blobUrl);
              
              // Dibujar la imagen
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              backgroundLoaded = true;
              console.log('Imagen cargada correctamente con método alternativo');
            } catch (secondError) {
              console.error('Error en segundo intento de carga:', secondError);
            }
          }
        }
      }
      
      // Si no se pudo cargar la imagen de fondo, usar un gradiente
      if (!backgroundLoaded) {
        console.log('Usando gradiente como fondo');
        const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
        gradient.addColorStop(0, '#1a2a5a');
        gradient.addColorStop(1, '#0a1a3a');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      
      // Dibujar el gradiente de superposición
      const overlayGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      overlayGradient.addColorStop(0, 'rgba(0, 0, 0, 0.0)');
      overlayGradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.8)');
      ctx.fillStyle = overlayGradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Intentar cargar y dibujar el logo
      try {
        const logoImg = await this.loadLogoImage();
        const logoWidth = 120;  // Cambiado de 240 a 120
        const logoHeight = (logoImg.height / logoImg.width) * logoWidth;
        const logoX = (canvas.width - logoWidth) / 2;
        const logoY = canvas.height * 0.3 - logoHeight / 2;
        
        ctx.drawImage(logoImg, logoX, logoY, logoWidth, logoHeight);
      } catch (error) {
        console.error('Error al cargar el logo, usando texto como respaldo:', error);
        // Si falla, dibujar el logo como texto
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 30px Arial, sans-serif';  // Cambiado de 64px a 30px
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('SOY ZEN', canvas.width / 2, canvas.height * 0.3);
      }
      
      // Dibujar la cita
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'italic 22px Arial, sans-serif';  // Cambiado de 48px a 22px
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Dividir el texto en líneas para que quepa bien
      const maxWidth = canvas.width - 80;  // Cambiado de 200 a 80
      const lines = this.getLines(ctx, `"${data.quote}"`, maxWidth);
      const lineHeight = 26;  // Cambiado de 60 a 26
      const totalTextHeight = lines.length * lineHeight;
      let textY = canvas.height * 0.6;
      
      // Centrar verticalmente el bloque de texto
      textY = textY - (totalTextHeight / 2) + (lineHeight / 2);
      
      // Dibujar cada línea
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], canvas.width / 2, textY + (i * lineHeight));
      }
      
      // Si hay autor, dibujarlo
      if (data.author) {
        ctx.font = 'normal 16px Arial, sans-serif';  // Cambiado de 32px a 16px
        ctx.fillText(data.author, canvas.width / 2, textY + totalTextHeight + 30);  // Cambiado de 60 a 30
      }
      
      // Convertir el canvas a una imagen
      return canvas.toDataURL('image/jpeg', 0.95);
    } catch (error) {
      console.error('Error al generar la imagen de respaldo:', error);
      
      // Como último recurso, crear una imagen totalmente sin fondo
      return this.createEmergencyImage(data);
    }
  }
  
  /**
   * Obtiene una URL blob para una imagen usando XMLHttpRequest con credenciales
   * @param url URL de la imagen
   * @returns Promise con la URL blob
   */
  private getBlobUrlWithCredentials(url: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.responseType = 'blob';
      xhr.withCredentials = true;
      
      xhr.onload = () => {
        if (xhr.status === 200) {
          const blob = xhr.response;
          const blobUrl = URL.createObjectURL(blob);
          resolve(blobUrl);
        } else {
          reject(new Error(`Error al cargar la imagen: ${xhr.status}`));
        }
      };
      
      xhr.onerror = () => {
        reject(new Error('Error de red al cargar la imagen'));
      };
      
      xhr.open('GET', url, true);
      xhr.send();
      
      // Establecer un tiempo máximo de espera
      setTimeout(() => reject(new Error('Tiempo de espera agotado al cargar la imagen')), 5000);
    });
  }
  
  /**
   * Crea una imagen de emergencia sin fondo
   * @param data Datos para generar la imagen
   * @returns Data URI de la imagen
   */
  private createEmergencyImage(data: ImageData): string {
    console.log('Creando imagen de emergencia sin fondo');
    
    const canvas = document.createElement('canvas');
    canvas.width = 398;  // Cambiado de 1080 a 398
    canvas.height = 480; // Cambiado de 1350 a 480
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      throw new Error('No se pudo obtener el contexto del canvas');
    }
    
    // Fondo sólido
    ctx.fillStyle = '#1a2a5a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Texto del logo
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 30px Arial, sans-serif';  // Cambiado de 64px a 30px
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SOY ZEN', canvas.width / 2, canvas.height * 0.3);
    
    // Cita
    ctx.font = 'italic 22px Arial, sans-serif';  // Cambiado de 48px a 22px
    const lines = this.getLines(ctx, `"${data.quote}"`, canvas.width - 80);  // Cambiado de 200 a 80
    const lineHeight = 26;  // Cambiado de 60 a 26
    let y = canvas.height * 0.6;
    
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], canvas.width / 2, y + (i * lineHeight));
    }
    
    return canvas.toDataURL('image/jpeg', 0.95);
  }

  /**
   * Carga una imagen con soporte para CORS
   * @param url URL de la imagen
   * @returns Promise con la imagen cargada
   */
  private loadImageWithCORS(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous'; // Importante para CORS
      
      img.onload = () => resolve(img);
      img.onerror = (error) => reject(error);
      
      // Añadir un parámetro de tiempo para evitar caché
      const cacheBuster = `?t=${new Date().getTime()}`;
      img.src = url.includes('?') ? url : url + cacheBuster;
      
      // Establecer un tiempo máximo de espera
      setTimeout(() => reject(new Error('Tiempo de espera agotado al cargar la imagen')), 5000);
    });
  }

  /**
   * Carga la imagen del logo
   * @returns Promise con la imagen del logo
   */
  private loadLogoImage(): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (error) => reject(error);
      img.src = 'assets/images/logoSZWhite.svg';
      
      // Establecer un tiempo máximo de espera
      setTimeout(() => reject(new Error('Tiempo de espera agotado al cargar el logo')), 3000);
    });
  }

  /**
   * Divide un texto en líneas para que quepa en un ancho máximo
   * @param ctx Contexto del canvas
   * @param text Texto a dividir
   * @param maxWidth Ancho máximo
   * @returns Array de líneas
   */
  private getLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const words = text.split(' ');
    const lines = [];
    let currentLine = words[0];

    for (let i = 1; i < words.length; i++) {
      const word = words[i];
      const width = ctx.measureText(currentLine + ' ' + word).width;
      
      if (width < maxWidth) {
        currentLine += ' ' + word;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    
    lines.push(currentLine);
    return lines;
  }
}
