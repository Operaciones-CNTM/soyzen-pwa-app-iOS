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

      // Tamaño final deseado (volvemos al tamaño original)
      const targetWidth = 398;
      const targetHeight = 480;
      
      // Usar ocho veces la resolución para generar y luego escalar (supersampling de ultra alta calidad)
      // Aumentamos el factor de supersampling para mejorar la calidad del texto y logo
      const genWidth = targetWidth * 8;  // 3184 (antes era 6x)
      const genHeight = targetHeight * 8; // 3840 (antes era 6x)
      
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
      
      // Esperar a que las fuentes se carguen (tiempo aumentado)
      await new Promise(resolve => setTimeout(resolve, 2000));
      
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
        pixelRatio: 4, // Aumentado a 4 para mejor calidad
        quality: 1,
        fetchRequestInit: {
          mode: 'no-cors',
          cache: 'no-cache',
          credentials: 'include'
        }
      });
      
      // Aplicar mejoras adicionales a la imagen PNG
      const enhancedPngUrl = await this.enhanceImage(hdPngUrl);
      
      // Escalar a la resolución final con alta calidad
      const finalDataUrl = await this.scaleImageToBestQuality(enhancedPngUrl, targetWidth, targetHeight);
      
      console.log('Imagen generada y escalada correctamente con ultra alta calidad');
      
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
    const amount = 0.9; // Factor de nitidez aumentado (0-1)
    const threshold = 8; // Umbral para aplicar nitidez solo a bordes significativos (reducido para capturar más detalles)
    
    // Kernel de convolución para detección de bordes (Laplaciano)
    // Este kernel detecta bordes en todas direcciones
    const kernel = [
      -1, -1, -1,
      -1,  9, -1,
      -1, -1, -1
    ];
    
    // Aplicar el kernel a la imagen
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        
        // Para cada canal RGB
        for (let c = 0; c < 3; c++) {
          // Aplicar el kernel de convolución
          let sum = 0;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              const kernelIdx = (ky + 1) * 3 + (kx + 1);
              const pixelIdx = ((y + ky) * width + (x + kx)) * 4 + c;
              sum += dataCopy[pixelIdx] * kernel[kernelIdx];
            }
          }
          
          // Limitar el valor resultante
          sum = Math.min(255, Math.max(0, sum));
          
          // Calcular la diferencia con el valor original
          const diff = sum - dataCopy[idx + c];
          
          // Aplicar el efecto de nitidez solo si la diferencia supera el umbral
          if (Math.abs(diff) > threshold) {
            // Mezclar el valor original con el valor procesado según el factor de nitidez
            data[idx + c] = Math.min(255, Math.max(0, dataCopy[idx + c] + diff * amount));
          }
        }
      }
    }
    
    // Aplicar un segundo paso de mejora de contraste local
    this.enhanceLocalContrast(data, width, height);
    
    // Colocar los datos procesados de vuelta en el canvas
    ctx.putImageData(imageData, 0, 0);
  }
  
  /**
   * Mejora el contraste local de la imagen para resaltar detalles
   * @param data Datos de la imagen
   * @param width Ancho
   * @param height Alto
   */
  private enhanceLocalContrast(data: Uint8ClampedArray, width: number, height: number): void {
    // Tamaño de la ventana para el contraste local
    const windowSize = 5;
    const halfWindow = Math.floor(windowSize / 2);
    
    // Factor de mejora de contraste
    const contrastFactor = 0.2;
    
    // Crear una copia de los datos para no afectar la manipulación
    const dataCopy = new Uint8ClampedArray(data);
    
    // Recorrer la imagen (excluyendo los bordes)
    for (let y = halfWindow; y < height - halfWindow; y++) {
      for (let x = halfWindow; x < width - halfWindow; x++) {
        const idx = (y * width + x) * 4;
        
        // Para cada canal RGB
        for (let c = 0; c < 3; c++) {
          // Calcular el valor medio y la desviación estándar en la ventana
          let sum = 0;
          let sumSq = 0;
          let count = 0;
          
          for (let wy = -halfWindow; wy <= halfWindow; wy++) {
            for (let wx = -halfWindow; wx <= halfWindow; wx++) {
              const pixelIdx = ((y + wy) * width + (x + wx)) * 4 + c;
              const val = dataCopy[pixelIdx];
              sum += val;
              sumSq += val * val;
              count++;
            }
          }
          
          const mean = sum / count;
          const variance = (sumSq / count) - (mean * mean);
          const stdDev = Math.sqrt(variance);
          
          // Aplicar mejora de contraste local
          const pixelValue = dataCopy[idx + c];
          const diff = pixelValue - mean;
          
          // Ajustar el valor según la diferencia con la media y la desviación estándar
          data[idx + c] = Math.min(255, Math.max(0, 
            pixelValue + diff * contrastFactor * (stdDev > 0 ? 1 : 0)
          ));
        }
      }
    }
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
        
        // Obtener contexto con opciones de alta calidad
        const ctx = canvas.getContext('2d', { 
          alpha: false,
          willReadFrequently: true,
          desynchronized: false // Desactivamos para mejor calidad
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
        
        // Técnica de escalado de alta calidad en múltiples pasos
        // Esto produce mejores resultados que escalar directamente
        const steps = 3; // Número de pasos para el escalado
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d', {
          alpha: false,
          willReadFrequently: true
        });
        
        if (!tempCtx) {
          // Si no podemos usar el canvas temporal, usar el método directo
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        } else {
          // Escalado en múltiples pasos para mejor calidad
          let currentWidth = img.width;
          let currentHeight = img.height;
          
          // Configurar el canvas temporal con el tamaño de la imagen original
          tempCanvas.width = currentWidth;
          tempCanvas.height = currentHeight;
          
          // Dibujar la imagen original en el canvas temporal
          tempCtx.drawImage(img, 0, 0, currentWidth, currentHeight);
          
          // Calcular el factor de escala para cada paso
          const widthStep = (targetWidth - currentWidth) / steps;
          const heightStep = (targetHeight - currentHeight) / steps;
          
          // Escalar gradualmente en varios pasos
          for (let i = 0; i < steps; i++) {
            // Calcular el nuevo tamaño para este paso
            const newWidth = Math.round(currentWidth + widthStep);
            const newHeight = Math.round(currentHeight + heightStep);
            
            // Crear un canvas intermedio para este paso
            const stepCanvas = document.createElement('canvas');
            stepCanvas.width = newWidth;
            stepCanvas.height = newHeight;
            const stepCtx = stepCanvas.getContext('2d', {
              alpha: false,
              willReadFrequently: true
            });
            
            if (stepCtx) {
              // Configurar para máxima calidad
              stepCtx.imageSmoothingEnabled = true;
              stepCtx.imageSmoothingQuality = 'high';
              
              // Dibujar la imagen del paso anterior en este canvas
              stepCtx.drawImage(tempCanvas, 0, 0, newWidth, newHeight);
              
              // Actualizar el canvas temporal con este paso
              tempCanvas.width = newWidth;
              tempCanvas.height = newHeight;
              tempCtx.clearRect(0, 0, newWidth, newHeight);
              tempCtx.drawImage(stepCanvas, 0, 0);
              
              // Actualizar las dimensiones actuales
              currentWidth = newWidth;
              currentHeight = newHeight;
            }
          }
          
          // Dibujar la imagen final en el canvas de destino
          ctx.drawImage(tempCanvas, 0, 0, targetWidth, targetHeight);
        }
        
        // Aplicar un ligero filtro de nitidez final
        try {
          this.applyFinalSharpening(ctx, targetWidth, targetHeight);
        } catch (e) {
          console.warn('No se pudo aplicar el filtro de nitidez final:', e);
        }
        
        // Convertir a JPEG de alta calidad
        resolve(canvas.toDataURL('image/jpeg', 0.95)); // Calidad 0.95 para mejor balance entre calidad y tamaño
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
    
    // Kernel de nitidez suave (Unsharp Mask)
    // Este kernel es más suave que el usado en applyEnhancedSharpening
    // y es ideal para el toque final
    const kernel = [
      0, -0.2, 0,
      -0.2, 1.8, -0.2,
      0, -0.2, 0
    ];
    
    // Factor de nitidez para la imagen final
    const amount = 0.5; // Valor moderado para evitar artefactos
    
    // Aplicar a toda la imagen
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        
        // Para cada canal RGB
        for (let c = 0; c < 3; c++) {
          // Aplicar el kernel de convolución
          let sum = 0;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              const kernelIdx = (ky + 1) * 3 + (kx + 1);
              const pixelIdx = ((y + ky) * width + (x + kx)) * 4 + c;
              sum += dataCopy[pixelIdx] * kernel[kernelIdx];
            }
          }
          
          // Limitar el valor resultante
          sum = Math.min(255, Math.max(0, sum));
          
          // Mezclar el valor original con el valor procesado
          const original = dataCopy[idx + c];
          data[idx + c] = Math.min(255, Math.max(0, 
            original * (1 - amount) + sum * amount
          ));
        }
      }
    }
    
    // Aplicar mejora de saturación para colores más vivos
    this.enhanceSaturation(data, width, height, 0.15); // 15% de aumento de saturación
    
    // Colocar los datos procesados de vuelta en el canvas
    ctx.putImageData(imageData, 0, 0);
  }
  
  /**
   * Mejora la saturación de los colores en la imagen
   * @param data Datos de la imagen
   * @param width Ancho
   * @param height Alto
   * @param amount Factor de saturación (0-1)
   */
  private enhanceSaturation(data: Uint8ClampedArray, width: number, height: number, amount: number): void {
    // Recorrer todos los píxeles
    for (let i = 0; i < width * height; i++) {
      const idx = i * 4;
      
      // Obtener valores RGB
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      
      // Convertir RGB a HSL
      const [h, s, l] = this.rgbToHsl(r, g, b);
      
      // Aumentar la saturación
      const newS = Math.min(1, s * (1 + amount));
      
      // Convertir de vuelta a RGB
      const [newR, newG, newB] = this.hslToRgb(h, newS, l);
      
      // Actualizar los valores
      data[idx] = newR;
      data[idx + 1] = newG;
      data[idx + 2] = newB;
    }
  }
  
  /**
   * Convierte RGB a HSL
   * @param r Rojo (0-255)
   * @param g Verde (0-255)
   * @param b Azul (0-255)
   * @returns Array [h, s, l] donde h es 0-360, s y l son 0-1
   */
  private rgbToHsl(r: number, g: number, b: number): [number, number, number] {
    r /= 255;
    g /= 255;
    b /= 255;
    
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      
      h /= 6;
    }
    
    return [h * 360, s, l];
  }
  
  /**
   * Convierte HSL a RGB
   * @param h Tono (0-360)
   * @param s Saturación (0-1)
   * @param l Luminosidad (0-1)
   * @returns Array [r, g, b] donde r, g, b son 0-255
   */
  private hslToRgb(h: number, s: number, l: number): [number, number, number] {
    h /= 360;
    let r, g, b;
    
    if (s === 0) {
      r = g = b = l; // Escala de grises
    } else {
      const hue2rgb = (p: number, q: number, t: number) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1/6) return p + (q - p) * 6 * t;
        if (t < 1/2) return q;
        if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
        return p;
      };
      
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      
      r = hue2rgb(p, q, h + 1/3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1/3);
    }
    
    return [
      Math.round(r * 255),
      Math.round(g * 255),
      Math.round(b * 255)
    ];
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
    
    // Ajustar tamaños en función del ancho y alto proporcionados
    // Calcular el escalado basado en la resolución final (398px) y la resolución de generación
    const scaleFactor = width / 398;
    
    // Tamaños específicos escalados según la resolución
    const logoWidth = 146.497 * scaleFactor; // Logo width según especificación, escalado
    const logoHeight = 32 * scaleFactor; // Logo height según especificación, escalado
    const quoteFontSize = 28 * scaleFactor; // Tamaño de fuente para cita según especificación, escalado
    const authorFontSize = Math.max(Math.round(width * 0.04), 12);  // 4% del ancho, mínimo 12px
    const paddingSize = Math.round(width * 0.05);  // 5% del ancho
    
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
          padding: ${paddingSize}px;
          box-sizing: border-box;
          z-index: 2;
        }
        .logo {
          margin-bottom: ${paddingSize}px;
          width: ${logoWidth}px;
          height: ${logoHeight}px;
          /* Mejora para evitar pixelación del logo */
          image-rendering: -webkit-optimize-contrast;
          image-rendering: crisp-edges;
        }
        .quote {
          color: white;
          font-size: ${quoteFontSize}px;
          font-style: italic;
          font-weight: 400;
          text-align: center;
          max-width: 90%;
          margin-bottom: ${Math.round(paddingSize/2)}px;
          text-shadow: ${Math.max(Math.round(width/400), 1)}px ${Math.max(Math.round(width/400), 1)}px ${Math.max(Math.round(width/200), 2)}px rgba(0, 0, 0, 0.5);
          /* Mejoras para evitar pixelación del texto */
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
          text-rendering: optimizeLegibility;
          letter-spacing: 0.02em;
        }
        .author {
          color: white;
          font-size: ${authorFontSize}px;
          text-align: center;
          text-shadow: ${Math.max(Math.round(width/400), 1)}px ${Math.max(Math.round(width/400), 1)}px ${Math.max(Math.round(width/200), 2)}px rgba(0, 0, 0, 0.5);
          /* Mejoras para evitar pixelación del texto */
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
          text-rendering: optimizeLegibility;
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
      
      // Tamaño final deseado (volvemos al tamaño original)
      const targetWidth = 398;
      const targetHeight = 480;
      
      // Usar el doble de resolución para generar y luego escalar (supersampling)
      const genWidth = targetWidth * 6;  // Aumentado a 6x para mejor calidad
      const genHeight = targetHeight * 6; // Aumentado a 6x para mejor calidad
      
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
      const quoteFontSize = 32 * scaleFactor; // Aumentado de 28 a 32 para mejor legibilidad
      const lineHeight = Math.round(quoteFontSize * 1.2);
      
      // Intentar cargar y dibujar el logo
      try {
        const logoImg = await this.loadLogoImage();
        // Calcular la posición del logo para que quede centrado
        const logoX = (genWidth - logoWidth) / 2;
        const logoY = genHeight * 0.3 - logoHeight / 2;
        
        // Dibujar el logo con técnica de alta calidad
        this.drawImageWithHighQuality(hdCtx, logoImg, logoX, logoY, logoWidth, logoHeight);
      } catch (error) {
        console.error('Error al cargar el logo, usando texto como respaldo:', error);
        // Si falla, dibujar el logo como texto
        hdCtx.fillStyle = '#FFFFFF';
        hdCtx.font = `bold ${Math.round(genWidth * 0.08)}px 'Helvetica Neue', Arial, sans-serif`;
        hdCtx.textAlign = 'center';
        hdCtx.textBaseline = 'middle';
        this.drawTextWithHighQuality(hdCtx, 'SOY ZEN', genWidth / 2, genHeight * 0.3);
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
        // Aplicar técnicas para mejorar la nitidez del texto
        this.drawTextWithHighQuality(hdCtx, lines[i], genWidth / 2, textY + (i * lineHeight));
      }
      
      // Si hay autor, dibujarlo
      if (data.author) {
        const authorFontSize = Math.round(quoteFontSize * 0.6); // 60% del tamaño de la cita
        hdCtx.font = `normal ${authorFontSize}px 'Helvetica Neue', Arial, sans-serif`;
        this.drawTextWithHighQuality(hdCtx, data.author, genWidth / 2, textY + totalTextHeight + Math.round(lineHeight * 0.8));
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
   * Dibuja una imagen con técnicas de alta calidad para evitar pixelación
   * @param ctx Contexto del canvas
   * @param img Imagen a dibujar
   * @param x Posición X
   * @param y Posición Y
   * @param width Ancho
   * @param height Alto
   */
  private drawImageWithHighQuality(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, width: number, height: number): void {
    // Guardar el estado actual del contexto
    ctx.save();
    
    // Configurar para máxima calidad
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    
    // Dibujar la imagen
    ctx.drawImage(img, x, y, width, height);
    
    // Restaurar el estado del contexto
    ctx.restore();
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
   * Dibuja texto con técnicas de alta calidad para evitar pixelación
   * @param ctx Contexto del canvas
   * @param text Texto a dibujar
   * @param x Posición X
   * @param y Posición Y
   */
  private drawTextWithHighQuality(ctx: CanvasRenderingContext2D, text: string, x: number, y: number): void {
    // Guardar el estado actual del contexto
    ctx.save();
    
    // Técnica 1: Dibujar el texto con un ligero desenfoque y luego nítido
    // Esto crea un efecto de anti-aliasing mejorado
    
    // Primero, dibujar una versión ligeramente borrosa como base
    ctx.shadowColor = 'rgba(255, 255, 255, 0.3)';
    ctx.shadowBlur = 2;
    ctx.fillText(text, x, y);
    
    // Luego, dibujar el texto nítido encima
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.fillText(text, x, y);
    
    // Restaurar el estado del contexto
    ctx.restore();
  }
  
  /**
   * Crea una imagen de emergencia sin fondo
   * @param data Datos para generar la imagen
   * @returns Data URI de la imagen
   */
  private async createEmergencyImage(data: ImageData): Promise<string> {
    console.log('Creando imagen de emergencia sin fondo');
    
    // Tamaño final deseado (volvemos al tamaño original)
    const targetWidth = 398;
    const targetHeight = 480;
    
    // Usar el doble de resolución para generar y luego escalar (supersampling)
    const genWidth = targetWidth * 6;  // Aumentado a 6x para mejor calidad
    const genHeight = targetHeight * 6; // Aumentado a 6x para mejor calidad
    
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
    const quoteFontSize = 32 * scaleFactor;  // Tamaño de fuente para cita (aumentado)
    const lineHeight = Math.round(quoteFontSize * 1.2);
    
    // Intentar dibujar el logo como texto (caso de emergencia)
    hdCtx.fillStyle = '#FFFFFF';
    hdCtx.font = `bold ${Math.round(genWidth * 0.08)}px 'Helvetica Neue', Arial, sans-serif`;
    hdCtx.textAlign = 'center';
    hdCtx.textBaseline = 'middle';
    this.drawTextWithHighQuality(hdCtx, 'SOY ZEN', genWidth / 2, genHeight * 0.3);
    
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
      this.drawTextWithHighQuality(hdCtx, lines[i], genWidth / 2, textY + (i * lineHeight));
    }
    
    // Si hay autor, dibujarlo
    if (data.author) {
      const authorFontSize = Math.round(quoteFontSize * 0.6); // 60% del tamaño de la cita
      hdCtx.font = `normal ${authorFontSize}px 'Helvetica Neue', Arial, sans-serif`;
      this.drawTextWithHighQuality(hdCtx, data.author, genWidth / 2, textY + totalTextHeight + Math.round(lineHeight * 0.8));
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
   * Comparte una imagen usando la Web Share API
   * @param dataUrl URL de datos de la imagen
   * @param fileName Nombre del archivo
   * @param text Texto para compartir
   */
  async shareImage(dataUrl: string, fileName: string, text: string): Promise<void> {
    try {
      // Verificar si el navegador soporta la API Web Share (verificación rápida)
      if (!navigator.share) {
        throw new Error('Tu dispositivo no soporta la función de compartir');
      }
      
      // Convertir dataURL a Blob de forma directa
      const blob = await this.dataURLtoBlob(dataUrl);
      const file = new File([blob], fileName, { type: 'image/jpeg' });
      
      // Verificación rápida de compatibilidad
      if (!navigator.canShare || !navigator.canShare({ files: [file] })) {
        throw new Error('Tu dispositivo no permite compartir este tipo de archivos');
      }
      
      // Datos para compartir (simplificados)
      const shareData = {
        files: [file],
        title: 'Imagen creada con SoyZen',
        text: text
      };
      
      // Llamar directamente a navigator.share sin manipulaciones adicionales
      console.log('Compartiendo con Web Share API');
      await navigator.share(shareData);
      
      // Mostrar mensaje de éxito sólo si se completa correctamente
      this.snackBar.open('¡Imagen compartida exitosamente!', '', {
        duration: 2000,
        verticalPosition: 'bottom',
        horizontalPosition: 'center',
        panelClass: ['mobile-snackbar', 'bottom-snackbar']
      });
    } catch (error) {
      console.error('Error al compartir la imagen:', error);
      
      // Determinar el mensaje de error específico
      let errorMessage = 'No se pudo compartir la imagen';
      
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          errorMessage = 'Error al compartir: la acción debe estar vinculada a un clic directo';
        } else if (error.message.includes('no soporta') || error.message.includes('no permite')) {
          errorMessage = error.message;
        } else if (error.name === 'AbortError') {
          errorMessage = 'Compartir cancelado';
        }
      }
      
      // Mostrar mensaje de error
      this.snackBar.open(errorMessage, 'OK', {
        duration: 3000,
        verticalPosition: 'bottom',
        horizontalPosition: 'center',
        panelClass: ['mobile-snackbar', 'bottom-snackbar']
      });
      
      // Re-lanzar el error para manejo externo
      throw error;
    }
  }
  
  /**
   * Convierte una URL de datos a un objeto Blob de forma optimizada
   * @param dataUrl URL de datos
   * @returns Objeto Blob
   */
  private dataURLtoBlob(dataUrl: string): Promise<Blob> {
    return new Promise((resolve, reject) => {
      try {
        // Separar la cabecera del cuerpo de la URL de datos
        const arr = dataUrl.split(',');
        
        // Asegurar que hay un tipo MIME válido
        const mimeMatch = arr[0].match(/:(.*?);/);
        const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
        
        // Convertir la parte de datos en un blob directamente
        const bstr = atob(arr[1]);
        const n = bstr.length;
        const u8arr = new Uint8Array(n);
        
        // Llenamos el array de bytes lo más rápido posible
        for (let i = 0; i < n; i++) {
          u8arr[i] = bstr.charCodeAt(i);
        }
        
        // Crear y devolver el blob inmediatamente
        resolve(new Blob([u8arr], { type: mime }));
      } catch (error) {
        console.error('Error al convertir dataURL a Blob:', error);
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
