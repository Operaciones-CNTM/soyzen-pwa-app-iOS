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
      // this.snackBar.open('Preparando imagen...', '', {
      //   duration: 2000
      // });

      console.log('Generando imagen con datos:', data);
      
      // Si tenemos una imagen de fondo externa, usamos el método de respaldo directamente
      // que maneja mejor las imágenes externas
      if (data.backgroundImage && 
          data.backgroundImage.startsWith('http') && 
          !data.backgroundImage.includes(window.location.hostname)) {
        console.log('Detectada imagen externa, usando método de respaldo directo');
        return this.generateFallbackImage(data);
      }

      // Tamaño final deseado
      const targetWidth = 398;
      const targetHeight = 480;
      
      // Usar 4 veces la resolución para generar y luego escalar (supersampling de alta calidad)
      const genWidth = targetWidth * 4;  // 1592
      const genHeight = targetHeight * 4; // 1920
      
      // Crear el contenedor para la imagen a mayor resolución
      const container = this.createImageContainerHD(data, genWidth, genHeight);
      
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
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Importar html-to-image dinámicamente
      const htmlToImage = await import('html-to-image');
      
      // Generar la imagen
      console.log('Generando imagen con html-to-image en alta resolución...');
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
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
      
      // Primero generar como PNG para máxima calidad (sin compresión)
      const hdPngUrl = await htmlToImage.toPng(targetElement as HTMLElement, { 
        width: genWidth,
        height: genHeight,
        cacheBust: true,
        canvasWidth: genWidth,
        canvasHeight: genHeight,
        skipFonts: false,
        pixelRatio: 2, // Parámetro de pixelRatio que funciona bien
        quality: 1,
        fetchRequestInit: {
          mode: 'no-cors',
          cache: 'no-cache',
          credentials: 'include'
        }
      });
      
      // Aplicar mejoras a la imagen
      const enhancedPngUrl = await this.enhanceImage(hdPngUrl);
      
      // Escalar a la resolución final con alta calidad
      const finalDataUrl = await this.scaleImageToBestQuality(enhancedPngUrl, targetWidth, targetHeight);
      
      console.log('Imagen generada y escalada correctamente');
      
      // Limpiar el DOM
      document.body.removeChild(container);
      
      return finalDataUrl;
    } catch (error) {
      console.error('Error al generar la imagen:', error);
      
      // Si falla, intentar con el método de respaldo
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
        
        // Obtener contexto
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          reject(new Error('No se pudo obtener el contexto del canvas'));
          return;
        }
        
        // Configurar para buena calidad
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        
        // Dibujar la imagen original
        ctx.drawImage(img, 0, 0);
        
        // Aplicar un filtro de nitidez básico pero efectivo
        try {
          this.applyBasicSharpening(ctx, img.width, img.height);
        } catch (e) {
          console.warn('No se pudo aplicar nitidez:', e);
        }
        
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
   * Aplica un filtro de nitidez básico pero efectivo
   * @param ctx Contexto del canvas
   * @param width Ancho
   * @param height Alto
   */
  private applyBasicSharpening(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    // Obtener los datos de la imagen
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    
    // Crear una copia de los datos para no afectar la manipulación
    const dataCopy = new Uint8ClampedArray(data);
    
    // Aplicar un kernel de nitidez simple
    const amount = 0.5; // Factor de nitidez moderado
    const threshold = 5; // Umbral para detectar bordes
    
    // Aplicar a toda la imagen
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        
        // Para cada canal RGB (omitir alpha)
        for (let c = 0; c < 3; c++) {
          const current = dataCopy[idx + c];
          
          // Usar solo los 4 vecinos directos para un efecto más seguro
          const neighbors = [
            dataCopy[((y-1) * width + x) * 4 + c],     // arriba
            dataCopy[(y * width + (x-1)) * 4 + c],     // izquierda
            dataCopy[(y * width + (x+1)) * 4 + c],     // derecha
            dataCopy[((y+1) * width + x) * 4 + c]      // abajo
          ];
          
          const avg = neighbors.reduce((sum, val) => sum + val, 0) / 4;
          
          // Calcular la diferencia para detectar bordes
          const diff = current - avg;
          
          // Aplicar nitidez solo si hay suficiente diferencia (borde)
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
   * Escala una imagen a un tamaño específico con la mayor calidad posible
   * @param dataUrl URL de datos de la imagen original
   * @param targetWidth Ancho objetivo
   * @param targetHeight Alto objetivo
   * @returns URL de datos de la imagen escalada
   */
  private scaleImageToBestQuality(dataUrl: string, targetWidth: number, targetHeight: number): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        // Crear un canvas para la imagen escalada
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        
        // Obtener contexto
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          reject(new Error('No se pudo obtener el contexto del canvas'));
          return;
        }
        
        // Aplicar configuración para obtener buena calidad
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        
        // Limpiamos el canvas antes de dibujar
        ctx.clearRect(0, 0, targetWidth, targetHeight);
        
        // Dibujar la imagen escalada
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        
        // Convertir a JPEG de alta calidad
        resolve(canvas.toDataURL('image/jpeg', 1.0));
      };
      
      img.onerror = (error) => {
        reject(error);
      };
      
      img.src = dataUrl;
    });
  }

  /**
   * Crea el contenedor HTML para la imagen HD
   * @param data Datos de la imagen (cita, autor, fondo)
   * @param width Ancho del contenedor
   * @param height Alto del contenedor
   * @returns Elemento HTML del contenedor
   */
  private createImageContainerHD(data: ImageData, width: number, height: number): HTMLDivElement {
    // Calcular proporcionalmente los tamaños basados en la resolución
    const container = document.createElement('div');
    container.style.position = 'absolute';
    container.style.top = '-9999px';
    container.style.left = '-9999px';
    
    // Calcular tamaños proporcionales
    const paddingSize = Math.round(width * 0.1); // 10% del ancho
    const logoWidth = Math.round(width * 0.3); // 30% del ancho
    const logoHeight = Math.round(logoWidth * 0.25); // Mantener proporción del logo
    const quoteFontSize = Math.round(width * 0.07); // 7% del ancho
    const authorFontSize = Math.round(width * 0.045); // 4.5% del ancho
    
    // Determinar si la imagen de fondo es externa
    const isExternalImage = data.backgroundImage && 
                           data.backgroundImage.startsWith('http') &&
                           !data.backgroundImage.includes(window.location.hostname);
    
    // URL de la imagen de fondo
    const backgroundUrl = data.backgroundImage || '';
    
    // Contenido HTML del contenedor
    container.innerHTML = `
      <style>
        .soyzen-image-container {
          width: ${width}px;
          height: ${height}px;
          position: relative;
          overflow: hidden;
          font-family: 'Helvetica', Arial, sans-serif;
        }
        .background-container {
          width: 100%;
          height: 100%;
          position: relative;
          background-color: #1a2a5a;
          ${!isExternalImage && backgroundUrl ? `background-image: url("${backgroundUrl}");` : ''}
          ${!isExternalImage && backgroundUrl ? `background-size: cover;` : ''}
          ${!isExternalImage && backgroundUrl ? `background-position: center;` : ''}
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
          padding: ${paddingSize}px;
          box-sizing: border-box;
          z-index: 2;
        }
        .logo {
          margin-bottom: ${paddingSize}px;
          width: ${logoWidth}px;
          height: ${logoHeight}px;
          image-rendering: -webkit-optimize-contrast;
        }
        .quote {
          color: white;
          font-size: ${quoteFontSize}px;
          font-style: italic;
          font-weight: normal;
          text-align: center;
          max-width: 90%;
          margin-bottom: ${Math.round(paddingSize/2)}px;
          text-shadow: ${Math.max(Math.round(width/400), 1)}px ${Math.max(Math.round(width/400), 1)}px ${Math.max(Math.round(width/200), 2)}px rgba(0, 0, 0, 0.5);
          -webkit-font-smoothing: antialiased;
          letter-spacing: 0.01em;
        }
        .author {
          color: white;
          font-size: ${authorFontSize}px;
          font-weight: bold;
          text-align: center;
          text-shadow: ${Math.max(Math.round(width/400), 1)}px ${Math.max(Math.round(width/400), 1)}px ${Math.max(Math.round(width/200), 2)}px rgba(0, 0, 0, 0.5);
          -webkit-font-smoothing: antialiased;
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
   * Genera una imagen de respaldo usando Canvas API
   * @param data Datos para generar la imagen
   * @returns Promise con la URL de datos de la imagen generada
   */
  private async generateFallbackImage(data: ImageData): Promise<string> {
    try {
      console.log('Generando imagen con método de respaldo');
      
      // Tamaño final deseado
      const targetWidth = 398;
      const targetHeight = 480;
      
      // Usar una resolución más alta para generar y luego escalar
      const width = targetWidth * 2;
      const height = targetHeight * 2;
      
      // Crear un canvas para la imagen
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('No se pudo obtener el contexto del canvas');
      }
      
      // Configurar para buena calidad
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      
      // Cargar la imagen de fondo (si existe)
      let backgroundImage: HTMLImageElement | null = null;
      if (data.backgroundImage) {
        try {
          backgroundImage = await this.loadImageWithCORS(data.backgroundImage);
        } catch (error) {
          console.error('Error al cargar la imagen de fondo:', error);
        }
      }
      
      // Dibujar el fondo
      if (backgroundImage) {
        // Dibujar la imagen de fondo centrada y recortada para ajustarse
        const scale = Math.max(width / backgroundImage.width, height / backgroundImage.height);
        const scaledWidth = backgroundImage.width * scale;
        const scaledHeight = backgroundImage.height * scale;
        const offsetX = (width - scaledWidth) / 2;
        const offsetY = (height - scaledHeight) / 2;
        
        ctx.drawImage(backgroundImage, offsetX, offsetY, scaledWidth, scaledHeight);
      } else {
        // Si no hay imagen de fondo, usar un color de fondo
        ctx.fillStyle = '#1a2a5a';
        ctx.fillRect(0, 0, width, height);
      }
      
      // Dibujar un gradiente oscuro en la parte inferior
      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, 'rgba(0, 0, 0, 0.2)');
      gradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.8)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
      
      // Cargar el logo
      const logoImage = await this.loadLogoImage();
      const logoWidth = width * 0.3;
      const logoHeight = logoWidth * 0.25;
      const logoX = (width - logoWidth) / 2;
      const logoY = height * 0.2;
      
      // Dibujar el logo
      ctx.drawImage(logoImage, logoX, logoY, logoWidth, logoHeight);
      
      // Dibujar la cita
      ctx.font = `italic ${Math.round(width * 0.07)}px Helvetica, Arial, sans-serif`;
      ctx.fillStyle = 'white';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Calcular las líneas para el texto
      const maxWidth = width * 0.8;
      const lines = this.getLines(ctx, `"${data.quote}"`, maxWidth);
      
      const lineHeight = Math.round(width * 0.09);
      let textY = height * 0.65;
      
      // Dibujar cada línea de texto
      lines.forEach(line => {
        ctx.fillText(line, width / 2, textY);
        textY += lineHeight;
      });
      
      // Dibujar el autor si existe
      if (data.author) {
        textY += lineHeight * 0.5;
        ctx.font = `${Math.round(width * 0.05)}px Helvetica, Arial, sans-serif`;
        ctx.fillText(data.author, width / 2, textY);
      }
      
      // Aplicar nitidez básica
      this.applyBasicSharpening(ctx, width, height);
      
      // Escalar a la resolución final con alta calidad
      const hdPngUrl = canvas.toDataURL('image/png', 1.0);
      const finalDataUrl = await this.scaleImageToBestQuality(hdPngUrl, targetWidth, targetHeight);
      
      return finalDataUrl;
    } catch (error) {
      console.error('Error en método de respaldo, generando imagen de emergencia:', error);
      return this.createEmergencyImage(data);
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
   * Crea una imagen de emergencia simple cuando todo lo demás falla
   * @param data Datos para generar la imagen
   * @returns URL de datos de la imagen generada
   */
  private async createEmergencyImage(data: ImageData): Promise<string> {
    try {
      console.warn('Creando imagen de emergencia simple');
      
      // Usar dimensiones más pequeñas para mayor probabilidad de éxito
      const width = 398;
      const height = 480;
      
      // Crear un canvas para la imagen
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('No se pudo obtener el contexto del canvas');
      }
      
      // Fondo sólido
      ctx.fillStyle = '#1a2a5a';
      ctx.fillRect(0, 0, width, height);
      
      // Gradiente simple
      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, 'rgba(0, 0, 0, 0.1)');
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0.7)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
      
      // Texto "SoyZen" como logo
      ctx.font = 'bold 32px Arial, sans-serif';
      ctx.fillStyle = 'white';
      ctx.textAlign = 'center';
      ctx.fillText('SoyZen', width / 2, height * 0.2);
      
      // Dibujar la cita
      ctx.font = 'italic 22px Arial, sans-serif';
      
      // Calcular líneas
      const maxWidth = width * 0.8;
      const lines = this.getLines(ctx, `"${data.quote}"`, maxWidth);
      
      const lineHeight = 28;
      let textY = height * 0.5;
      
      // Dibujar cada línea
      lines.forEach(line => {
        ctx.fillText(line, width / 2, textY);
        textY += lineHeight;
      });
      
      // Autor si existe
      if (data.author) {
        textY += lineHeight * 0.5;
        ctx.font = '18px Arial, sans-serif';
        ctx.fillText(data.author, width / 2, textY);
      }
      
      // Convertir a JPEG
      return canvas.toDataURL('image/jpeg', 0.95);
    } catch (error) {
      console.error('Error crítico al crear imagen de emergencia:', error);
      
      // Devolver una imagen de error estática muy simple
      const errorCanvas = document.createElement('canvas');
      errorCanvas.width = 398;
      errorCanvas.height = 480;
      
      const errorCtx = errorCanvas.getContext('2d');
      if (errorCtx) {
        errorCtx.fillStyle = '#333';
        errorCtx.fillRect(0, 0, 398, 480);
        errorCtx.font = '24px Arial, sans-serif';
        errorCtx.fillStyle = 'white';
        errorCtx.textAlign = 'center';
        errorCtx.fillText('Error al generar imagen', 398/2, 480/2);
      }
      
      return errorCanvas.toDataURL('image/jpeg', 0.95);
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
      img.crossOrigin = 'anonymous';
      
      img.onload = () => {
        resolve(img);
      };
      
      img.onerror = (error) => {
        reject(error);
      };
      
      // Añadir un parámetro de tiempo para evitar caché
      const cacheBuster = `?t=${new Date().getTime()}`;
      img.src = url.includes('?') ? url : url + cacheBuster;
    });
  }

  /**
   * Carga el logo de SoyZen
   * @returns Promise con la imagen del logo
   */
  private loadLogoImage(): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      
      img.onload = () => {
        resolve(img);
      };
      
      img.onerror = (error) => {
        reject(error);
      };
      
      img.src = this.logoBase64;
    });
  }

  /**
   * Divide un texto en líneas que se ajustan a un ancho máximo
   * @param ctx Contexto del canvas
   * @param text Texto a dividir
   * @param maxWidth Ancho máximo en píxeles
   * @returns Array de líneas de texto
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
   * Comparte una imagen usando la Web Share API o descarga como fallback
   * @param dataUrl URL de datos de la imagen
   * @param fileName Nombre del archivo (para la descarga de respaldo)
   * @param shareText Texto opcional para compartir junto con la imagen
   */
  async shareImage(dataUrl: string, fileName: string = 'soyzen-image.jpg', shareText: string = 'Imagen creada con SoyZen'): Promise<void> {
    try {
      // Verificar si la Web Share API está disponible
      if (typeof navigator.share === 'function' && typeof (navigator as any).canShare === 'function') {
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
          this.snackBar.open('Preparando para compartir...', '', {
            duration: 1000
          });
          
          // Compartir usando la API
          await (navigator as any).share(shareData);
          
          // Mostrar mensaje de éxito
          this.snackBar.open('¡Imagen compartida con éxito!', 'OK', {
            duration: 2000
          });
          
          return;
        } else {
          console.log('Web Share API no soporta compartir archivos en este dispositivo');
        }
      }
      
      // Si Web Share API no está disponible o no puede compartir archivos,
      // usar el método de descarga como respaldo
      console.log('Usando descarga como método de respaldo para compartir');
      this.downloadImage(dataUrl, fileName);
    } catch (error) {
      console.error('Error al compartir la imagen:', error);
      
      // En caso de error, intentar descargar
      this.snackBar.open('No se pudo compartir la imagen, descargando...', '', {
        duration: 2000
      });
      
      this.downloadImage(dataUrl, fileName);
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
}
