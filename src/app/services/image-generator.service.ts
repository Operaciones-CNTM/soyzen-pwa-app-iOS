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
      
      // Usar DIEZ veces la resolución para generar y luego escalar (supersampling extremo)
      const genWidth = targetWidth * 10;  // 3980
      const genHeight = targetHeight * 10; // 4800
      
      // Crear el contenedor para la imagen a mayor resolución
      const container = this.createImageContainerHD(data, genWidth, genHeight);
      
      // Añadir al DOM para renderizar
      document.body.appendChild(container);
      
      // Precargar la imagen de fondo y el logo
      const preloadPromises = [];
      
      if (data.backgroundImage) {
        preloadPromises.push(this.preloadImage(data.backgroundImage));
      }
      
      // Precargar el logo con calidad 2x
      const logoPromise = this.preloadImage('assets/images/logoSZWhite.svg');
      preloadPromises.push(logoPromise);
      
      // Añadir estilo para asegurar que las fuentes se cargan correctamente
      const fontStyle = document.createElement('style');
      fontStyle.textContent = `
        @font-face {
          font-family: 'Roboto';
          font-style: normal;
          font-weight: 400;
          font-display: swap;
          src: url('/assets/fonts/roboto-v30-latin-regular.woff2') format('woff2');
        }
        @font-face {
          font-family: 'Roboto';
          font-style: italic;
          font-weight: 400;
          font-display: swap;
          src: url('/assets/fonts/roboto-v30-latin-italic.woff2') format('woff2');
        }
      `;
      document.head.appendChild(fontStyle);
      
      // Esperar a que todas las imágenes se carguen
      await Promise.all(preloadPromises);
      
      // Esperar a que las fuentes se carguen (tiempo aumentado)
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Importar html-to-image dinámicamente
      const htmlToImage = await import('html-to-image');
      
      // Generar la imagen
      console.log('Generando imagen con html-to-image a resolución ultra alta...');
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
          await new Promise(resolve => setTimeout(resolve, 2000));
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
        pixelRatio: 4, // Aumentar el pixelRatio para mejor calidad
        quality: 1,
        fetchRequestInit: {
          mode: 'no-cors',
          cache: 'no-cache',
          credentials: 'include'
        }
      });
      
      // Crear canvas auxiliar para verificar la calidad
      const verifyCanvas = document.createElement('canvas');
      const verifyCtx = verifyCanvas.getContext('2d', { alpha: false });
      
      if (verifyCtx) {
        const verifyImg = new Image();
        verifyImg.onload = () => {
          verifyCanvas.width = verifyImg.width;
          verifyCanvas.height = verifyImg.height;
          verifyCtx.drawImage(verifyImg, 0, 0);
          console.log('Verificación de calidad: Imagen generada con dimensiones', verifyImg.width, 'x', verifyImg.height);
        };
        verifyImg.src = hdPngUrl;
      }
      
      // Aplicar mejoras adicionales a la imagen PNG
      const enhancedPngUrl = await this.enhanceImage(hdPngUrl);
      
      // Aplicar pre-escalado para mejorar la nitidez
      const hdCanvas = document.createElement('canvas');
      const hdCtx = hdCanvas.getContext('2d', { alpha: false, willReadFrequently: true });
      
      if (!hdCtx) {
        throw new Error('No se pudo obtener el contexto del canvas HD');
      }
      
      // Aplicar sharpening avanzado antes de escalar
      const presharpenedUrl = await this.applyPreScaleSharpening(hdCanvas, hdCtx, enhancedPngUrl);
      
      // Escalar a la resolución final con alta calidad
      const finalDataUrl = await this.scaleImageToBestQuality(presharpenedUrl, targetWidth, targetHeight);
      
      console.log('Imagen generada y escalada correctamente con ultra alta calidad');
      
      // Limpiar el DOM
      document.body.removeChild(container);
      document.head.removeChild(fontStyle);
      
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
        
        // Obtener contexto con opciones de ultra alta calidad
        const ctx = canvas.getContext('2d', { 
          alpha: false,
          willReadFrequently: true,
          desynchronized: false,
          colorSpace: 'srgb' // Mejor espacio de color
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
    const amount = 0.9; // Factor de nitidez aumentado (0-1)
    const threshold = 5; // Umbral para aplicar nitidez solo a bordes significativos (reducido para captar más detalles)
    
    // Aplicar solo a píxeles con diferencias significativas (bordes)
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        
        // Para cada canal RGB
        for (let c = 0; c < 3; c++) {
          const current = dataCopy[idx + c];
          
          // Calcular el valor medio de los píxeles vecinos usando kernel 5x5 para mejor detección
          const neighbors = [
            // Centro 3x3
            dataCopy[((y-1) * width + (x-1)) * 4 + c], // arriba-izquierda
            dataCopy[((y-1) * width + x) * 4 + c],     // arriba
            dataCopy[((y-1) * width + (x+1)) * 4 + c], // arriba-derecha
            dataCopy[(y * width + (x-1)) * 4 + c],     // izquierda
            dataCopy[(y * width + (x+1)) * 4 + c],     // derecha
            dataCopy[((y+1) * width + (x-1)) * 4 + c], // abajo-izquierda
            dataCopy[((y+1) * width + x) * 4 + c],     // abajo
            dataCopy[((y+1) * width + (x+1)) * 4 + c], // abajo-derecha
            
            // Borde externo (para mejor detección de contornos)
            dataCopy[((y-2) * width + x) * 4 + c],     // 2 arriba
            dataCopy[(y * width + (x-2)) * 4 + c],     // 2 izquierda
            dataCopy[(y * width + (x+2)) * 4 + c],     // 2 derecha
            dataCopy[((y+2) * width + x) * 4 + c]      // 2 abajo
          ];
          
          const avg = neighbors.reduce((sum, val) => sum + val, 0) / neighbors.length;
          
          // Calcular la diferencia y aumentar el contraste en los bordes
          const diff = current - avg;
          
          // Aplicar el efecto de nitidez mejorado
          if (Math.abs(diff) > threshold) {
            // Aplicar un factor no lineal para mejor nitidez
            const factor = amount * (1 + Math.abs(diff) / 255);
            data[idx + c] = Math.min(255, Math.max(0, current + diff * factor));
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
        
        // Obtener contexto con opciones de ultra alta calidad
        const ctx = canvas.getContext('2d', { 
          alpha: false,
          willReadFrequently: true,
          desynchronized: false, // Desactivamos para mejor calidad
          colorSpace: 'srgb' // Mejor espacio de color
        });
        
        if (!ctx) {
          reject(new Error('No se pudo obtener el contexto del canvas'));
          return;
        }
        
        // Aplicar configuración para obtener la máxima calidad posible
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        
        // Limpiamos el canvas antes de dibujar
        ctx.clearRect(0, 0, targetWidth, targetHeight);
        
        // Aplicar escalado usando algoritmo escalonado (step-down) para mejor calidad
        // Esto reduce la imagen gradualmente en lugar de un solo paso
        const steps = 3; // Número de pasos para reducir
        let stepImg = img;
        let stepWidth = img.width;
        let stepHeight = img.height;
        let stepCanvas = document.createElement('canvas');
        let stepCtx = stepCanvas.getContext('2d', { alpha: false });
        
        if (!stepCtx) {
          // Si no podemos hacer escalado gradual, hacemos directo
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        } else {
          for (let i = 0; i < steps; i++) {
            // Calcular tamaño para este paso
            const newWidth = i === steps - 1 ? targetWidth : stepWidth * 0.7;
            const newHeight = i === steps - 1 ? targetHeight : stepHeight * 0.7;
            
            // Configurar canvas para este paso
            stepCanvas.width = newWidth;
            stepCanvas.height = newHeight;
            stepCtx.imageSmoothingEnabled = true;
            stepCtx.imageSmoothingQuality = 'high';
            
            // Dibujar imagen al nuevo tamaño
            stepCtx.drawImage(stepImg, 0, 0, newWidth, newHeight);
            
            // Crear nueva imagen para el siguiente paso
            if (i < steps - 1) {
              const newImg = new Image();
              const dataURL = stepCanvas.toDataURL('image/png', 1.0);
              
              // Esperar a que la imagen se cargue de forma sincrónica
              const imgLoaded = new Promise<void>((resolveImg) => {
                newImg.onload = () => resolveImg();
                newImg.src = dataURL;
              });
              
              // Esperar sincrónicamente
              void (async () => { await imgLoaded; })();
              
              // Actualizar para el siguiente paso
              stepImg = newImg;
              stepWidth = newWidth;
              stepHeight = newHeight;
            }
          }
          
          // Dibujar el resultado final en el canvas de destino
          ctx.drawImage(stepCanvas, 0, 0, targetWidth, targetHeight);
        }
        
        // Aplicar un ligero filtro de nitidez final
        try {
          this.applyFinalSharpening(ctx, targetWidth, targetHeight);
        } catch (e) {
          console.warn('No se pudo aplicar el filtro de nitidez final:', e);
        }
        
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
   * Aplica un filtro de nitidez final al contexto del canvas
   * @param ctx Contexto del canvas
   * @param width Ancho
   * @param height Alto
   */
  private applyFinalSharpening(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    // Obtener los datos de la imagen
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    
    // Crear una copia de los datos para no afectar la manipulación
    const dataCopy = new Uint8ClampedArray(data);
    
    // Aplicar un kernel de nitidez para la imagen final
    const amount = 0.5; // Factor de nitidez aumentado para imagen final
    const threshold = 3; // Umbral reducido para detectar bordes más sutiles
    
    // Aplicar a toda la imagen
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        
        // Para cada canal RGB
        for (let c = 0; c < 3; c++) {
          const current = dataCopy[idx + c];
          
          // Kernel Laplaciano para detección de bordes
          const top = dataCopy[((y-1) * width + x) * 4 + c];
          const left = dataCopy[(y * width + (x-1)) * 4 + c];
          const right = dataCopy[(y * width + (x+1)) * 4 + c];
          const bottom = dataCopy[((y+1) * width + x) * 4 + c];
          
          // Aplicar kernel Laplaciano (detecta bordes)
          const laplacian = (top + left + right + bottom) / 4 - current;
          
          // Aplicar solo si detectamos un borde significativo
          if (Math.abs(laplacian) > threshold) {
            // Efecto de nitidez (unsharp mask)
            data[idx + c] = Math.min(255, Math.max(0, current - laplacian * amount));
          }
        }
      }
    }
    
    // Colocar los datos procesados de vuelta en el canvas
    ctx.putImageData(imageData, 0, 0);
  }

  /**
   * Aplica el filtro de nitidez antes de escalar
   */
  private async applyPreScaleSharpening(hdCanvas: HTMLCanvasElement, hdCtx: CanvasRenderingContext2D, hdDataUrl: string): Promise<string> {
    return new Promise((resolve, reject) => {
      try {
        const img = new Image();
        img.onload = () => {
          // Configurar canvas para el tamaño correcto
          hdCanvas.width = img.width;
          hdCanvas.height = img.height;
          
          // Dibujar la imagen original
          hdCtx.drawImage(img, 0, 0);
          
          // Aplicar nitidez optimizada para texto
          try {
            // Aplicar sharpening específico para textos
            this.applyTextOptimizedSharpening(hdCtx, img.width, img.height);
          } catch (e) {
            console.warn('No se pudo aplicar el filtro de nitidez para texto:', e);
          }
          
          // Devolver como PNG de alta calidad
          resolve(hdCanvas.toDataURL('image/png', 1.0));
        };
        
        img.onerror = (error) => {
          reject(error);
        };
        
        img.src = hdDataUrl;
      } catch (error) {
        console.warn('Error al aplicar nitidez pre-escalado:', error);
        resolve(hdDataUrl); // Devolver la URL original si falla
      }
    });
  }
  
  /**
   * Aplica un filtro de nitidez optimizado para texto
   * Este método mejora significativamente la claridad de las letras
   */
  private applyTextOptimizedSharpening(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    // Obtener los datos de la imagen
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    
    // Crear una copia de los datos
    const dataCopy = new Uint8ClampedArray(data);
    
    // Kernel específico para texto
    const unsharpAmount = 1.5;  // Factor de nitidez alto para texto
    const threshold = 2;  // Umbral bajo para captar detalles finos del texto
    const radius = 1;  // Radio del kernel
    
    // Aplicar solo a áreas con texto (generalmente alta luminosidad y contraste)
    for (let y = radius; y < height - radius; y++) {
      for (let x = radius; x < width - radius; x++) {
        const idx = (y * width + x) * 4;
        
        // Para cada canal RGB
        for (let c = 0; c < 3; c++) {
          const center = dataCopy[idx + c];
          
          // Calcular la media de los píxeles cercanos
          let sum = 0;
          let count = 0;
          
          // Kernel 3x3
          for (let ky = -radius; ky <= radius; ky++) {
            for (let kx = -radius; kx <= radius; kx++) {
              if (kx === 0 && ky === 0) continue; // Saltar el pixel central
              
              const offset = ((y + ky) * width + (x + kx)) * 4 + c;
              sum += dataCopy[offset];
              count++;
            }
          }
          
          const avg = sum / count;
          
          // Calcular la diferencia (borde)
          const diff = center - avg;
          
          // Aplicar unsharp mask solo si hay un borde significativo
          if (Math.abs(diff) > threshold) {
            // Usar función sigmoide para preservar mejor los bordes
            const intensity = 2.0 / (1.0 + Math.exp(-Math.abs(diff) / 8.0)) - 1.0;
            const sharpening = diff * unsharpAmount * intensity;
            
            // Aplicar el efecto y limitar al rango [0,255]
            data[idx + c] = Math.min(255, Math.max(0, center + sharpening));
          }
        }
      }
    }
    
    // Actualizar la imagen
    ctx.putImageData(imageData, 0, 0);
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
    const logoWidth = Math.round(width * 0.4); // 40% del ancho
    const logoHeight = Math.round(logoWidth * 0.4); // Mantener proporción del logo
    const quoteFontSize = Math.round(width * 0.06); // 6% del ancho
    const authorFontSize = Math.round(width * 0.045); // 4.5% del ancho
    
    // Determinar si la imagen de fondo es externa
    const isExternalImage = data.backgroundImage && 
                           data.backgroundImage.startsWith('http') &&
                           !data.backgroundImage.includes(window.location.hostname);
    
    // URL de la imagen de fondo (usando directamente o añadiendo crossorigin)
    const backgroundUrl = data.backgroundImage || '';
    
    // Aplicar estilo web fonts para mejor renderizado de texto
    container.innerHTML = `
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Roboto:ital,wght@0,400;0,700;1,400&display=swap');
        
        .soyzen-image-container {
          width: ${width}px;
          height: ${height}px;
          position: relative;
          overflow: hidden;
          font-family: 'Roboto', Arial, sans-serif;
          font-weight: normal;
          font-display: block;
        }
        .background-container {
          width: 100%;
          height: 100%;
          position: relative;
          background-color: #222;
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
          image-rendering: high-quality;
          transform: translateZ(0);
          backface-visibility: hidden;
        }
        .quote {
          color: white;
          font-size: ${quoteFontSize}px;
          font-style: italic;
          font-weight: 400;
          line-height: 1.5;
          text-align: center;
          max-width: 90%;
          margin-bottom: ${Math.round(paddingSize/2)}px;
          text-shadow: ${Math.max(Math.round(width/600), 1)}px ${Math.max(Math.round(width/600), 1)}px ${Math.max(Math.round(width/300), 2)}px rgba(0, 0, 0, 0.5);
          transform: translateZ(0);
          backface-visibility: hidden;
          -webkit-font-smoothing: subpixel-antialiased;
          letter-spacing: -0.01em;
        }
        .author {
          color: white;
          font-size: ${authorFontSize}px;
          font-weight: 700;
          text-align: center;
          text-shadow: ${Math.max(Math.round(width/600), 1)}px ${Math.max(Math.round(width/600), 1)}px ${Math.max(Math.round(width/300), 2)}px rgba(0, 0, 0, 0.5);
          transform: translateZ(0);
          backface-visibility: hidden;
          -webkit-font-smoothing: subpixel-antialiased;
          letter-spacing: -0.01em;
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
            <img src="assets/images/logoSZWhite.svg" alt="Soy Zen" class="logo" crossorigin="anonymous">
            <div class="quote">"${data.quote}"</div>
            ${data.author ? `<div class="author">${data.author}</div>` : ''}
          </div>
        </div>
      </div>
    `;
    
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
          
          // Dibujar la imagen de fondo con alta calidad
          hdCtx.drawImage(backgroundImg, 0, 0, genWidth, genHeight);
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
              
              // Dibujar la imagen con alta calidad
              hdCtx.drawImage(img, 0, 0, genWidth, genHeight);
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
      
      // Dibujar el gradiente de superposición
      const overlayGradient = hdCtx.createLinearGradient(0, 0, 0, genHeight);
      overlayGradient.addColorStop(0, 'rgba(0, 0, 0, 0.0)');
      overlayGradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.8)');
      hdCtx.fillStyle = overlayGradient;
      hdCtx.fillRect(0, 0, genWidth, genHeight);
      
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
      
      // Obtener la imagen de alta resolución
      const hdDataUrl = hdCanvas.toDataURL('image/jpeg', 1.0);
      
      // Aplicar el filtro de nitidez antes de escalar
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
      } catch (e) {
        console.warn('No se pudo aplicar el filtro de nitidez:', e);
      }
      
      // Obtener la imagen con nitidez aplicada
      const sharpHdDataUrl = hdCanvas.toDataURL('image/jpeg', 1.0);
      
      // Escalar a la resolución final
      const finalDataUrl = await this.scaleImageToBestQuality(sharpHdDataUrl, targetWidth, targetHeight);
      
      return finalDataUrl;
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
    hdCtx.fillText('SOY ZEN', genWidth / 2, genHeight * 0.3);
    
    // Cita
    hdCtx.font = `italic ${quoteFontSize}px 'Helvetica Neue', Arial, sans-serif`;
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
      const finalDataUrl = await this.scaleImageToBestQuality(hdDataUrl, targetWidth, targetHeight);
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
