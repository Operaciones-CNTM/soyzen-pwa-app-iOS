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
      display: none;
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
      padding: 40px;
      box-sizing: border-box;
    }
    .logo {
      color: white;
      font-size: 64px;
      font-weight: bold;
      margin-bottom: 48px;
      text-shadow: 2px 2px 8px rgba(0, 0, 0, 0.9), 0 0 30px rgba(0, 0, 0, 0.7);
    }
    .quote {
      color: white;
      font-size: 48px;
      font-style: italic;
      text-align: center;
      max-width: 80%;
      margin-bottom: 24px;
      text-shadow: 2px 2px 8px rgba(0, 0, 0, 0.9), 0 0 30px rgba(0, 0, 0, 0.7);
    }
    .author {
      color: white;
      font-size: 32px;
      text-align: center;
      text-shadow: 2px 2px 8px rgba(0, 0, 0, 0.9), 0 0 30px rgba(0, 0, 0, 0.7);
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
      console.log('Generando imagen con datos:', data);
      
      // Si tenemos una imagen de fondo externa, usamos el método de respaldo directamente
      if (data.backgroundImage && 
          data.backgroundImage.startsWith('http') && 
          (!data.backgroundImage.includes(window.location.hostname) || 
           // Para el dominio principal (producción), necesitamos verificar si contiene soyzen.com pero no dev-media
           (window.location.hostname === 'soyzen.com' && data.backgroundImage.includes('dev-media.soyzen.com')))) {
        console.log('Detectada imagen externa, usando método de respaldo directo');
        return this.generateFallbackImage(data);
      }

      // Tamaño final deseado
      const targetWidth = 1024;
      const targetHeight = 768;
      
      // Usar el triple de la resolución (suficiente para un buen resultado sin exagerar)
      const genWidth = targetWidth * 3;
      const genHeight = targetHeight * 3;
      
      // Crear el contenedor para la imagen a mayor resolución
      const container = this.createImageContainerHD(data, genWidth, genHeight);
      
      // Añadir al DOM para renderizar
      document.body.appendChild(container);
      
      // Precargar la imagen de fondo y el logo
      const preloadPromises = [];
      
      if (data.backgroundImage) {
        preloadPromises.push(this.preloadImage(data.backgroundImage));
      }
      
      // Precargar el logo PNG
      preloadPromises.push(this.preloadImage('assets/images/logoSZ-positivoZeni.png'));
      
      // Esperar a que todas las imágenes se carguen
      await Promise.all(preloadPromises);
      
      // Esperar a que las fuentes se carguen (tiempo reducido)
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Ajustar manualmente las proporciones de la imagen de fondo si existe
      if (data.backgroundImage) {
        try {
          // Buscar la imagen de fondo en el DOM
          const backgroundImg = container.querySelector('.background-img') as HTMLImageElement;
          if (backgroundImg && backgroundImg.complete) {
            console.log('Ajustando proporciones de la imagen de fondo en el DOM');
            
            // Obtener las dimensiones originales de la imagen
            const imgWidth = backgroundImg.naturalWidth;
            const imgHeight = backgroundImg.naturalHeight;
            const imgRatio = imgWidth / imgHeight;
            
            // Obtener el contenedor de la imagen
            const backgroundContainer = container.querySelector('.background-container') as HTMLElement;
            if (backgroundContainer) {
              const containerWidth = backgroundContainer.offsetWidth;
              const containerHeight = backgroundContainer.offsetHeight;
              const containerRatio = containerWidth / containerHeight;
              
              console.log('Dimensiones de imagen:', imgWidth, 'x', imgHeight, 'ratio:', imgRatio);
              console.log('Dimensiones de contenedor:', containerWidth, 'x', containerHeight, 'ratio:', containerRatio);
              
              // Ajustar el estilo de la imagen para mantener proporciones
              if (imgRatio > containerRatio) {
                // La imagen es más ancha que el contenedor en proporción
                backgroundImg.style.width = 'auto';
                backgroundImg.style.height = '100%';
                backgroundImg.style.maxWidth = 'none';
              } else {
                // La imagen es más alta que el contenedor en proporción
                backgroundImg.style.width = '100%';
                backgroundImg.style.height = 'auto';
                backgroundImg.style.maxHeight = 'none';
              }
              
              // Asegurar que la imagen esté centrada
              backgroundImg.style.position = 'absolute';
              backgroundImg.style.top = '50%';
              backgroundImg.style.left = '50%';
              backgroundImg.style.transform = 'translate(-50%, -50%)';
              
              // Ocultar el overlay para que no se muestre sobre la imagen
              const overlay = container.querySelector('.overlay') as HTMLElement;
              if (overlay) {
                overlay.style.display = 'none';
              }
            }
          }
          
          // También ajustar el background-image si se está usando
          const backgroundContainer = container.querySelector('.background-container') as HTMLElement;
          if (backgroundContainer && !backgroundContainer.querySelector('.background-img')) {
            console.log('Ajustando proporciones del background-image en el DOM');
            backgroundContainer.style.backgroundSize = 'contain';
            backgroundContainer.style.backgroundPosition = 'center';
            backgroundContainer.style.backgroundRepeat = 'no-repeat';
            backgroundContainer.style.backgroundColor = '#1a2a5a';
          }
        } catch (error) {
          console.warn('Error al ajustar proporciones de la imagen:', error);
        }
      }
      
      // Importar html-to-image dinámicamente
      const htmlToImage = await import('html-to-image');
      
      // Aplicar CSS que mejora la calidad del texto en el contenedor
      const style = document.createElement('style');
      style.textContent = `
        .soyzen-image-container * {
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
          text-rendering: optimizeLegibility;
        }
        img.logo-img {
          image-rendering: -webkit-optimize-contrast;
          image-rendering: crisp-edges;
        }
      `;
      container.appendChild(style);
      
      // Generar la imagen
      console.log('Generando imagen con html-to-image...');
      const targetElement = container.querySelector('.soyzen-image-container');
      
      if (!targetElement) {
        throw new Error('No se pudo encontrar el elemento .soyzen-image-container');
      }
      
      // Verificar que las imágenes se han cargado
      const images = container.querySelectorAll('img');
      for (let i = 0; i < images.length; i++) {
        const img = images[i] as HTMLImageElement;
        console.log(`Imagen ${i+1}:`, img.src, 'Cargada:', img.complete);
        
        if (!img.complete) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
      
      // Configuración avanzada para html-to-image
      // Usamos pixelRatio=3 para mantener la máxima calidad
      const pixelRatio = 3;
      
      // Generar como PNG para máxima calidad
      const hdPngUrl = await htmlToImage.toPng(targetElement as HTMLElement, { 
        width: genWidth,
        height: genHeight,
        cacheBust: true,
        canvasWidth: genWidth,
        canvasHeight: genHeight,
        pixelRatio: pixelRatio,
        skipFonts: false,
        quality: 1,
        fetchRequestInit: {
          mode: 'no-cors',
          cache: 'no-cache',
          credentials: 'include'
        }
      });
      
      // Limpiar el DOM
      document.body.removeChild(container);
      
      // Escalar a la resolución final manteniendo la calidad
      const finalDataUrl = await this.scaleImageWithBetterQuality(hdPngUrl, targetWidth, targetHeight);
      
      console.log('Imagen generada y escalada correctamente con ultra alta calidad');
      
      return finalDataUrl;
    } catch (error) {
      console.error('Error al generar la imagen:', error);
      return this.generateFallbackImage(data);
    }
  }
  
  /**
   * Aplica mejoras adicionales a la imagen para aumentar la nitidez y calidad
   * @param dataUrl URL de datos de la imagen
   * @returns URL de datos de la imagen mejorada
   */
  private async enhanceImage(dataUrl: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        // Crear un canvas del mismo tamaño que la imagen
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        
        // Obtener contexto con opciones de alta calidad
        const ctx = canvas.getContext('2d', { 
          alpha: false,
          willReadFrequently: true,
          desynchronized: false
        });
        
        if (!ctx) {
          reject(new Error('No se pudo obtener el contexto del canvas'));
          return;
        }
        
        // Configurar para máxima calidad
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        
        // Dibujar la imagen original
        ctx.drawImage(img, 0, 0);
        
        // Aplicar un filtro de nitidez mejorado
        this.applyEnhancedSharpening(ctx, img.width, img.height);
        
        // Convertir a PNG de alta calidad
        resolve(canvas.toDataURL('image/png', 1.0));
      };
      
      img.onerror = (error) => {
        reject(error);
      };
      
      img.src = dataUrl;
    });
  }
  
  /**
   * Aplica un filtro de nitidez mejorado al contexto del canvas
   * @param ctx Contexto del canvas
   * @param width Ancho
   * @param height Alto
   */
  private applyEnhancedSharpening(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    // Obtener los datos de la imagen
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    
    // Crear una copia de los datos para no afectar la manipulación
    const dataCopy = new Uint8ClampedArray(data);
    
    // Aplicar un kernel de nitidez avanzado
    // Esto mejora significativamente la nitidez de texto y bordes
    const amount = 0.8; // Factor de nitidez aumentado (0-1)
    const threshold = 10; // Umbral para aplicar nitidez solo a bordes significativos
    
    // Aplicar solo a píxeles con diferencias significativas (bordes)
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        
        // Para cada canal RGB
        for (let c = 0; c < 3; c++) {
          const current = dataCopy[idx + c];
          
          // Calcular el valor medio de los píxeles vecinos (kernel 3x3)
          const neighbors = [
            dataCopy[((y-1) * width + (x-1)) * 4 + c], // arriba-izquierda
            dataCopy[((y-1) * width + x) * 4 + c],     // arriba
            dataCopy[((y-1) * width + (x+1)) * 4 + c], // arriba-derecha
            dataCopy[(y * width + (x-1)) * 4 + c],     // izquierda
            dataCopy[(y * width + (x+1)) * 4 + c],     // derecha
            dataCopy[((y+1) * width + (x-1)) * 4 + c], // abajo-izquierda
            dataCopy[((y+1) * width + x) * 4 + c],     // abajo
            dataCopy[((y+1) * width + (x+1)) * 4 + c]  // abajo-derecha
          ];
          
          const avg = neighbors.reduce((sum, val) => sum + val, 0) / neighbors.length;
          
          // Calcular la diferencia y aumentar el contraste en los bordes
          const diff = current - avg;
          
          // Aplicar el efecto de nitidez solo si la diferencia supera el umbral
          if (Math.abs(diff) > threshold) {
            data[idx + c] = Math.min(255, Math.max(0, current + diff * amount));
          }
        }
      }
    }
    
    // Colocar los datos procesados de vuelta en el canvas
    ctx.putImageData(imageData, 0, 0);
  }
  
  /**
   * Escala una imagen a un tamaño específico con una mejor calidad
   * @param dataUrl URL de datos de la imagen original
   * @param targetWidth Ancho objetivo
   * @param targetHeight Alto objetivo
   * @returns URL de datos de la imagen escalada
   */
  private scaleImageWithBetterQuality(dataUrl: string, targetWidth: number, targetHeight: number): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        try {
          // Crear un canvas del tamaño objetivo exacto
          const canvas = document.createElement('canvas');
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          
          // Obtener contexto con opciones optimizadas para calidad
          const ctx = canvas.getContext('2d', { 
            alpha: true,
            willReadFrequently: false, // Cambiado a false para mejor rendimiento
            desynchronized: false,
            colorSpace: 'srgb' as PredefinedColorSpace // Espacio de color sRGB para mejor calidad
          });
          
          if (!ctx) {
            reject(new Error('No se pudo obtener el contexto del canvas'));
            return;
          }
          
          // Configuración para máxima calidad
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          
          // Limpiamos el canvas antes de dibujar
          ctx.clearRect(0, 0, targetWidth, targetHeight);
          
          // Dibujar la imagen escalada con alta calidad
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
          
          // Guardar como PNG de máxima calidad
          const finalDataUrl = canvas.toDataURL('image/png', 1.0);
          resolve(finalDataUrl);
        } catch (error) {
          console.error('Error durante el escalado de imagen:', error);
          reject(error);
        }
      };
      
      img.onerror = (error) => {
        console.error('Error al cargar la imagen para escalar:', error);
        reject(error);
      };
      
      img.src = dataUrl;
    });
  }
  
  /**
   * Crea el contenedor HTML para la imagen en alta definición
   * @param data Datos para generar la imagen
   * @param width Ancho del contenedor
   * @param height Alto del contenedor
   * @returns Elemento HTML con la imagen
   */
  private createImageContainerHD(data: ImageData, width: number, height: number): HTMLElement {
    // Crear el contenedor
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.top = '-9999px';
    container.style.left = '-9999px';
    container.style.width = `${width}px`;
    container.style.height = `${height}px`;
    
    // Verificar la URL de la imagen de fondo
    const backgroundUrl = data.backgroundImage || 'assets/images/backgrounds/default-bg.jpg';
    console.log('URL de imagen de fondo:', backgroundUrl);
    
    // Determinar si la imagen es externa (de otro dominio)
    const isExternalImage = backgroundUrl.startsWith('http') && !backgroundUrl.includes(window.location.hostname);
    console.log('¿Es imagen externa?', isExternalImage);
    
    // Ruta al logo PNG de alta resolución
    const logoPngPath = 'assets/images/logoSZ-positivoZeni.png';
    
    // Usar las dimensiones originales del logo (441 × 96)
    // Esto permite que el logo se muestre a su resolución original
    const logoOriginalWidth = 441;
    const logoOriginalHeight = 96;
    
    // Calcular el tamaño adecuado para el contenedor del logo
    // Mantenemos la proporción pero ajustamos según el tamaño de la imagen
    const logoContainerWidth = Math.round(width * 0.4); // 40% del ancho total
    const logoContainerHeight = Math.round(logoContainerWidth * (logoOriginalHeight/logoOriginalWidth));
    
    console.log('Dimensiones del logo - Original:', logoOriginalWidth, 'x', logoOriginalHeight);
    console.log('Dimensiones del contenedor del logo:', logoContainerWidth, 'x', logoContainerHeight);
    
    // Tamaño de fuente para la cita, basado en la resolución
    const quoteFontSize = Math.max(Math.round(width * 0.03), 28);
    const authorFontSize = Math.max(Math.round(width * 0.02), 18);
    const paddingSize = Math.round(width * 0.05);
    
    // Crear el HTML directamente
    container.innerHTML = `
      <style>
        ${this.fontStyles}
        
        .soyzen-image-container {
          width: ${width}px;
          height: ${height}px;
          position: relative;
          font-family: 'Helvetica Neue', Arial, sans-serif;
          background-color: #1a2a5a; /* Color de respaldo */
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
          text-rendering: optimizeLegibility;
          overflow: hidden; /* Evitar que la imagen se salga del contenedor */
        }
        .background-container {
          width: 100%;
          height: 100%;
          ${isExternalImage 
            ? '' /* No usar background-image para imágenes externas, usaremos un img en su lugar */
            : `background-image: url('${backgroundUrl}');
               background-position: center;
               background-repeat: no-repeat;
               background-color: #1a2a5a; /* Color de fondo para áreas no cubiertas */`
          }
          position: relative;
        }
        .background-img {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          max-width: 100%;
          max-height: 100%;
          width: auto; /* Permitir que la imagen mantenga su proporción */
          height: auto; /* Permitir que la imagen mantenga su proporción */
        }
        .overlay {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: linear-gradient(180deg, rgba(0, 0, 0, 0.2) 0%, rgba(0, 0, 0, 0.8) 70%);
          z-index: 1;
          display: none; /* Ocultar el overlay por defecto */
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
          padding: ${paddingSize}px;
          box-sizing: border-box;
          z-index: 2;
        }
        .logo-container {
          margin-bottom: ${paddingSize}px;
          width: ${logoContainerWidth}px;
          height: ${logoContainerHeight}px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .logo-img {
          width: 100%;
          height: auto;
          object-fit: contain;
          image-rendering: -webkit-optimize-contrast; /* Para Chrome */
          image-rendering: crisp-edges; /* CSS estándar */
          filter: drop-shadow(0px 0px 10px rgba(0, 0, 0, 0.7));
        }
        .quote {
          color: white;
          font-size: ${quoteFontSize}px;
          font-style: italic;
          font-weight: normal;
          line-height: 1.4;
          text-align: center;
          max-width: 90%;
          margin-bottom: ${Math.round(paddingSize/2)}px;
          text-shadow: ${Math.max(Math.round(width/400), 2)}px ${Math.max(Math.round(width/400), 2)}px ${Math.max(Math.round(width/200), 4)}px rgba(0, 0, 0, 0.9), 0 0 30px rgba(0, 0, 0, 0.7);
          letter-spacing: 0.02em;
        }
        .author {
          color: white;
          font-size: ${authorFontSize}px;
          font-weight: normal;
          text-align: center;
          text-shadow: ${Math.max(Math.round(width/400), 2)}px ${Math.max(Math.round(width/400), 2)}px ${Math.max(Math.round(width/200), 4)}px rgba(0, 0, 0, 0.9), 0 0 30px rgba(0, 0, 0, 0.7);
          letter-spacing: 0.01em;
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
            <div class="logo-container">
              <img src="${logoPngPath}" alt="Soy Zen" class="logo-img">
            </div>
            <div class="quote">"${data.quote}"</div>
            ${data.author ? `<div class="author">${data.author}</div>` : ''}
          </div>
        </div>
      </div>
    `;
    
    // Ocultar el overlay para que no se muestre sobre la imagen
    const overlay = container.querySelector('.overlay') as HTMLElement;
    if (overlay) {
      overlay.style.display = 'none';
    }
    
    return container;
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
      // this.snackBar.open('Imagen lista para compartir', 'OK', {
      //   duration: 3000
      // });
    } catch (error) {
      console.error('Error al descargar la imagen:', error);
      // this.snackBar.open('No se pudo descargar la imagen', 'OK', {
      //   duration: 3000
      // });
    }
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
      
      // Tamaño final deseado
      const targetWidth = 398;
      const targetHeight = 480;
      
      // Usar el doble de resolución para generar y luego escalar (supersampling)
      const genWidth = targetWidth * 4;  // Actualizado a 4x
      const genHeight = targetHeight * 4; // Actualizado a 4x
      
      // Crear un canvas de alta resolución
      const hdCanvas = document.createElement('canvas');
      hdCanvas.width = genWidth;
      hdCanvas.height = genHeight;
      const hdCtx = hdCanvas.getContext('2d', { alpha: false, willReadFrequently: true });
      
      if (!hdCtx) {
        throw new Error('No se pudo obtener el contexto del canvas');
      }
      
      // Habilitar suavizado de alta calidad
      hdCtx.imageSmoothingEnabled = true;
      hdCtx.imageSmoothingQuality = 'high';
      
      // Intentar cargar la imagen de fondo si existe
      let backgroundLoaded = false;
      if (data.backgroundImage) {
        try {
          console.log('Intentando cargar imagen de fondo en el método de respaldo');
          
          // Si la URL contiene soyzen.com, usamos un proxy especial
          let backgroundUrl = data.backgroundImage;
          
          // Condición especial para cuando estamos en producción (soyzen.com) y las imágenes vienen de dev-media
          const isMainDomain = window.location.hostname === 'soyzen.com';
          const isDevMediaImage = backgroundUrl.includes('dev-media.soyzen.com');
          
          if (isMainDomain && isDevMediaImage) {
            // Siempre usamos proxy para imágenes de dev-media.soyzen.com cuando estamos en producción
            console.log('Detectada imagen de dev-media mientras estamos en producción, usando proxy obligatoriamente');
            backgroundUrl = 'https://corsproxy.io/?url=' + backgroundUrl;
            console.log('URL con proxy:', backgroundUrl);
          } else if (backgroundUrl.includes('soyzen.com')) {
            console.log('Detectada imagen de soyzen.com, usando proxy específico');
            
            // Para otras imágenes de soyzen.com, usamos un proxy específico con credenciales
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
          
          // Calcular dimensiones para mantener la proporción de la imagen
          const imgRatio = backgroundImg.width / backgroundImg.height;
          const canvasRatio = genWidth / genHeight;
          
          let drawWidth, drawHeight, offsetX = 0, offsetY = 0;
          
          if (imgRatio > canvasRatio) {
            // La imagen es más ancha que el canvas en proporción
            drawHeight = genHeight;
            drawWidth = genHeight * imgRatio;
            offsetX = (genWidth - drawWidth) / 2;
          } else {
            // La imagen es más alta que el canvas en proporción
            drawWidth = genWidth;
            drawHeight = genWidth / imgRatio;
            offsetY = (genHeight - drawHeight) / 2;
          }
          
          // Dibujar un fondo de color sólido primero
          hdCtx.fillStyle = '#1a2a5a';
          hdCtx.fillRect(0, 0, genWidth, genHeight);
          
          // Dibujar la imagen de fondo manteniendo su proporción
          hdCtx.drawImage(backgroundImg, offsetX, offsetY, drawWidth, drawHeight);
          
          // Ya no añadimos el overlay para mejorar la legibilidad del texto
          // hdCtx.fillStyle = 'rgba(0, 0, 0, 0.4)';
          // hdCtx.fillRect(0, 0, genWidth, genHeight);
          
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
              
              // Calcular dimensiones para mantener la proporción de la imagen
              const imgRatio = img.width / img.height;
              const canvasRatio = genWidth / genHeight;
              
              let drawWidth, drawHeight, offsetX = 0, offsetY = 0;
              
              if (imgRatio > canvasRatio) {
                // La imagen es más ancha que el canvas en proporción
                drawHeight = genHeight;
                drawWidth = genHeight * imgRatio;
                offsetX = (genWidth - drawWidth) / 2;
              } else {
                // La imagen es más alta que el canvas en proporción
                drawWidth = genWidth;
                drawHeight = genWidth / imgRatio;
                offsetY = (genHeight - drawHeight) / 2;
              }
              
              // Dibujar un fondo de color sólido primero
              hdCtx.fillStyle = '#1a2a5a';
              hdCtx.fillRect(0, 0, genWidth, genHeight);
              
              // Dibujar la imagen con alta calidad manteniendo su proporción
              hdCtx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
              
              // Ya no añadimos el overlay para mejorar la legibilidad del texto
              // hdCtx.fillStyle = 'rgba(0, 0, 0, 0.4)';
              // hdCtx.fillRect(0, 0, genWidth, genHeight);
              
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
        const gradient = hdCtx.createLinearGradient(0, 0, 0, genHeight);
        gradient.addColorStop(0, '#1a2a5a');
        gradient.addColorStop(1, '#0a1a3a');
        hdCtx.fillStyle = gradient;
        hdCtx.fillRect(0, 0, genWidth, genHeight);
      }
      
      // Calcular el factor de escala basado en la resolución final y la de generación
      const scaleFactor = genWidth / targetWidth;
      
      // Dimensiones exactas para el logo, escaladas
      const logoWidth = 146.497 * scaleFactor;
      const logoHeight = 32 * scaleFactor;
      
      // Tamaño de fuente para la cita, escalado        
      const quoteFontSize = 28 * scaleFactor;
      const lineHeight = Math.round(quoteFontSize * 1.2);
      
      // Intentar cargar y dibujar el logo
      try {
        const logoImg = await this.loadLogoImage();
        // Calcular la posición del logo para que quede centrado
        const logoX = (genWidth - logoWidth) / 2;
        const logoY = genHeight * 0.3 - logoHeight / 2;
        
        hdCtx.drawImage(logoImg, logoX, logoY, logoWidth, logoHeight);
      } catch (error) {
        console.error('Error al cargar el logo, usando texto como respaldo:', error);
        // Si falla, dibujar el logo como texto
        hdCtx.fillStyle = '#FFFFFF';
        hdCtx.font = `bold ${Math.round(genWidth * 0.08)}px 'Helvetica Neue', Arial, sans-serif`;
        hdCtx.textAlign = 'center';
        hdCtx.textBaseline = 'middle';
        hdCtx.fillText('SOY ZEN', genWidth / 2, genHeight * 0.3);
      }
      
      // Dibujar la cita con alta calidad
      hdCtx.fillStyle = '#FFFFFF';
      hdCtx.font = `italic ${quoteFontSize}px 'Helvetica Neue', Arial, sans-serif`;
      hdCtx.textAlign = 'center';
      hdCtx.textBaseline = 'middle';
      
      // Dividir el texto en líneas para que quepa bien
      const maxWidth = genWidth * 0.8;  // 80% del ancho
      const lines = this.getLines(hdCtx, `"${data.quote}"`, maxWidth);
      const totalTextHeight = lines.length * lineHeight;
      let textY = genHeight * 0.6;
      
      // Centrar verticalmente el bloque de texto
      textY = textY - (totalTextHeight / 2) + (lineHeight / 2);
      
      // Dibujar cada línea con suavizado
      for (let i = 0; i < lines.length; i++) {
        hdCtx.fillText(lines[i], genWidth / 2, textY + (i * lineHeight));
      }
      
      // Si hay autor, dibujarlo
      if (data.author) {
        const authorFontSize = Math.round(quoteFontSize * 0.6); // 60% del tamaño de la cita
        hdCtx.font = `normal ${authorFontSize}px 'Helvetica Neue', Arial, sans-serif`;
        hdCtx.fillText(data.author, genWidth / 2, textY + totalTextHeight + Math.round(lineHeight * 0.8));
      }
      
      // Restablecer sombras
      hdCtx.shadowColor = 'transparent';
      hdCtx.shadowBlur = 0;
      hdCtx.shadowOffsetX = 0;
      hdCtx.shadowOffsetY = 0;
      
      // Aplicar el filtro de nitidez
      try {
        this.applyEnhancedSharpening(hdCtx, genWidth, genHeight);
      } catch (e) {
        console.warn('No se pudo aplicar el filtro de nitidez:', e);
      }
      
      // Obtener la imagen de alta resolución
      const hdDataUrl = hdCanvas.toDataURL('image/jpeg', 1.0);
      
      // Escalar a la resolución final
      try {
        const finalDataUrl = await this.scaleImageWithBetterQuality(hdDataUrl, targetWidth, targetHeight);
        return finalDataUrl;
      } catch (error) {
        console.error('Error al escalar la imagen de respaldo:', error);
        // Si falla el escalado, devolver la imagen HD directamente
        return hdDataUrl;
      }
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
  private async createEmergencyImage(data: ImageData): Promise<string> {
    console.log('Creando imagen de emergencia sin fondo');
    
    // Tamaño final deseado
    const targetWidth = 398;
    const targetHeight = 480;
    
    // Usar el doble de resolución para generar y luego escalar (supersampling)
    const genWidth = targetWidth ;  // Actualizado a 4x
    const genHeight = targetHeight ; // Actualizado a 4x
    
    // Crear un canvas de alta resolución
    const hdCanvas = document.createElement('canvas');
    hdCanvas.width = genWidth;
    hdCanvas.height = genHeight;
    const hdCtx = hdCanvas.getContext('2d', { alpha: false, willReadFrequently: true });
    
    if (!hdCtx) {
      throw new Error('No se pudo obtener el contexto del canvas');
    }
    
    // Habilitar suavizado de alta calidad
    hdCtx.imageSmoothingEnabled = true;
    hdCtx.imageSmoothingQuality = 'high';
    
    // Fondo sólido
    const gradient = hdCtx.createLinearGradient(0, 0, 0, genHeight);
    gradient.addColorStop(0, '#1a2a5a');
    gradient.addColorStop(1, '#0a1a3a');
    hdCtx.fillStyle = gradient;
    hdCtx.fillRect(0, 0, genWidth, genHeight);
    
    // Calcular el factor de escala basado en la resolución final y la de generación
    const scaleFactor = genWidth / targetWidth;
    
    // Dimensiones exactas para el logo y fuentes, escaladas
    const logoWidth = 146.497 * scaleFactor; // Ancho del logo escalado
    const logoHeight = 32 * scaleFactor;     // Alto del logo escalado
    const quoteFontSize = 28 * scaleFactor;  // Tamaño de fuente para cita
    const lineHeight = Math.round(quoteFontSize * 1.2);
    
    // Intentar dibujar el logo como texto (caso de emergencia)
    hdCtx.fillStyle = '#FFFFFF';
    hdCtx.font = `bold ${Math.round(genWidth * 0.08)}px 'Helvetica Neue', Arial, sans-serif`;
    hdCtx.textAlign = 'center';
    hdCtx.textBaseline = 'middle';
    
    // Añadir sombra al texto del logo
    hdCtx.shadowColor = 'rgba(0, 0, 0, 0.7)';
    hdCtx.shadowBlur = 10;
    hdCtx.shadowOffsetX = 2;
    hdCtx.shadowOffsetY = 2;
    
    hdCtx.fillText('SOY ZEN', genWidth / 2, genHeight * 0.3);
    
    // Cita
    hdCtx.font = `italic ${quoteFontSize}px 'Helvetica Neue', Arial, sans-serif`;
    
    // Configurar sombra para la cita
    hdCtx.shadowColor = 'rgba(0, 0, 0, 0.9)';
    hdCtx.shadowBlur = 15;
    hdCtx.shadowOffsetX = 2;
    hdCtx.shadowOffsetY = 2;
    
    const maxWidth = genWidth * 0.8;  // 80% del ancho
    const lines = this.getLines(hdCtx, `"${data.quote}"`, maxWidth);
    const totalTextHeight = lines.length * lineHeight;
    let textY = genHeight * 0.6;
    
    // Centrar verticalmente
    textY = textY - (totalTextHeight / 2) + (lineHeight / 2);
    
    // Dibujar cada línea con suavizado
    for (let i = 0; i < lines.length; i++) {
      hdCtx.fillText(lines[i], genWidth / 2, textY + (i * lineHeight));
    }
    
    // Si hay autor, dibujarlo
    if (data.author) {
      const authorFontSize = Math.round(quoteFontSize * 0.6); // 60% del tamaño de la cita
      hdCtx.font = `normal ${authorFontSize}px 'Helvetica Neue', Arial, sans-serif`;
      hdCtx.fillText(data.author, genWidth / 2, textY + totalTextHeight + Math.round(lineHeight * 0.8));
    }
    
    // Restablecer sombras
    hdCtx.shadowColor = 'transparent';
    hdCtx.shadowBlur = 0;
    hdCtx.shadowOffsetX = 0;
    hdCtx.shadowOffsetY = 0;
    
    // Aplicar el filtro de nitidez
    try {
      this.applyEnhancedSharpening(hdCtx, genWidth, genHeight);
    } catch (e) {
      console.warn('No se pudo aplicar el filtro de nitidez:', e);
    }
    
    // Obtener la imagen de alta resolución
    const hdDataUrl = hdCanvas.toDataURL('image/jpeg', 1.0);
    
    // Escalar a la resolución final
    try {
      const finalDataUrl = await this.scaleImageWithBetterQuality(hdDataUrl, targetWidth, targetHeight);
      return finalDataUrl;
    } catch (error) {
      console.error('Error al escalar la imagen de emergencia:', error);
      // Si falla el escalado, devolver la imagen HD directamente
      return hdDataUrl;
    }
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
      
      // Agregar timeouts y reintentos para mejorar la carga en producción
      let attempts = 0;
      const maxAttempts = 3;
      
      const loadImage = () => {
        attempts++;
        console.log(`Intento ${attempts} de cargar imagen: ${url}`);
        
        img.onload = () => {
          console.log(`Imagen cargada exitosamente después de ${attempts} intentos:`, url);
          resolve(img);
        };
        
        img.onerror = (error) => {
          console.error(`Error en intento ${attempts} al cargar la imagen:`, error);
          
          if (attempts < maxAttempts) {
            console.log(`Reintentando carga de imagen (${attempts+1}/${maxAttempts})...`);
            setTimeout(loadImage, 500); // Esperar 500ms entre intentos
          } else {
            console.error('Alcanzado número máximo de intentos de carga');
            reject(error);
          }
        };
        
        // Añadir un parámetro de tiempo para evitar caché
        const cacheBuster = `?t=${new Date().getTime()}&attempt=${attempts}`;
        img.src = url.includes('?') ? `${url}&attempt=${attempts}` : url + cacheBuster;
      };
      
      // Iniciar proceso de carga
      loadImage();
      
      // Establecer un tiempo máximo de espera
      setTimeout(() => reject(new Error('Tiempo de espera agotado al cargar la imagen')), 8000); // Aumentado a 8 segundos
    });
  }

  /**
   * Carga la imagen del logo
   * @returns Promise con la imagen del logo
   */
  private loadLogoImage(): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      
      // Configurar propiedades para mejorar la calidad de renderizado
      img.style.imageRendering = '-webkit-optimize-contrast';
      img.style.imageRendering = 'crisp-edges';
      
      img.onload = () => {
        console.log('Logo cargado correctamente con dimensiones:', img.width, 'x', img.height);
        resolve(img);
      };
      
      img.onerror = (error) => {
        console.error('Error al cargar el logo:', error);
        reject(error);
      };
      
      // Usar el logo PNG directamente
      img.src = 'assets/images/logoSZ-positivoZeni.png';
      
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

  /**
   * Comparte una imagen usando la Web Share API
   * @param dataUrl URL de datos de la imagen
   * @param fileName Nombre del archivo
   * @param shareText Texto opcional para compartir junto con la imagen
   */
  async shareImage(dataUrl: string, fileName: string = 'soyzen-image.jpg', shareText: string = 'Imagen creada con SoyZen'): Promise<void> {
    try {
      console.log('Intentando compartir imagen...');
      
      // Verificar si estamos en el dominio principal (producción)
      const isProductionDomain = window.location.hostname === 'soyzen.com';
      if (isProductionDomain) {
        console.log('Detectado dominio de producción, aplicando manejo especial');
      }
      
      // Verificar si la Web Share API está disponible
      if (typeof navigator.share === 'function' && typeof (navigator as any).canShare === 'function') {
        try {
          // Convertir dataURL a Blob
          const blob = await this.dataURLtoBlob(dataUrl);
          
          // Crear un objeto File a partir del Blob
          const file = new File([blob], fileName, { type: 'image/jpeg' });
          
          // Crear objeto para compartir
          const shareData = {
            files: [file],
            title: 'SoyZen',
            text: shareText
          };
          
          // Verificar si podemos compartir este contenido
          if ((navigator as any).canShare(shareData)) {
            console.log('Compartiendo imagen usando Web Share API');
            
            // Mostrar mensaje
            // this.snackBar.open('Preparando para compartir...', '', {
            //   duration: 1000
            // });
            
            // Compartir usando la API
            await (navigator as any).share(shareData);
            
            // Mostrar mensaje de éxito
            // this.snackBar.open('¡Imagen compartida con éxito!', 'OK', {
            //   duration: 2000
            // });
            
            return;
          } else {
            console.log('Web Share API no soporta compartir archivos en este dispositivo');
            // this.snackBar.open('Tu dispositivo no permite compartir archivos', 'OK', {
            //   duration: 3000
            // });
          }
        } catch (webShareError) {
          // En producción, intentar un método alternativo solo para el share API
          if (isProductionDomain) {
            console.log('Intentando método alternativo para compartir en producción');
            try {
              // Intento solo con texto y URL (sin archivo)
              await navigator.share({
                title: 'SoyZen',
                text: shareText,
                url: window.location.href
              });
              
              // this.snackBar.open('Imagen compartida con éxito', 'OK', {
              //   duration: 3000
              // });
              
              return;
            } catch (alternativeShareError) {
              console.error('Error en método alternativo de compartir:', alternativeShareError);
              // this.snackBar.open('No se pudo compartir la imagen', 'OK', {
              //   duration: 3000
              // });
            }
          } else {
            // this.snackBar.open('No se pudo compartir la imagen', 'OK', {
            //   duration: 3000
            // });
          }
        }
      } else {
        console.log('Web Share API no disponible en este dispositivo');
        // this.snackBar.open('Tu dispositivo no soporta compartir imágenes', 'OK', {
        //   duration: 3000
        // });
      }
    } catch (error) {
      console.error('Error al compartir la imagen:', error);
      // this.snackBar.open('No se pudo compartir la imagen', 'OK', {
      //   duration: 3000
      // });
    }
  }
  
  /**
   * Convierte una URL de datos a un objeto Blob
   * @param dataUrl URL de datos
   * @returns Objeto Blob
   */
  private dataURLtoBlob(dataUrl: string): Promise<Blob> {
    return new Promise((resolve, reject) => {
      try {
        // Separar el tipo MIME y los datos
        const arr = dataUrl.split(',');
        const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        
        // Convertir a array binario
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        
        // Crear y devolver el Blob
        resolve(new Blob([u8arr], { type: mime }));
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Aplica el filtro de nitidez antes de escalar
   */
  private async applyPreScaleSharpening(hdCanvas: HTMLCanvasElement, hdCtx: CanvasRenderingContext2D, hdDataUrl: string): Promise<string> {
    try {
      const tempImg = new Image();
      await new Promise<void>((resolve) => {
        tempImg.onload = () => {
          hdCanvas.width = tempImg.width;
          hdCanvas.height = tempImg.height;
          hdCtx.drawImage(tempImg, 0, 0);
          this.applyEnhancedSharpening(hdCtx, tempImg.width, tempImg.height);
          resolve();
        };
        tempImg.src = hdDataUrl;
      });
      
      // Obtener la imagen con nitidez aplicada
      return hdCanvas.toDataURL('image/jpeg', 1);
    } catch (e) {
      console.warn('No se pudo aplicar el filtro de nitidez pre-escala:', e);
      return hdDataUrl;
    }
  }
}
