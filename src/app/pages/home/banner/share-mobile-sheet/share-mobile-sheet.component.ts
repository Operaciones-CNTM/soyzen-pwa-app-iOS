import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatBottomSheetRef, MAT_BOTTOM_SHEET_DATA } from '@angular/material/bottom-sheet';
import html2canvas from 'html2canvas';
import { environment } from '../../../../../environments/environment';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-share-mobile-sheet',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './share-mobile-sheet.component.html',
  styleUrls: ['./share-mobile-sheet.component.scss']
})
export class ShareMobileSheetComponent {
  // Variable para almacenar el logo
  private logoImage: HTMLImageElement | null = null;
  
  // Logo embebido como Base64 (versión minimalista de SoyZen en blanco)
  private readonly logoBase64 = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNDAgODAiPjxzdHlsZT4uc3Qwe2ZpbGw6I2ZmZn08L3N0eWxlPjxwYXRoIGNsYXNzPSJzdDAiIGQ9Ik01MS40IDI5LjRjLTMuMSAwLTUuNyAyLjQtNS43IDUuNCAwIDMgMi42IDUuNCA1LjcgNS44czUuNy0yLjQgNS43LTUuNGMwLTMtMi42LTUuNC01LjctNS40bTQxLjEgMTAuN2MtMy4xIDAtNS43IDIuNC01LjcgNS40IDAgMyAyLjYgNS40IDUuNyA1LjRzNS43LTIuNCA1LjctNS40YzAtMy0yLjYtNS40LTUuNy01LjQiLz48cGF0aCBjbGFzcz0ic3QwIiBkPSJNMTMwLjggMjkuNGMtOC4zIDAtMTUgNi43LTE1IDE1LjEgMCA4LjMgNi43IDE1LjEgMTUgMTUuMSA4LjMgMCAxNS02LjcgMTUtMTUuMSAwLTguMy02LjctMTUuMS0xNS0xNS4xem0tNjQuNSAwYy04LjMgMC0xNSA2LjctMTUgMTUuMSAwIDQuOCAyLjIgOSA1LjcgMTEuOGwyLjctNC44Yy0yLjQtMS45LTMuOS00LjktMy45LTguMyAwLTUuOCA0LjctMTAuNSAxMC41LTEwLjVzMTAuNSA0LjcgMTAuNSAxMC41YzAgMy4zLTEuNiA2LjMtNC4xIDguMmwyLjcgNC44YzMuNi0yLjggNS45LTcuMSA1LjktMTIgMC04LjMtNi43LTE1LjEtMTUtMTUuMXptNTAuNiAwYy04LjMgMC0xNSA2LjctMTUgMTUuMSAwIDguMyA2LjcgMTUuMSAxNSAxNS4xIDMuNyAwIDcuMS0xLjQgOS43LTMuOGwtMi45LTRjLTEuOCAxLjItMy45IDEuOS02LjIgMS45LTUuOCAwLTEwLjUtNC43LTEwLjUtMTAuNXM0LjctMTAuNSAxMC41LTEwLjVjMi4zIDAgNC40LjggNi4xIDIuMWwyLjktNC4xYy0yLjYtMi4zLTUuOS0zLjMtOS42LTMuM3ptMjguNCAyMC4yYzAgMy0yLjQgNS40LTUuNCA1LjRzLTUuNC0yLjQtNS40LTUuNGMwLTMgMi40LTUuNCA1LjQtNS40LjcgMCAxLjMuMSAxLjkuM2wtMyA0LjdoNi4zYy4yLjEuMi4zLjIuNHptNTggNWMtLjIgMC0uMy0uMi0uMy0uM3YtOS42YzAtLjIuMi0uMy4zLS4zaDcuM2MuNiAwIDEuMS0uNSAxLjEtMS4xcy0uNS0xLjEtMS4xLTEuMWgtNy4zYy0uMiAwLS4zLS4yLS4zLS4zVjMzLjJjMC0uMi4yLS4zLjMtLjNoOC43Yy42IDAgMS4xLS41IDEuMS0xLjFzLS41LTEuMS0xLjEtMS4xaC05LjhjLTEuNCAwLTIuNSAxLjEtMi41IDIuNXYxOS41YzAgMS40IDEuMSAyLjUgMi41IDIuNWg5LjhjLjYgMCAxLjEtLjUgMS4xLTEuMXMtLjUtMS4xLTEuMS0xLjFoLTguN3ptLTEzLjkgMGMtLjYgMC0xLjEtLjUtMS4xLTEuMVYzMi44YzAtLjYuNS0xLjEgMS4xLTEuMXMxLjEuNSAxLjEgMS4xdjIxLjIgMy0uMS0xLjF6bS0xNC43LTEuMWMwIC42LS41IDEuMS0xLjEgMS4xcy0xLjEtLjUtMS4xLTEuMVYzNS40YzAtLjItLjItLjMtLjMtLjNoLTQuNWMtLjYgMC0xLjEtLjUtMS4xLTEuMXMuNS0xLjEgMS4xLTEuMWg0LjVjMS40IDAgMi41IDEuMSAyLjUgMi41djE5LjJ6bS0yNS41LjhjLTMuOCAwLTcuMy0xLjYtOS45LTQuMi0uNC0uNC0uNC0xLjEgMC0xLjZzMS4xLS40IDEuNiAwYzIuMSAyLjEgNSAzLjQgOC4yIDMuNCAxLjcgMCAzLjMtLjQgNC44LTEuMS41LS4zIDEuMi0uMSAxLjQuNC4zLjUtLjEgMS4yLS40IDEuNS0xLjggMS0zLjcgMS42LTUuNyAxLjZ6Ii8+PC9zdmc+';

  constructor(
    private bottomSheetRef: MatBottomSheetRef<ShareMobileSheetComponent>,
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: { quote: string, backgroundImage: string },
    private http: HttpClient,
    private snackBar: MatSnackBar
  ) {
    console.log('Inicializando ShareMobileSheetComponent con datos:', data);
    
    // Verificar que tenemos una URL de imagen de fondo
    if (!data.backgroundImage) {
      console.warn('No se proporcionó URL de imagen de fondo, usando imagen predeterminada');
      data.backgroundImage = 'https://dev-media.soyzen.com/daily-motivation/motivacional1.jpg';
    }
    
    // Precargar el logo
    this.preloadLogo()
      .then(() => {
        console.log('Logo precargado exitosamente en el constructor');
      })
      .catch(error => {
        console.error('Error al precargar el logo en el constructor:', error);
        // Intentar nuevamente después de un breve retraso
        setTimeout(() => {
          console.log('Reintentando carga del logo después de retraso...');
          this.preloadLogo().catch(err => {
            console.error('Error en segundo intento de carga del logo:', err);
          });
        }, 1000);
      });
  }

  // Precargar el logo para usarlo en la generación de imágenes
  private preloadLogo(): Promise<void> {
    console.log('Iniciando precarga del logo...');
    return new Promise<void>((resolve, reject) => {
      const logoImg = new Image();
      
      // Establecer crossOrigin antes de asignar src
      logoImg.crossOrigin = "anonymous";
      
      // Configurar timeout para evitar esperas infinitas
      const timeout = setTimeout(() => {
        console.error('Timeout al cargar el logo desde la ruta principal');
        logoImg.src = ''; // Cancelar la carga actual
        tryAlternativeSource();
      }, 3000);
      
      logoImg.onload = () => {
        clearTimeout(timeout);
        console.log('Logo cargado correctamente con dimensiones:', logoImg.width, 'x', logoImg.height);
        this.logoImage = logoImg;
        resolve();
      };
      
      logoImg.onerror = (err) => {
        clearTimeout(timeout);
        console.error('Error al cargar el logo desde ruta principal:', err);
        tryAlternativeSource();
      };
      
      // Función para intentar fuentes alternativas
      const tryAlternativeSource = () => {
        console.log('Intentando cargar logo desde ruta alternativa...');
        const alternativeLogoImg = new Image();
        
        // Establecer crossOrigin para la imagen alternativa
        alternativeLogoImg.crossOrigin = "anonymous";
        
        // Configurar timeout para la ruta alternativa
        const altTimeout = setTimeout(() => {
          console.error('Timeout al cargar el logo desde la ruta alternativa');
          alternativeLogoImg.src = ''; // Cancelar la carga actual
          tryBase64();
        }, 3000);
        
        alternativeLogoImg.onload = () => {
          clearTimeout(altTimeout);
          console.log('Logo cargado desde ruta alternativa correctamente');
          this.logoImage = alternativeLogoImg;
          resolve();
        };
        
        alternativeLogoImg.onerror = () => {
          clearTimeout(altTimeout);
          console.error('Error al cargar el logo desde ruta alternativa');
          tryBase64();
        };
        
        // Probar con ruta absoluta
        const absolutePath = window.location.origin + '/assets/images/logoSZWhite.svg';
        console.log('Intentando cargar logo desde ruta absoluta:', absolutePath);
        alternativeLogoImg.src = absolutePath;
      };
      
      // Función para intentar con base64
      const tryBase64 = () => {
        console.log('Intentando cargar logo desde base64...');
        const base64LogoImg = new Image();
        
        base64LogoImg.onload = () => {
          console.log('Logo cargado desde base64 correctamente');
          this.logoImage = base64LogoImg;
          resolve();
        };
        
        base64LogoImg.onerror = () => {
          console.error('Error crítico: No se pudo cargar ninguna versión del logo');
          this.logoImage = null;
          reject(new Error('No se pudo cargar ninguna versión del logo'));
        };
        
        base64LogoImg.src = this.logoBase64;
      };
      
      // Usar la ruta correcta para el logo
      const logoPath = 'assets/images/logoSZWhite.svg';
      console.log('Intentando cargar logo desde:', logoPath);
      logoImg.src = logoPath;
    });
  }

  private async loadImage(url: string): Promise<HTMLImageElement> {
    console.log('Intentando cargar imagen desde:', url);
    
    // Intentar cargar directamente la imagen original
    try {
      return new Promise((resolve, reject) => {
        const img = new Image();
        
        // Establecer crossOrigin antes de asignar src
        img.crossOrigin = "anonymous";
        
        img.onload = () => {
          console.log('Imagen cargada exitosamente:', url);
          resolve(img);
        };
        
        img.onerror = (err) => {
          console.error('Error al cargar la imagen:', err);
          reject(new Error('No se pudo cargar la imagen de fondo'));
        };
        
        // Añadir timestamp para evitar caché
        const urlWithCache = url.includes('?') 
          ? `${url}&_t=${new Date().getTime()}` 
          : `${url}?_t=${new Date().getTime()}`;
        
        img.src = urlWithCache;
        
        // Timeout para no esperar indefinidamente
        setTimeout(() => {
          if (!img.complete) {
            reject(new Error('Timeout al cargar la imagen'));
          }
        }, 5000);
      });
    } catch (error) {
      console.error('Error al cargar la imagen original, creando imagen en memoria:', error);
      return this.createBackgroundFromUrl(url);
    }
  }
  
  // Método para crear un fondo a partir de una URL o un número de imagen
  private createBackgroundFromUrl(imageNumber: string): Promise<HTMLImageElement> {
    console.log(`Creando fondo a partir del número de imagen: ${imageNumber}`);
    return new Promise((resolve) => {
      // Aumentar la resolución del canvas a Full HD manteniendo la proporción
      const canvas = document.createElement('canvas');
      canvas.width = 1080; // Ancho Full HD (proporción vertical)
      canvas.height = 1920; // Alto Full HD (proporción vertical)
      const ctx = canvas.getContext('2d', { alpha: false });
      
      if (!ctx) {
        console.error('No se pudo obtener el contexto del canvas para el fondo');
        this.createMemoryImage().then(resolve);
        return;
      }
      
      // Aplicar configuración para mejorar la calidad
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      
      // Determinar el color de fondo basado en el número de imagen
      let backgroundColor = '#1a2a6c'; // Azul oscuro por defecto
      
      if (imageNumber.includes('1')) {
        backgroundColor = '#1a2a6c'; // Azul oscuro
      } else if (imageNumber.includes('2')) {
        backgroundColor = '#4a1a6c'; // Púrpura
      } else if (imageNumber.includes('3')) {
        backgroundColor = '#6c1a1a'; // Rojo oscuro
      } else if (imageNumber.includes('4')) {
        backgroundColor = '#1a6c4a'; // Verde oscuro
      } else if (imageNumber.includes('5')) {
        backgroundColor = '#6c5a1a'; // Dorado oscuro
      }
      
      // Crear un gradiente de fondo atractivo
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, backgroundColor);
      gradient.addColorStop(0.7, this.adjustColor(backgroundColor, -30));
      gradient.addColorStop(1, this.adjustColor(backgroundColor, -50));
      
      // Aplicar el gradiente como fondo
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Añadir círculos decorativos con mayor calidad
      this.drawDecorativeCircles(ctx, canvas.width, canvas.height);
      
      // Aplicar el gradiente lineal de transparente a negro (80% opacidad) como solicitado
      const overlayGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      overlayGradient.addColorStop(0, 'rgba(0, 0, 0, 0)'); // Transparente en la parte superior
      overlayGradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.8)'); // Negro con 80% de opacidad al 70%
      overlayGradient.addColorStop(1, 'rgba(0, 0, 0, 0.8)'); // Mantener la opacidad hasta el final
      
      // Aplicar el gradiente de superposición
      ctx.fillStyle = overlayGradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Convertir el canvas a una imagen y resolver
      this.canvasToImage(canvas, resolve);
    });
  }
  
  // Función auxiliar para ajustar el color (aclarar u oscurecer)
  private adjustColor(color: string, amount: number): string {
    // Convertir el color hexadecimal a RGB
    const hex = color.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    
    // Ajustar los valores RGB
    const newR = Math.max(0, Math.min(255, r + amount));
    const newG = Math.max(0, Math.min(255, g + amount));
    const newB = Math.max(0, Math.min(255, b + amount));
    
    // Convertir de nuevo a hexadecimal
    return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
  }

  // Método para añadir elementos decorativos al fondo
  private drawDecorativeCircles(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    console.log('Añadiendo elementos decorativos al fondo');
    
    // Añadir círculos decorativos
    const numCircles = 8;
    const maxRadius = 80;
    
    // Dibujar círculos con opacidad variable
    for (let i = 0; i < numCircles; i++) {
      const x = Math.random() * width;
      const y = Math.random() * height;
      const radius = 20 + Math.random() * maxRadius;
      const opacity = 0.1 + Math.random() * 0.2; // Opacidad entre 0.1 y 0.3
      
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
      ctx.fill();
    }
  }
  
  // Método para crear una imagen en memoria como respaldo
  private createMemoryImage(): Promise<HTMLImageElement> {
    console.log('Creando imagen en memoria como respaldo...');
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      canvas.width = 398;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        console.error('No se pudo obtener el contexto del canvas para la imagen en memoria');
        this.drawFallbackImage(resolve);
        return;
      }
      
      // Crear un gradiente de fondo atractivo
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, '#1a2a6c');
      gradient.addColorStop(0.5, '#b21f1f');
      gradient.addColorStop(1, '#fdbb2d');
      
      // Aplicar el gradiente como fondo
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Añadir círculos decorativos
      this.drawDecorativeCircles(ctx, canvas.width, canvas.height);
      
      // Intentar dibujar el logo en la parte superior
      const logoY = 50;
      if (this.logoImage && this.logoImage.complete && this.logoImage.naturalWidth > 0) {
        console.log('Dibujando logo cargado en la imagen en memoria');
        this.drawLogoOnCanvas(ctx, canvas.width, logoY);
      } else {
        console.log('Logo no disponible, intentando cargar nuevamente para la imagen en memoria');
        // Intentar cargar el logo nuevamente
        const logoImg = new Image();
        logoImg.onload = () => {
          console.log('Logo cargado exitosamente para la imagen en memoria');
          this.logoImage = logoImg;
          this.drawLogoOnCanvas(ctx, canvas.width, logoY);
          
          // Convertir el canvas a una imagen y resolver
          this.canvasToImage(canvas, resolve);
        };
        logoImg.onerror = () => {
          console.error('Error al cargar el logo para la imagen en memoria, usando texto como respaldo');
          this.drawTextLogo(ctx, canvas.width, logoY);
          
          // Convertir el canvas a una imagen y resolver
          this.canvasToImage(canvas, resolve);
        };
        logoImg.src = 'assets/images/logoSZWhite.svg';
        
        // Establecer un tiempo límite para la carga del logo
        setTimeout(() => {
          if (!logoImg.complete || logoImg.naturalWidth === 0) {
            console.warn('Tiempo de espera agotado para cargar el logo, usando texto como respaldo');
            this.drawTextLogo(ctx, canvas.width, logoY);
            
            // Convertir el canvas a una imagen y resolver
            this.canvasToImage(canvas, resolve);
          }
        }, 2000);
        
        return;
      }
      
      // Convertir el canvas a una imagen y resolver
      this.canvasToImage(canvas, resolve);
    });
  }
  
  // Método para convertir un canvas a una imagen
  private canvasToImage(canvas: HTMLCanvasElement, resolve: (value: HTMLImageElement) => void): void {
    try {
      // Convertir el canvas a una imagen con alta calidad
      const dataURL = canvas.toDataURL('image/jpeg', 1.0); // Usar calidad máxima (1.0)
      const img = new Image();
      img.onload = () => {
        console.log('Canvas convertido a imagen exitosamente');
        resolve(img);
      };
      img.onerror = (error) => {
        console.error('Error al convertir canvas a imagen:', error);
        // Crear una imagen de respaldo
        this.createMemoryImage().then(resolve);
      };
      img.src = dataURL;
    } catch (error) {
      console.error('Error en canvasToImage:', error);
      this.createMemoryImage().then(resolve);
    }
  }
  
  // Método para crear una imagen de respaldo extremadamente simple
  private drawFallbackImage(resolve: (value: HTMLImageElement) => void): void {
    console.log('Creando imagen de respaldo extremadamente simple');
    const canvas = document.createElement('canvas');
    canvas.width = 398;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    
    if (ctx) {
      // Fondo negro simple
      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Texto blanco simple
      ctx.font = 'bold 24px Arial';
      ctx.fillStyle = 'white';
      ctx.textAlign = 'center';
      ctx.fillText('SoyZen', canvas.width / 2, canvas.height / 2);
      
      try {
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        const img = new Image();
        img.onload = () => resolve(img);
        img.src = dataUrl;
      } catch (error) {
        console.error('Error al crear imagen de respaldo simple:', error);
        // Crear una imagen en blanco como último recurso
        const blankImg = new Image();
        blankImg.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
        resolve(blankImg);
      }
    } else {
      // Si todo falla, crear una imagen en blanco
      const blankImg = new Image();
      blankImg.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
      resolve(blankImg);
    }
  }

  // Método para generar la imagen compartible
  private generateImage(data: any): Promise<File> {
    console.log('Generando imagen compartible con datos:', data);
    
    return new Promise((resolve, reject) => {
      // Verificar si el logo está cargado
      if (!this.logoImage || !this.logoImage.complete || this.logoImage.naturalWidth === 0) {
        console.log('Logo no cargado o incompleto, intentando cargar nuevamente');
        this.preloadLogo().then(() => {
          console.log('Logo precargado exitosamente, continuando con la generación de imagen');
          this.generateImageWithData(data, resolve, reject);
        }).catch(error => {
          console.error('Error al precargar el logo:', error);
          console.log('Continuando con la generación de imagen sin logo precargado');
          this.generateImageWithData(data, resolve, reject);
        });
      } else {
        console.log('Logo ya cargado, continuando con la generación de imagen');
        this.generateImageWithData(data, resolve, reject);
      }
    });
  }
  
  // Método para generar la imagen con los datos proporcionados
  private generateImageWithData(data: any, resolve: (value: File) => void, reject: (reason?: any) => void): void {
    console.log('Generando imagen con datos:', data);
    
    try {
      // Cargar la imagen de fondo
      this.loadImage(data.backgroundImage)
        .then(backgroundImg => {
          console.log('Imagen de fondo cargada exitosamente');
          this.createImageWithBackground(data, backgroundImg, resolve, reject);
        })
        .catch(error => {
          console.error('Error al cargar la imagen de fondo:', error);
          // Intentar crear una imagen completamente en memoria como respaldo
          this.createCompletelyInMemoryImage(resolve, reject);
        });
    } catch (error) {
      console.error('Error al generar la imagen:', error);
      this.createCompletelyInMemoryImage(resolve, reject);
    }
  }
  
  // Método para crear la imagen final con el fondo y el texto
  private createImageWithBackground(data: any, backgroundImg: HTMLImageElement, resolve: (value: File) => void, reject: (reason?: any) => void): void {
    console.log('Creando imagen final con fondo y texto');
    
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 398;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        throw new Error('No se pudo obtener el contexto del canvas');
      }
      
      // Verificar si la imagen de fondo es segura para el canvas
      const isSafe = this.isImageSafeForCanvas(backgroundImg);
      
      if (isSafe) {
        console.log('La imagen de fondo es segura para el canvas, dibujando');
        // Dibujar la imagen de fondo
        ctx.drawImage(backgroundImg, 0, 0, canvas.width, canvas.height);
      } else {
        console.warn('La imagen de fondo NO es segura para el canvas, usando fondo generado');
        
        // Intentar usar un proxy CORS si la imagen es de una URL externa
        if (data.backgroundImage && data.backgroundImage.startsWith('http')) {
          console.log('Intentando cargar imagen a través de proxy CORS');
          
          // Intentar cargar la imagen a través de un proxy CORS
          this.loadImageThroughProxy(data.backgroundImage)
            .then(proxyImg => {
              console.log('Imagen cargada exitosamente a través de proxy CORS');
              ctx.drawImage(proxyImg, 0, 0, canvas.width, canvas.height);
              this.finalizeCanvasImage(data, ctx, canvas, resolve, reject);
            })
            .catch(error => {
              console.error('Error al cargar imagen a través de proxy CORS:', error);
              this.createFallbackBackground(ctx, canvas, data, resolve, reject);
            });
          
          return; // Salir del método, ya que continuaremos en las promesas
        } else {
          // Si no es una URL o no podemos usar proxy, crear un fondo alternativo
          this.createFallbackBackground(ctx, canvas, data, resolve, reject);
          return; // Salir del método, ya que continuaremos en las promesas
        }
      }
      
      // Si llegamos aquí, continuamos con el proceso normal
      this.finalizeCanvasImage(data, ctx, canvas, resolve, reject);
    } catch (error) {
      console.error('Error al crear la imagen con fondo:', error);
      reject(error);
    }
  }
  
  // Método para cargar una imagen a través de un proxy CORS
  private loadImageThroughProxy(imageUrl: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      // Opciones de proxy CORS:
      // 1. Usar un servicio de proxy CORS como cors-anywhere
      // 2. Usar un servicio de optimización de imágenes como Cloudinary o Imgix
      // 3. Usar un endpoint propio en el backend que actúe como proxy
      
      // Ejemplo con un servicio público (solo para desarrollo, no para producción)
      const corsProxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(imageUrl)}`;
      
      const proxyImg = new Image();
      proxyImg.crossOrigin = "anonymous";
      
      proxyImg.onload = () => {
        console.log('Imagen cargada exitosamente a través del proxy');
        resolve(proxyImg);
      };
      
      proxyImg.onerror = (error) => {
        console.error('Error al cargar la imagen a través del proxy:', error);
        reject(error);
      };
      
      proxyImg.src = corsProxyUrl;
      
      // Timeout para no esperar indefinidamente
      setTimeout(() => {
        if (!proxyImg.complete) {
          reject(new Error('Timeout al cargar la imagen a través del proxy'));
        }
      }, 5000);
    });
  }
  
  // Método para crear un fondo alternativo y finalizar la imagen
  private createFallbackBackground(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, data: any, resolve: (value: File) => void, reject: (reason?: any) => void): void {
    console.log('Creando fondo alternativo para la imagen');
    
    // Crear un gradiente como fondo alternativo
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#1a2a6c');
    gradient.addColorStop(0.5, '#b21f1f');
    gradient.addColorStop(1, '#fdbb2d');
    
    // Aplicar el gradiente como fondo
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Añadir círculos decorativos
    this.drawDecorativeCircles(ctx, canvas.width, canvas.height);
    
    // Finalizar la imagen
    this.finalizeCanvasImage(data, ctx, canvas, resolve, reject);
  }
  
  // Método para finalizar la imagen con logo y texto
  private finalizeCanvasImage(data: any, ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, resolve: (value: File) => void, reject: (reason?: any) => void): void {
    // Dibujar el logo en la parte superior
    const logoY = 50;
    if (this.logoImage && this.logoImage.complete && this.logoImage.naturalWidth > 0) {
      console.log('Dibujando logo en la imagen final');
      this.drawLogoOnCanvas(ctx, canvas.width, logoY)
        .then(() => {
          // Dibujar el texto de la cita
          if (data.quote) {
            console.log('Dibujando texto de la cita:', data.quote);
            this.drawQuoteText(ctx, canvas.width, canvas.height, data.quote);
          }
          
          // Convertir el canvas a Blob y luego a File
          try {
            canvas.toBlob(blob => {
              if (blob) {
                console.log('Imagen generada con éxito, tamaño:', blob.size, 'bytes');
                const file = new File([blob], 'soyzen-motivacion.jpg', { type: 'image/jpeg' });
                resolve(file);
              } else {
                console.error('Error al convertir canvas a Blob');
                reject(new Error('Error al convertir canvas a Blob'));
              }
            }, 'image/jpeg', 0.95);
          } catch (error) {
            console.error('Error al convertir canvas a Blob:', error);
            this.createDataURLFallback(canvas, resolve, reject);
          }
        })
        .catch(error => {
          console.error('Error al dibujar el logo:', error);
          
          // Intentar dibujar el texto sin el logo
          if (data.quote) {
            this.drawQuoteText(ctx, canvas.width, canvas.height, data.quote);
          }
          
          // Convertir el canvas a Blob y luego a File
          try {
            canvas.toBlob(blob => {
              if (blob) {
                const file = new File([blob], 'soyzen-motivacion.jpg', { type: 'image/jpeg' });
                resolve(file);
              } else {
                reject(new Error('Error al convertir canvas a Blob'));
              }
            }, 'image/jpeg', 0.95);
          } catch (error) {
            console.error('Error al convertir canvas a Blob:', error);
            this.createDataURLFallback(canvas, resolve, reject);
          }
        });
    } else {
      console.warn('Logo no disponible para la imagen final, usando texto como respaldo');
      this.drawTextLogo(ctx, canvas.width, logoY);
      
      // Dibujar el texto de la cita
      if (data.quote) {
        console.log('Dibujando texto de la cita:', data.quote);
        this.drawQuoteText(ctx, canvas.width, canvas.height, data.quote);
      }
      
      // Convertir el canvas a Blob y luego a File
      try {
        canvas.toBlob(blob => {
          if (blob) {
            console.log('Imagen generada con éxito, tamaño:', blob.size, 'bytes');
            const file = new File([blob], 'soyzen-motivacion.jpg', { type: 'image/jpeg' });
            resolve(file);
          } else {
            console.error('Error al convertir canvas a Blob');
            reject(new Error('Error al convertir canvas a Blob'));
          }
        }, 'image/jpeg', 0.95);
      } catch (error) {
        console.error('Error al convertir canvas a Blob:', error);
        this.createDataURLFallback(canvas, resolve, reject);
      }
    }
  }
  
  // Método alternativo para crear un archivo a partir de dataURL cuando toBlob falla
  private createDataURLFallback(canvas: HTMLCanvasElement, resolve: (value: File) => void, reject: (reason?: any) => void): void {
    console.log('Intentando crear archivo a partir de dataURL como alternativa');
    
    try {
      // Intentar obtener dataURL
      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      
      // Convertir dataURL a Blob
      const byteString = atob(dataUrl.split(',')[1]);
      const mimeString = dataUrl.split(',')[0].split(':')[1].split(';')[0];
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      
      for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
      }
      
      const blob = new Blob([ab], { type: mimeString });
      const file = new File([blob], 'soyzen-motivacion.jpg', { type: 'image/jpeg' });
      
      console.log('Archivo creado exitosamente a partir de dataURL');
      resolve(file);
    } catch (error) {
      console.error('Error al crear archivo a partir de dataURL:', error);
      
      // Último recurso: crear una imagen completamente en memoria
      this.createCompletelyInMemoryImage(resolve, reject);
    }
  }
  
  // Método para crear una imagen completamente en memoria como último recurso
  private createCompletelyInMemoryImage(resolve: (value: File) => void, reject: (reason?: any) => void): void {
    console.log('Creando imagen completamente en memoria');
    
    try {
      // Crear un canvas con resolución Full HD
    const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      reject(new Error('No se pudo obtener el contexto del canvas'));
      return;
    }
    
      // Aplicar configuración para mejorar la calidad
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      
      // Crear un fondo con gradiente
      this.drawFallbackBackground(ctx, canvas.width, canvas.height)
        .then(() => {
          // Finalizar la imagen con logo y texto
          this.finalizeCanvasImage({ quote: this.data.quote }, ctx, canvas, resolve, reject);
        })
        .catch(error => {
          console.error('Error al crear el fondo de respaldo:', error);
          reject(error);
        });
    } catch (error) {
      console.error('Error al crear imagen en memoria:', error);
      reject(error);
    }
  }

  private async drawLogoOnCanvas(ctx: CanvasRenderingContext2D, canvasWidth: number, yPosition: number): Promise<void> {
    console.log('Dibujando logo en el canvas');
    
    // Ajustar el tamaño del logo proporcionalmente a la resolución Full HD
    const sizeRatio = canvasWidth / 398; // Relación entre el ancho actual y el ancho original
    
    try {
      // Verificar si el logo está cargado
      if (!this.logoImage || !this.logoImage.complete || this.logoImage.naturalWidth === 0) {
        console.log('Logo no disponible, intentando cargar nuevamente');
        await this.preloadLogo();
      }
      
      // Calcular dimensiones y posición del logo - Ajustar proporciones
      const logoWidth = 200 * sizeRatio; // Aumentar el ancho
      const logoHeight = 40 * sizeRatio; // Reducir la altura para mantener proporciones correctas
      const xPosition = (canvasWidth - logoWidth) / 2;
      
      // Dibujar el logo sin fondo ni subrayado
      try {
        // Verificar si el logo es seguro para el canvas
        if (this.logoImage) {
        const isLogoSafe = this.isImageSafeForCanvas(this.logoImage);
        
        if (isLogoSafe) {
          // IMPORTANTE: Dibujar SOLO el logo, sin fondo ni subrayado
            // Aplicar técnica de anti-aliasing para mejorar calidad
            ctx.save();
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            
            // Dibujar el logo con dimensiones ajustadas
            ctx.drawImage(this.logoImage, xPosition, yPosition - (20 * sizeRatio), logoWidth, logoHeight);
            
            ctx.restore();
          console.log('Logo dibujado exitosamente en el canvas sin fondo ni subrayado');
        } else {
          console.warn('El logo no es seguro para el canvas, usando texto como respaldo');
          this.drawTextLogo(ctx, canvasWidth, yPosition);
        }
      } else {
          console.warn('Logo no disponible después de intentar cargarlo, usando texto como respaldo');
          this.drawTextLogo(ctx, canvasWidth, yPosition);
        }
      } catch (error) {
        console.error('Error al dibujar el logo en el canvas:', error);
        this.drawTextLogo(ctx, canvasWidth, yPosition);
      }
    } catch (error) {
      console.error('Error al preparar el logo para el canvas:', error);
      this.drawTextLogo(ctx, canvasWidth, yPosition);
    }
  }
  
  // Método de respaldo para dibujar el logo como texto
  private drawTextLogo(ctx: CanvasRenderingContext2D, canvasWidth: number, yPosition: number): void {
    console.log('Dibujando logo como texto (último recurso)');
    
    // Guardar el contexto actual
    ctx.save();
    
    // Ajustar el tamaño proporcionalmente a la resolución
    const sizeRatio = canvasWidth / 398;
    
    // Dibujar el texto "SoyZen" con estilo mejorado
    ctx.font = `bold ${36 * sizeRatio}px Helvetica, Arial, sans-serif`;
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Aplicar técnicas para mejorar la calidad del texto
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    
    // Añadir sombra al texto para mejorar legibilidad
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 5 * sizeRatio;
    ctx.shadowOffsetX = 2 * sizeRatio;
    ctx.shadowOffsetY = 2 * sizeRatio;
    
    // Dibujar el texto
    ctx.fillText('SoyZen', canvasWidth / 2, yPosition);
    
    // Restaurar el contexto
    ctx.restore();
    
    console.log('Logo dibujado como texto exitosamente');
  }
  
  // Método para verificar si una imagen es segura para el canvas
  private isImageSafeForCanvas(img: HTMLImageElement): boolean {
    // Verificar que la imagen sea válida
    if (!img || !img.complete || img.naturalWidth === 0) {
      return false;
    }
    
    try {
      // Intentar acceder a los datos de la imagen para verificar si es segura para el canvas
      const tempCanvas = document.createElement('canvas');
      const tempCtx = tempCanvas.getContext('2d');
      tempCanvas.width = 1;
      tempCanvas.height = 1;
      
      if (!tempCtx) {
        return false;
      }
      
      // Intentar dibujar la imagen en un canvas temporal
      tempCtx.drawImage(img, 0, 0, 1, 1);
      tempCtx.getImageData(0, 0, 1, 1);
      
      return true;
    } catch (e) {
      console.error('La imagen no es segura para el canvas:', e);
      return false;
    }
  }
  
  // Método para dibujar el texto de la cita
  private drawQuoteText(ctx: CanvasRenderingContext2D, canvasWidth: number, canvasHeight: number, text: string): void {
    console.log('Dibujando texto de la cita');
    
    // Guardar el estado actual del contexto
    ctx.save();
    
    // Ajustar el tamaño de la fuente proporcionalmente a la resolución Full HD
    const fontSizeRatio = canvasWidth / 398; // Relación entre el ancho actual y el ancho original
    const fontSize = Math.round(28 * fontSizeRatio);
    const lineHeightRatio = 36 * fontSizeRatio;
    
    // Configurar el estilo del texto según las especificaciones, con tamaño ajustado
    ctx.font = `italic ${fontSize}px Helvetica, Arial, sans-serif`;
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Añadir sombra al texto para mejorar legibilidad
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 10 * fontSizeRatio; // Ajustar el desenfoque de sombra a la resolución
    ctx.shadowOffsetX = 2 * fontSizeRatio;
    ctx.shadowOffsetY = 2 * fontSizeRatio;
    
    // Calcular la posición vertical del texto (centrado)
    const textY = canvasHeight / 2 + (20 * fontSizeRatio);
    
    // Dividir el texto en líneas con padding de 20px a cada lado (ajustado a la resolución)
    const maxWidth = canvasWidth - (40 * fontSizeRatio); // 20px de padding a cada lado, ajustado
    const lines = this.getLines(ctx, text, maxWidth);
    
    // Dibujar cada línea de texto
    const lineHeight = lineHeightRatio; // Ajustado a la resolución
    const totalTextHeight = lines.length * lineHeight;
    const startY = textY - totalTextHeight / 2;
    
    lines.forEach((line, index) => {
      // Dibujar el texto directamente sin espaciado adicional entre letras
      ctx.fillText(line, canvasWidth / 2, startY + index * lineHeight);
    });
    
    // Restaurar el estado del contexto
    ctx.restore();
    
    console.log('Texto de la cita dibujado exitosamente');
  }
  
  // Método para dividir el texto en líneas
  private getLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let currentLine = '';
    
    words.forEach(word => {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const metrics = ctx.measureText(testLine);
      
      if (metrics.width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    });
    
    if (currentLine) {
      lines.push(currentLine);
    }
    
    return lines;
  }

  async shareVia(platform: string) {
    try {
      // Mostrar indicador de carga
      const loadingSnackBarRef = this.snackBar.open('Preparando imagen para compartir...', '', {
        duration: 0,
        panelClass: ['loading-snackbar']
      });
      
      console.log(`Iniciando proceso de compartir vía ${platform}...`);
      
      // Generar la imagen primero
      const file = await this.generateImage(this.data);
      console.log(`Imagen generada correctamente para compartir vía ${platform}`);
      
      // Cerrar indicador de carga
      loadingSnackBarRef.dismiss();
      
      const shareText = `${this.data.quote}\n\nDescubre más en SoyZen: ${window.location.origin}`;
      
      switch (platform) {
        case 'instagram':
          try {
            console.log('Iniciando compartir con Instagram...');
            
            // Generar nombre único con timestamp
            const timestamp = Date.now();
            const uniqueFileName = `soyzen-motivacion-${timestamp}.jpg`;
            
            // Guardar imagen con nombre único sin mostrar mensajes
            await this.saveImageSilently(file, uniqueFileName);
            
            // Pequeña pausa para asegurar que se guardó la imagen
            await new Promise(resolve => setTimeout(resolve, 300));
            
            // Método más básico y compatible para abrir Instagram
            const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
            
            if (isIOS) {
              // Método básico para iOS (sólo abre Instagram)
              window.open('instagram://', '_self');
            } else {
              // Método básico para Android (sólo abre Instagram)
              window.location.href = 'intent://instagram.com/#Intent;package=com.instagram.android;scheme=https;end';
            }
            
            // Cerrar el diálogo después de un breve retraso
            setTimeout(() => {
              this.bottomSheetRef.dismiss();
            }, 500);
          } catch (error) {
            console.error('Error crítico al compartir con Instagram:', error);
            // Intento alternativo usando window.open
            window.open('https://instagram.com', '_blank');
            this.bottomSheetRef.dismiss();
          }
          break;
        case 'whatsapp':
          try {
            // Primero intentamos usar Web Share API si está disponible
            if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
              try {
                await navigator.share({
                  files: [file],
                  text: shareText
                });
                this.bottomSheetRef.dismiss();
                return;
              } catch (shareError: unknown) {
                if ((shareError as { name?: string }).name === 'AbortError') {
                  // El usuario canceló la acción de compartir - no hacemos nada
                  return;
                }
                // Si hay otro error, continuamos con los métodos alternativos
              }
            }
            
            // En dispositivos móviles, intentamos abrir WhatsApp directamente
            if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
              // Guardamos la imagen
              this.downloadImage(file, 'Guarda esta imagen y súbela a WhatsApp');
              
              // Intentamos abrir WhatsApp
              setTimeout(() => {
                if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) {
                  window.location.href = 'whatsapp://';
                } else {
                  window.location.href = 'intent://whatsapp.com/#Intent;package=com.whatsapp;scheme=https;end';
                }
              }, 1500);
              
              this.bottomSheetRef.dismiss();
              return;
            }
            
            // En desktop o como fallback, usamos el enlace de WhatsApp Web
            const waText = `${shareText}\n${window.location.origin}`;
            const waUrl = `https://wa.me/?text=${encodeURIComponent(waText)}`;
            window.open(waUrl, '_blank');
            
            // También descargamos la imagen
            this.downloadImage(file, 'Guarda esta imagen y súbela a WhatsApp');
            this.bottomSheetRef.dismiss();
          } catch (error: unknown) {
            console.error('Error compartiendo en WhatsApp:', error);
            this.handleSharingError(file, 'WhatsApp');
          }
          break;
        case 'facebook':
          try {
            // Primero intentamos usar Web Share API si está disponible
            if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
              try {
                await navigator.share({
                  files: [file],
                  text: shareText
                });
                this.bottomSheetRef.dismiss();
                return;
              } catch (shareError: unknown) {
                if ((shareError as { name?: string }).name === 'AbortError') {
                  // El usuario canceló la acción de compartir - no hacemos nada
                  return;
                }
                // Si hay otro error, continuamos con los métodos alternativos
              }
            }
            
            // En dispositivos móviles, intentamos abrir Facebook directamente
            if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
              // Guardamos la imagen
              this.downloadImage(file, 'Guarda esta imagen y súbela a Facebook');
              
              // Intentamos abrir Facebook
              setTimeout(() => {
                if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) {
                  window.location.href = 'fb://';
                } else {
                  window.location.href = 'intent://facebook.com/#Intent;package=com.facebook.katana;scheme=https;end';
                }
              }, 1500);
              
              this.bottomSheetRef.dismiss();
              return;
            }
            
            // En desktop, usamos el diálogo de compartir de Facebook y descargamos la imagen
            const fbShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.origin)}&quote=${encodeURIComponent(this.data.quote)}`;
            window.open(fbShareUrl, '_blank', 'width=600,height=400');
            
            this.downloadImage(file, 'Guarda esta imagen y súbela a Facebook');
            this.bottomSheetRef.dismiss();
          } catch (error: unknown) {
            console.error('Error compartiendo en Facebook:', error);
            this.handleSharingError(file, 'Facebook');
          }
          break;
        case 'x':
          try {
            // Primero intentamos usar Web Share API si está disponible
            if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
              try {
                await navigator.share({
                  files: [file],
                  text: shareText
                });
                this.bottomSheetRef.dismiss();
                return;
              } catch (shareError: unknown) {
                if ((shareError as { name?: string }).name === 'AbortError') {
                  // El usuario canceló la acción de compartir - no hacemos nada
                  return;
                }
                // Si hay otro error, continuamos con los métodos alternativos
              }
            }
            
            // En dispositivos móviles, intentamos abrir X/Twitter directamente
            if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
              // Guardamos la imagen
              this.downloadImage(file, 'Guarda esta imagen y súbela a X');
              
              // Intentamos abrir X/Twitter
              setTimeout(() => {
                if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) {
                  window.location.href = 'twitter://';
                } else {
                  window.location.href = 'intent://twitter.com/#Intent;package=com.twitter.android;scheme=https;end';
                }
              }, 1500);
              
              this.bottomSheetRef.dismiss();
              return;
            }
            
            // En desktop, usamos el diálogo de compartir de Twitter/X y descargamos la imagen
            const tweetText = `${this.data.quote}\n\nDescubre más en SoyZen:`;
            const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(window.location.origin)}`;
            window.open(tweetUrl, '_blank', 'width=600,height=400');
            
            this.downloadImage(file, 'Guarda esta imagen y súbela a X');
            this.bottomSheetRef.dismiss();
          } catch (error: unknown) {
            console.error('Error compartiendo en X:', error);
            this.handleSharingError(file, 'X');
          }
          break;
        // ... resto de los casos ...
        
        default:
          // Método genérico para otras plataformas
          this.genericShare(file, shareText, platform);
          break;
      }
    } catch (error) {
      console.error('Error al compartir:', error);
      
      // Mostrar mensaje de error al usuario
      this.snackBar.open('No se pudo compartir la imagen. Intentando alternativa...', 'OK', {
        duration: 3000
      });
      
      this.handleShareError();
    }
  }
  
  // Método para guardar imagen sin mostrar mensajes, con nombre personalizable
  private async saveImageSilently(file: File, customFileName?: string): Promise<void> {
    try {
      // Usar nombre personalizado o generar uno con timestamp
      const fileName = customFileName || `soyzen-motivacion-${Date.now()}.jpg`;
      
      // Crear nuevo blob con el nombre personalizado
      const newFile = new File([file], fileName, { type: file.type });
      
      // Crear y guardar sin UI
      const link = document.createElement('a');
      link.href = URL.createObjectURL(newFile);
      link.download = fileName;
      
      // Añadir al DOM brevemente para mayor compatibilidad
      document.body.appendChild(link);
      link.click();
      
      // Limpiar
      setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
      }, 100);
      
      return Promise.resolve();
    } catch (error) {
      console.error('Error silencioso al guardar imagen:', error);
      return Promise.resolve(); // Continuamos a pesar del error
    }
  }

  // Método para compartir genéricamente con cualquier plataforma
  private genericShare(file: File, shareText: string, platform: string) {
    try {
      // Primero intentamos usar Web Share API si está disponible
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        // Usar setTimeout con 0ms para asegurar que se ejecute en el próximo ciclo de eventos
        setTimeout(async () => {
          try {
            await navigator.share({
              files: [file],
              text: shareText
            });
            console.log(`Compartido exitosamente con Web Share API para ${platform}`);
            this.bottomSheetRef.dismiss();
          } catch (shareError: any) {
            console.error(`Error al compartir con Web Share API para ${platform}:`, shareError);
            
            // Manejar específicamente el error NotAllowedError
            if (shareError.name === 'NotAllowedError') {
              console.warn('Error de permiso en Web Share API, probablemente no se ejecutó como respuesta a un gesto del usuario');
              this.snackBar.open('Por favor, intenta compartir nuevamente haciendo clic en el botón', 'OK', {
                duration: 3000
              });
            } else if ((shareError as { name?: string }).name !== 'AbortError') {
              // Si no es un error de cancelación por el usuario, mostramos alternativa
              this.downloadImage(file, `Guarda esta imagen y súbela a ${platform} manualmente`);
            }
          }
        }, 0);
      } else {
        // Si Web Share API no está disponible, ofrecemos descargar la imagen
        this.downloadImage(file, `Guarda esta imagen y súbela a ${platform} manualmente`);
      }
    } catch (error) {
      console.error(`Error en genericShare para ${platform}:`, error);
      this.handleSharingError(file, platform);
    }
  }
  
  // Método para manejar errores generales de compartir
  private handleShareError() {
    try {
      // Intentamos generar la imagen nuevamente con configuración más simple
      console.log('Intentando generar imagen alternativa...');
      this.generateImage(this.data).then(file => {
        const shareText = `${this.data.quote}\n\nDescubre más en SoyZen: ${window.location.origin}`;
        
        // Fallback a compartir solo texto
        if (navigator.share) {
          console.log('Intentando compartir con Web Share API (fallback)');
          
          // Usar setTimeout para asegurar que se ejecute como respuesta al gesto del usuario
          setTimeout(async () => {
            try {
              // Intentamos compartir tanto la imagen como el texto
              if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({
                  files: [file],
                  text: shareText
                });
                console.log('Compartido exitosamente con Web Share API (fallback)');
              } else {
                // Si no podemos compartir archivos, compartimos solo el texto
                console.log('No se pueden compartir archivos, compartiendo solo texto');
                await navigator.share({
                  text: shareText
                });
                console.log('Texto compartido exitosamente');
              }
              this.bottomSheetRef.dismiss();
            } catch (shareError: any) {
              console.error('Error al usar Web Share API (fallback):', shareError);
              
              // Si es un error de permiso, mostramos mensaje específico
              if (shareError.name === 'NotAllowedError') {
                this.snackBar.open('Por favor, intenta compartir nuevamente haciendo clic en el botón', 'OK', {
                  duration: 3000
                });
              } else {
                this.downloadImage(file, 'No se pudo compartir directamente. Guarda la imagen y compártela manualmente.');
              }
            }
          }, 0);
        } else {
          // Si Web Share API no está disponible, ofrecemos descargar la imagen
          console.log('Web Share API no disponible, ofreciendo descarga manual');
          this.downloadImage(file, 'Guarda esta imagen y compártela manualmente');
        }
      }).catch(fallbackError => {
        console.error('Error en el fallback de compartir:', fallbackError);
        
        // Último recurso: mostrar mensaje y cerrar
        this.snackBar.open('No se pudo compartir la imagen. Por favor, intenta más tarde.', 'OK', {
          duration: 5000
        });
        
        this.bottomSheetRef.dismiss();
      });
    } catch (error) {
      console.error('Error crítico en handleShareError:', error);
      this.snackBar.open('Error al compartir. Por favor, intenta más tarde.', 'OK', {
        duration: 3000
      });
      this.bottomSheetRef.dismiss();
    }
  }

  // Método auxiliar para manejar errores de compartir
  private handleSharingError(file: File, platform: string) {
    console.log(`Manejando error de compartir con ${platform}`);
    this.snackBar.open(`No se pudo compartir directamente con ${platform}`, 'OK', {
          duration: 3000
        });
    
    this.downloadImage(file, `Guarda esta imagen y súbela a ${platform} manualmente`);
  }

  copyLink() {
    const url = `${window.location.origin}/motivacion-diaria`;
    navigator.clipboard.writeText(url);
    // Opcional: Mostrar feedback de copiado
    this.bottomSheetRef.dismiss();
  }

  // Método para dibujar un fondo como respaldo
  private async drawFallbackBackground(ctx: CanvasRenderingContext2D, width: number, height: number): Promise<void> {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#1a2a5a');
    gradient.addColorStop(1, '#0a1a3a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  private async downloadImage(file: File, message: string): Promise<void> {
    try {
      // Crear un enlace de descarga
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = 'soyzen-motivacion.jpg';
      
      // Añadir al DOM, hacer clic y eliminar
      document.body.appendChild(link);
      link.click();
      
      // Limpiar después de la descarga
      setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
      }, 100);
      
      // Mostrar mensaje de éxito
      this.snackBar.open(message, 'OK', {
        duration: 3000
      });
    } catch (error) {
      console.error('Error al descargar la imagen:', error);
      this.snackBar.open('No se pudo descargar la imagen', 'OK', {
        duration: 3000
      });
    }
  }

  async createAndDownloadForInstagram() {
    // Mostrar en consola los datos recibidos
    console.log('Datos para Instagram:', this.data);
    
    try {
      // Importar html2canvas
      const html2canvasModule = await import('html2canvas');
      const html2canvas = html2canvasModule.default;
      
      // Obtener la URL de la imagen de fondo y la cita
      const backgroundImage = this.data.backgroundImage;
      const quote = this.data.quote;
      
      // Mostrar indicador de carga
      this.snackBar.open('Preparando imagen...', '', {
        duration: 2000
      });
      
      // Verificar si es una imagen de soyzen.com
      const isSoyzenImage = backgroundImage.includes('soyzen.com');
      console.log('Es imagen de Soyzen:', isSoyzenImage);
      
      // Convertir la imagen externa a una imagen data URI para evitar problemas de CORS
      let safeBackgroundImage = '';
      try {
        if (isSoyzenImage) {
          // Para imágenes de soyzen.com, intentamos primero con un endpoint específico
          safeBackgroundImage = await this.handleSoyzenImage(backgroundImage);
        } else {
          // Para otras imágenes, usamos el método general
          safeBackgroundImage = await this.convertImageToDataURI(backgroundImage);
        }
        console.log('Imagen convertida a formato seguro');
      } catch (error) {
        console.error('Error al convertir imagen:', error);
        // Si falla, intentamos usar un proxy CORS como fallback
        safeBackgroundImage = await this.getImageThroughProxy(backgroundImage);
      }
      
      // Crear un elemento HTML temporal para renderizar la imagen
      const tempDiv = document.createElement('div');
      tempDiv.className = 'preview-image-container';
      
      // Aplicar estilos al contenedor
      tempDiv.style.position = 'fixed';
      tempDiv.style.top = '-9999px';
      tempDiv.style.left = '-9999px';
      tempDiv.style.width = '1080px'; // Tamaño óptimo para Instagram
      tempDiv.style.height = '1350px'; // Relación de aspecto 4:5 para Instagram
      
      // Crear un canvas para dibujar manualmente (enfoque alternativo a html2canvas)
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        throw new Error('No se pudo obtener el contexto del canvas');
      }
      
      // Dibujar manualmente todos los elementos en el canvas
      // 1. Primero dibujamos la imagen de fondo
      try {
        const bgImg = await this.loadImagePromise(safeBackgroundImage);
        ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
        console.log('Imagen de fondo dibujada correctamente');
      } catch (error) {
        console.error('Error al dibujar imagen de fondo:', error);
        // Si falla, dibujamos un fondo de respaldo
        await this.drawFallbackBackground(ctx, canvas.width, canvas.height);
        console.log('Usando fondo de respaldo');
      }
      
      // 2. Dibujar el gradiente
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, 'rgba(0, 0, 0, 0.0)');
      gradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.8)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // 3. Cargar y dibujar el logo
      try {
        // Intentar cargar el logo desde assets
        const logoImg = await this.loadImagePromise('assets/images/logoSZWhite.svg');
        const logoWidth = 146;
        const logoHeight = 32;
        const logoX = (canvas.width - logoWidth) / 2;
        const logoY = canvas.height * 0.3;
        ctx.drawImage(logoImg, logoX, logoY, logoWidth, logoHeight);
      } catch (error) {
        console.error('Error al cargar el logo:', error);
        // Dibujar texto como fallback
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 32px Helvetica';
        ctx.textAlign = 'center';
        ctx.fillText('SOY ZEN', canvas.width / 2, canvas.height * 0.3);
      }
      
      // 4. Dibujar el texto de la cita
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'italic 28px Helvetica';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Dividir el texto en líneas para que quepa bien
      const maxWidth = canvas.width - 100;
      const lines = this.getTextLines(ctx, `"${quote}"`, maxWidth);
      const lineHeight = 36;
      const totalTextHeight = lines.length * lineHeight;
      let textY = canvas.height * 0.6;
      
      // Centrar verticalmente el bloque de texto
      textY = textY - (totalTextHeight / 2) + (lineHeight / 2);
      
      // Dibujar cada línea
      lines.forEach((line, index) => {
        ctx.fillText(line, canvas.width / 2, textY + (index * lineHeight));
      });
      
      console.log('Canvas generado manualmente');
      
      // Convertir el canvas a un archivo
      canvas.toBlob((blob: Blob | null) => {
        if (blob) {
          console.log('Blob generado:', blob.size, 'bytes');
          const file = new File([blob], 'soyzen-instagram.jpg', { type: 'image/jpeg' });
          
          // Descargar la imagen
          this.downloadImage(file, 'Imagen lista para Instagram').then(() => {
            // Cerrar el bottom sheet
            this.bottomSheetRef.dismiss();
          });
        } else {
          throw new Error('No se pudo generar la imagen');
        }
      }, 'image/jpeg', 0.95);
      
    } catch (error) {
      console.error('Error al crear imagen para Instagram:', error);
      this.snackBar.open('No se pudo crear la imagen para Instagram', 'OK', {
        duration: 3000
      });
    }
  }
  
  // Función específica para manejar imágenes de soyzen.com
  private async handleSoyzenImage(url: string): Promise<string> {
    console.log('Manejando imagen de Soyzen:', url);
    
    // Intentar diferentes métodos para obtener la imagen
    const methods = [
      // Método 1: Usar un endpoint de proxy en el mismo dominio
      async () => {
        const apiProxyUrl = `/api/proxy-image?url=${encodeURIComponent(url)}`;
        console.log('Intentando con proxy interno:', apiProxyUrl);
        
        const response = await fetch(apiProxyUrl);
        if (!response.ok) throw new Error(`Error en proxy interno: ${response.status}`);
        
        const blob = await response.blob();
        return URL.createObjectURL(blob);
      },
      
      // Método 2: Usar fetch con credentials
      async () => {
        console.log('Intentando con fetch y credentials');
        const response = await fetch(url, {
          credentials: 'include',
          mode: 'cors',
          headers: {
            'X-Requested-With': 'XMLHttpRequest'
          }
        });
        
        if (!response.ok) throw new Error(`Error en fetch con credentials: ${response.status}`);
        
        const blob = await response.blob();
        return URL.createObjectURL(blob);
      },
      
      // Método 3: Usar XMLHttpRequest con withCredentials
      async () => {
        console.log('Intentando con XMLHttpRequest');
        return new Promise<string>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open('GET', url, true);
          xhr.responseType = 'blob';
          xhr.withCredentials = true;
          
          xhr.onload = () => {
            if (xhr.status === 200) {
              const blob = xhr.response;
              resolve(URL.createObjectURL(blob));
            } else {
              reject(new Error(`Error en XMLHttpRequest: ${xhr.status}`));
            }
          };
          
          xhr.onerror = () => {
            reject(new Error('Error en XMLHttpRequest'));
          };
          
          xhr.send();
        });
      },
      
      // Método 4: Usar un proxy CORS externo específico para soyzen
      async () => {
        console.log('Intentando con proxy CORS externo específico');
        // Este es un proxy CORS específico para soyzen que deberías configurar
        const corsProxy = 'https://front-dev.soyzen.com/api/proxy-image?url=';
        const proxyUrl = corsProxy + encodeURIComponent(url);
        
        const response = await fetch(proxyUrl);
        if (!response.ok) throw new Error(`Error en proxy externo: ${response.status}`);
        
        const blob = await response.blob();
        return URL.createObjectURL(blob);
      }
    ];
    
    // Intentar cada método en secuencia
    for (const method of methods) {
      try {
        return await method();
      } catch (error) {
        console.error('Método falló:', error);
        // Continuar con el siguiente método
      }
    }
    
    // Si todos los métodos fallan, crear una imagen de fallback
    console.warn('Todos los métodos fallaron, usando imagen de fallback');
    return this.createFallbackImage();
  }
  
  // Función para convertir una imagen externa a data URI
  private async convertImageToDataURI(url: string): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      // Si ya es una data URI, la devolvemos directamente
      if (url.startsWith('data:')) {
        resolve(url);
        return;
      }
      
      // Para imágenes de soyzen.com, intentamos un enfoque diferente
      if (url.includes('soyzen.com')) {
        this.fetchImageWithNoCors(url)
          .then(dataUrl => resolve(dataUrl))
          .catch(error => {
            console.error('Error al obtener imagen con no-cors:', error);
            reject(error);
          });
        return;
      }
      
      // Crear un canvas temporal para la conversión
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('No se pudo obtener el contexto del canvas'));
        return;
      }
      
      // Cargar la imagen
      const img = new Image();
      img.crossOrigin = 'anonymous'; // Intentar cargar con CORS
      
      // Manejar errores de carga
      img.onerror = () => {
        reject(new Error(`No se pudo cargar la imagen: ${url}`));
      };
      
      // Cuando la imagen se carga, convertirla a data URI
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        
        try {
          // Convertir a data URI
          const dataURI = canvas.toDataURL('image/jpeg');
          resolve(dataURI);
        } catch (e) {
          reject(new Error('Error al convertir a data URI: ' + e));
        }
      };
      
      // Añadir un timestamp para evitar caché
      const cacheBuster = `?cache=${Date.now()}`;
      img.src = url + cacheBuster;
      
      // Timeout para evitar esperas infinitas
      setTimeout(() => {
        reject(new Error('Timeout al cargar la imagen'));
      }, 10000);
    });
  }
  
  // Función específica para obtener imágenes de soyzen.com usando no-cors
  private async fetchImageWithNoCors(url: string): Promise<string> {
    try {
      // Primero intentamos con fetch y modo no-cors
      const response = await fetch(url, {
        mode: 'no-cors',
        cache: 'no-cache'
      });
      
      // Nota: con modo no-cors, no podemos acceder al contenido directamente
      // Así que usamos un enfoque alternativo
      
      // Intentar con XMLHttpRequest que a veces funciona mejor en estos casos
      return new Promise<string>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.responseType = 'blob';
        xhr.onload = () => {
          if (xhr.status === 200) {
            const reader = new FileReader();
            reader.onloadend = () => {
              resolve(reader.result as string);
            };
            reader.readAsDataURL(xhr.response);
          } else {
            reject(new Error(`Error al cargar la imagen: ${xhr.status}`));
          }
        };
        xhr.onerror = () => {
          // Si falla, intentamos con un iframe como último recurso
          this.getImageWithIframe(url)
            .then(dataUrl => resolve(dataUrl))
            .catch(error => reject(error));
        };
        xhr.open('GET', url);
        xhr.send();
      });
    } catch (error) {
      console.error('Error en fetchImageWithNoCors:', error);
      
      // Si todo falla, intentamos con un proxy específico para soyzen
      // Este es un enfoque que requiere configuración en el servidor
      const proxyUrl = `https://front-dev.soyzen.com/api/proxy-image?url=${encodeURIComponent(url)}`;
      
      try {
        const response = await fetch(proxyUrl);
        const blob = await response.blob();
        return URL.createObjectURL(blob);
      } catch (proxyError) {
        console.error('Error con proxy específico:', proxyError);
        
        // Como último recurso, generamos una imagen de fallback
        return this.createFallbackImage();
      }
    }
  }
  
  // Método para intentar obtener una imagen usando un iframe (técnica avanzada)
  private getImageWithIframe(url: string): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      // Crear un iframe invisible
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      document.body.appendChild(iframe);
      
      // Establecer un timeout
      const timeoutId = setTimeout(() => {
        document.body.removeChild(iframe);
        reject(new Error('Timeout al cargar la imagen con iframe'));
      }, 5000);
      
      // Cuando el iframe se carga, intentamos acceder a la imagen
      iframe.onload = () => {
        try {
          // Crear un canvas en el iframe
          const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
          if (!iframeDoc) {
            throw new Error('No se pudo acceder al documento del iframe');
          }
          
          // Crear un elemento de imagen en el iframe
          const img = iframeDoc.createElement('img');
          img.onload = () => {
            try {
              // Crear un canvas y dibujar la imagen
              const canvas = document.createElement('canvas');
              canvas.width = img.width || 1080;
              canvas.height = img.height || 1350;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                const dataUrl = canvas.toDataURL('image/jpeg');
                
                // Limpiar
                clearTimeout(timeoutId);
                document.body.removeChild(iframe);
                
                resolve(dataUrl);
              } else {
                throw new Error('No se pudo obtener el contexto del canvas');
              }
            } catch (e) {
              reject(e);
            }
          };
          
          img.onerror = () => {
            clearTimeout(timeoutId);
            document.body.removeChild(iframe);
            reject(new Error('Error al cargar la imagen en el iframe'));
          };
          
          // Intentar cargar la imagen
          img.src = url;
          iframeDoc.body.appendChild(img);
          
        } catch (e) {
          clearTimeout(timeoutId);
          document.body.removeChild(iframe);
          reject(e);
        }
      };
      
      iframe.onerror = () => {
        clearTimeout(timeoutId);
        document.body.removeChild(iframe);
        reject(new Error('Error al cargar el iframe'));
      };
      
      // Cargar una página en blanco en el iframe
      const iframeContent = `
        <!DOCTYPE html>
        <html>
        <head><title>Image Proxy</title></head>
        <body></body>
        </html>
      `;
      
      // Escribir el contenido en el iframe
      iframe.srcdoc = iframeContent;
    });
  }
  
  // Función para obtener una imagen a través de un proxy CORS
  private async getImageThroughProxy(url: string): Promise<string> {
    // Para imágenes de soyzen.com, intentamos primero con un endpoint específico
    if (url.includes('soyzen.com')) {
      try {
        // Verificar si existe un endpoint de proxy en el mismo dominio
        // Este endpoint debería configurarse en el backend para permitir CORS
        const apiProxyUrl = `/api/proxy-image?url=${encodeURIComponent(url)}`;
        console.log('Intentando con proxy interno:', apiProxyUrl);
        
        const response = await fetch(apiProxyUrl);
        if (response.ok) {
          const blob = await response.blob();
          return URL.createObjectURL(blob);
        }
      } catch (error) {
        console.error('Error con proxy interno:', error);
        // Continuar con otros métodos
      }
    }
    
    // Opciones de proxy CORS
    const corsProxies = [
      'https://cors-anywhere.herokuapp.com/',
      'https://api.allorigins.win/raw?url=',
      'https://crossorigin.me/'
    ];
    
    // Intentar con cada proxy hasta que uno funcione
    for (const proxy of corsProxies) {
      try {
        const proxyUrl = proxy + encodeURIComponent(url);
        console.log('Intentando con proxy externo:', proxy);
        
        const response = await fetch(proxyUrl);
        const blob = await response.blob();
        return URL.createObjectURL(blob);
      } catch (error) {
        console.error(`Error con proxy ${proxy}:`, error);
        // Continuar con el siguiente proxy
      }
    }
    
    // Si todos los proxies fallan, intentar con un enfoque de servidor
    try {
      // Intentar con una técnica de "image stealing" (solo para imágenes públicas)
      console.log('Intentando con técnica alternativa');
      return await this.stealImage(url);
    } catch (error) {
      console.error('Error al obtener imagen con técnica alternativa:', error);
      
      // Como último recurso, usamos un color de fondo como fallback
      return this.createFallbackImage();
    }
  }
  
  // Técnica alternativa para "robar" imágenes (solo para imágenes públicas)
  private async stealImage(url: string): Promise<string> {
    // Crear un elemento de imagen temporal
    const img = document.createElement('img');
    img.style.position = 'fixed';
    img.style.left = '-9999px';
    img.style.top = '-9999px';
    
    // Intentar cargar la imagen directamente (puede funcionar para algunas imágenes)
    return new Promise<string>((resolve, reject) => {
      img.onload = () => {
        try {
          // Crear un canvas y dibujar la imagen
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 1080;
          canvas.height = img.naturalHeight || 1350;
          
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            throw new Error('No se pudo obtener el contexto del canvas');
          }
          
          // Dibujar la imagen en el canvas
          ctx.drawImage(img, 0, 0);
          
          // Convertir a data URI
          try {
            const dataURI = canvas.toDataURL('image/jpeg');
            document.body.removeChild(img);
            resolve(dataURI);
          } catch (e) {
            // Si falla la conversión a data URI, probablemente es por CORS
            document.body.removeChild(img);
            reject(new Error('Error al convertir a data URI: ' + e));
          }
        } catch (e) {
          document.body.removeChild(img);
          reject(e);
        }
      };
      
      img.onerror = () => {
        document.body.removeChild(img);
        reject(new Error('Error al cargar la imagen'));
      };
      
      // Añadir la imagen al DOM
      document.body.appendChild(img);
      
      // Intentar cargar la imagen con un referrer que coincida con el dominio de la imagen
      // Esto puede engañar a algunos servidores que verifican el referrer
      const urlParts = new URL(url);
      const origin = urlParts.origin;
      
      // Establecer atributos para intentar evitar restricciones CORS
      img.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
      img.setAttribute('loading', 'eager');
      img.setAttribute('decoding', 'sync');
      
      // Añadir un timestamp para evitar caché
      const cacheBuster = `?cache=${Date.now()}`;
      img.src = url + cacheBuster;
      
      // Timeout para evitar esperas infinitas
      setTimeout(() => {
        if (document.body.contains(img)) {
          document.body.removeChild(img);
        }
        reject(new Error('Timeout al cargar la imagen'));
      }, 5000);
    });
  }
  
  // Crear una imagen de fallback cuando todo lo demás falla
  private createFallbackImage(): string {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      throw new Error('No se pudo obtener el contexto del canvas');
    }
    
    // Crear un gradiente como fondo
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#1a2a5a');
    gradient.addColorStop(1, '#0a1a3a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    return canvas.toDataURL('image/jpeg');
  }
  
  // Función auxiliar para cargar una imagen y asegurarse de que esté completamente cargada
  private loadImagePromise(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      
      // Si es una data URI o un blob URL, no necesitamos crossOrigin
      if (src.startsWith('data:') || src.startsWith('blob:')) {
        img.crossOrigin = null;
      } else {
        img.crossOrigin = 'anonymous'; // Importante para CORS
      }
      
      img.onload = () => {
        resolve(img);
      };
      
      img.onerror = (e) => {
        console.error('Error al cargar la imagen:', src, e);
        reject(new Error(`No se pudo cargar la imagen: ${src}`));
      };
      
      // Añadir un timestamp para evitar caché
      if (!src.startsWith('data:') && !src.startsWith('blob:')) {
        src = `${src}${src.includes('?') ? '&' : '?'}cache=${Date.now()}`;
      }
      
      img.src = src;
      
      // Para imágenes que ya están en caché
      if (img.complete) {
        resolve(img);
      }
    });
  }
  
  // Función para dividir texto en líneas
  private getTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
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