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
      const canvas = document.createElement('canvas');
      canvas.width = 398;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        console.error('No se pudo obtener el contexto del canvas para el fondo');
        this.createMemoryImage().then(resolve);
        return;
      }
      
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
      
      // Añadir círculos decorativos
      this.drawDecorativeCircles(ctx, canvas.width, canvas.height);
      
      // Intentar dibujar el logo en la parte superior
      const logoY = 50;
      if (this.logoImage && this.logoImage.complete && this.logoImage.naturalWidth > 0) {
        console.log('Dibujando logo cargado en el fondo generado');
        this.drawLogoOnCanvas(ctx, canvas.width, logoY);
      } else {
        console.log('Logo no disponible, intentando cargar nuevamente para el fondo generado');
        // Intentar cargar el logo nuevamente
        const logoImg = new Image();
        logoImg.onload = () => {
          console.log('Logo cargado exitosamente para el fondo generado');
          this.logoImage = logoImg;
          this.drawLogoOnCanvas(ctx, canvas.width, logoY);
          
          // Convertir el canvas a una imagen y resolver
          this.canvasToImage(canvas, resolve);
        };
        logoImg.onerror = () => {
          console.error('Error al cargar el logo para el fondo generado, usando texto como respaldo');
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
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      const img = new Image();
      img.onload = () => {
        console.log('Imagen en memoria creada con éxito');
        resolve(img);
      };
      img.onerror = (error) => {
        console.error('Error al crear la imagen en memoria:', error);
        this.drawFallbackImage(resolve);
      };
      img.src = dataUrl;
    } catch (error) {
      console.error('Error al convertir canvas a imagen:', error);
      this.drawFallbackImage(resolve);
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
    console.log('Generando imagen con datos y logo');
    
    // Intentar cargar la imagen de fondo
    if (data.backgroundImage) {
      console.log('Intentando cargar imagen de fondo desde URL:', data.backgroundImage);
      
      this.loadImage(data.backgroundImage)
        .then(backgroundImg => {
          console.log('Imagen de fondo cargada exitosamente, dimensiones:', backgroundImg.width, 'x', backgroundImg.height);
          this.createImageWithBackground(data, backgroundImg, resolve, reject);
        })
        .catch(error => {
          console.error('Error al cargar la imagen de fondo:', error);
          console.log('Intentando crear fondo basado en el número de imagen');
          
          // Extraer el número de la imagen de la URL
          let imageNumber = '1'; // Valor predeterminado
          try {
            const match = data.backgroundImage.match(/motivacional(\d+)\.jpg/);
            if (match && match[1]) {
              imageNumber = match[1];
              console.log('Número extraído de la URL:', imageNumber);
            }
          } catch (e) {
            console.error('Error al extraer número de imagen:', e);
          }
          
          // Crear fondo basado en el número de imagen
          this.createBackgroundFromUrl(imageNumber)
            .then(backgroundImg => {
              console.log('Fondo generado exitosamente, dimensiones:', backgroundImg.width, 'x', backgroundImg.height);
              this.createImageWithBackground(data, backgroundImg, resolve, reject);
            })
            .catch(error => {
              console.error('Error al generar fondo:', error);
              console.log('Usando imagen en memoria como último recurso');
              
              // Usar imagen en memoria como último recurso
              this.createMemoryImage()
                .then(memoryImg => {
                  console.log('Imagen en memoria creada exitosamente, dimensiones:', memoryImg.width, 'x', memoryImg.height);
                  this.createImageWithBackground(data, memoryImg, resolve, reject);
                })
                .catch(finalError => {
                  console.error('Error final al crear imagen:', finalError);
                  reject(finalError);
                });
            });
        });
    } else {
      console.log('No se proporcionó URL de imagen de fondo, creando imagen en memoria');
      
      // No hay URL de imagen de fondo, crear imagen en memoria
      this.createMemoryImage()
        .then(memoryImg => {
          console.log('Imagen en memoria creada exitosamente, dimensiones:', memoryImg.width, 'x', memoryImg.height);
          this.createImageWithBackground(data, memoryImg, resolve, reject);
        })
        .catch(error => {
          console.error('Error al crear imagen en memoria:', error);
          reject(error);
        });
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
    console.log('Creando imagen completamente en memoria como último recurso');
    
    // Crear un canvas pequeño con contenido mínimo
    const canvas = document.createElement('canvas');
    canvas.width = 398;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      reject(new Error('No se pudo obtener el contexto del canvas'));
      return;
    }
    
    // Fondo negro simple
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Texto blanco simple
    ctx.font = 'bold 24px Arial';
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.fillText('SoyZen', canvas.width / 2, canvas.height / 2 - 40);
    ctx.fillText('Motivación', canvas.width / 2, canvas.height / 2);
    
    try {
      // Intentar convertir a Blob directamente
      canvas.toBlob(blob => {
        if (blob) {
          const file = new File([blob], 'soyzen-motivacion.jpg', { type: 'image/jpeg' });
          resolve(file);
        } else {
          reject(new Error('No se pudo crear la imagen'));
        }
      }, 'image/jpeg', 0.9);
    } catch (error) {
      console.error('Error final al crear imagen:', error);
      reject(error);
    }
  }

  private async drawLogoOnCanvas(ctx: CanvasRenderingContext2D, canvasWidth: number, yPosition: number): Promise<void> {
    console.log('Intentando dibujar logo en canvas, logoImage disponible:', !!this.logoImage);
    
    // Si ya tenemos el logo precargado, lo usamos
    if (this.logoImage && this.logoImage.complete) {
      const logoWidth = 150; // Ancho deseado del logo
      const logoHeight = (logoWidth * this.logoImage.height) / this.logoImage.width;
      
      // Centrar el logo horizontalmente
      const xPosition = (canvasWidth - logoWidth) / 2;
      
      console.log('Dibujando logo en posición:', xPosition, yPosition - 30, 'dimensiones:', logoWidth, logoHeight);
      console.log('Estado del logo - completo:', this.logoImage.complete, 'naturalWidth:', this.logoImage.naturalWidth, 'naturalHeight:', this.logoImage.naturalHeight);
      
      // Verificar que el logo tenga dimensiones válidas
      if (this.logoImage.naturalWidth === 0 || this.logoImage.naturalHeight === 0) {
        console.warn('Logo tiene dimensiones inválidas, intentando recargar');
        
        // Cargar el logo directamente
        const reloadLogo = new Image();
        reloadLogo.crossOrigin = "anonymous"; // Añadir crossOrigin
        
        await new Promise<void>((resolveLogoLoad) => {
          reloadLogo.onload = () => {
            console.log('Logo recargado correctamente para dibujar');
            this.logoImage = reloadLogo;
            resolveLogoLoad();
          };
          
          reloadLogo.onerror = () => {
            console.error('Error al recargar el logo para dibujar, usando base64');
            const base64Logo = new Image();
            base64Logo.onload = () => {
              this.logoImage = base64Logo;
              resolveLogoLoad();
            };
            base64Logo.onerror = () => {
              resolveLogoLoad(); // Continuamos incluso si falla
            };
            base64Logo.src = this.logoBase64;
          };
          
          // Usar la ruta correcta para el logo
          reloadLogo.src = 'assets/images/logoSZWhite.svg';
        });
      }
      
      // Dibujar el logo
      try {
        // Verificar si el logo es seguro para el canvas
        const isLogoSafe = this.isImageSafeForCanvas(this.logoImage);
        
        if (isLogoSafe) {
          // Añadir un fondo semi-transparente para el logo para mejorar visibilidad
          ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
          ctx.fillRect(xPosition - 15, yPosition - 40, logoWidth + 30, logoHeight + 20);
          
          // Dibujar el logo
          ctx.drawImage(this.logoImage, xPosition, yPosition - 30, logoWidth, logoHeight);
          console.log('Logo dibujado exitosamente en el canvas');
          
          // Añadir una línea decorativa debajo del logo
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(xPosition, yPosition + logoHeight - 20);
          ctx.lineTo(xPosition + logoWidth, yPosition + logoHeight - 20);
          ctx.stroke();
        } else {
          console.warn('El logo no es seguro para el canvas, usando texto como respaldo');
          this.drawTextLogo(ctx, canvasWidth, yPosition);
        }
      } catch (error) {
        console.error('Error al dibujar el logo en el canvas:', error);
        // Intentar dibujar manualmente un SVG básico del logo
        this.drawSvgLogoManually(ctx, xPosition, yPosition - 30, logoWidth, logoHeight);
      }
    } else {
      console.warn('Logo no disponible o no completamente cargado, dibujando texto como respaldo');
      // Si no se pudo cargar el logo, dibujar texto como respaldo
      this.drawTextLogo(ctx, canvasWidth, yPosition);
    }
  }
  
  // Método para dibujar manualmente un SVG del logo como respaldo
  private drawSvgLogoManually(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number): void {
    console.log('Dibujando SVG del logo manualmente como respaldo');
    
    // Guardar estado actual del contexto
    ctx.save();
    
    // Añadir un fondo oscuro para mejorar visibilidad
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(x - 15, y - 10, width + 30, height + 20);
    
    // Crear un rectángulo blanco con bordes redondeados para el logo
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.moveTo(x + 10, y);
    ctx.lineTo(x + width - 10, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + 10);
    ctx.lineTo(x + width, y + height - 10);
    ctx.quadraticCurveTo(x + width, y + height, x + width - 10, y + height);
    ctx.lineTo(x + 10, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - 10);
    ctx.lineTo(x, y + 10);
    ctx.quadraticCurveTo(x, y, x + 10, y);
    ctx.closePath();
    ctx.fill();
    
    // Dibujar el texto "SoyZen" en color azul oscuro
    ctx.fillStyle = '#1a2a5a';
    ctx.font = 'bold 32px Helvetica, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SoyZen', x + width/2, y + height/2);
    
    // Añadir una línea decorativa debajo del logo
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + height + 5);
    ctx.lineTo(x + width, y + height + 5);
    ctx.stroke();
    
    // Restaurar el estado del contexto
    ctx.restore();
    
    console.log('Logo SVG dibujado manualmente como respaldo');
  }
  
  // Método de respaldo para dibujar el logo como texto
  private drawTextLogo(ctx: CanvasRenderingContext2D, canvasWidth: number, yPosition: number): void {
    console.log('Dibujando logo como texto (último recurso)');
    
    // Añadir un fondo oscuro para mejorar visibilidad
    const logoWidth = 160;
    const logoHeight = 50;
    const xPosition = (canvasWidth - logoWidth) / 2;
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(xPosition - 15, yPosition - 30, logoWidth + 30, logoHeight + 10);
    
    // Dibujar el texto "SoyZen" con estilo mejorado
    ctx.font = 'bold 36px Arial, Helvetica, sans-serif';
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Añadir sombra al texto para mejorar legibilidad
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    
    // Dibujar el texto
    ctx.fillText('SoyZen', canvasWidth / 2, yPosition);
    
    // Quitar sombra
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    
    // Añadir una línea decorativa debajo del logo
    ctx.beginPath();
    ctx.moveTo(xPosition, yPosition + 20);
    ctx.lineTo(xPosition + logoWidth, yPosition + 20);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 3;
    ctx.stroke();
    
    console.log('Logo dibujado como texto exitosamente');
  }
  
  // Método para verificar si una imagen es segura para el canvas
  private isImageSafeForCanvas(img: HTMLImageElement): boolean {
    try {
      // Crear un canvas pequeño para probar
      const testCanvas = document.createElement('canvas');
      testCanvas.width = 1;
      testCanvas.height = 1;
      const testCtx = testCanvas.getContext('2d');
      
      if (!testCtx) {
        console.error('No se pudo obtener el contexto del canvas de prueba');
        return false;
      }
      
      // Intentar dibujar la imagen en el canvas de prueba
      testCtx.drawImage(img, 0, 0, 1, 1);
      
      // Intentar obtener los datos del canvas
      testCanvas.toDataURL();
      
      console.log('La imagen es segura para el canvas');
      return true;
    } catch (error) {
      console.error('La imagen no es segura para el canvas:', error);
      return false;
    }
  }
  
  // Método para dibujar el texto de la cita
  private drawQuoteText(ctx: CanvasRenderingContext2D, canvasWidth: number, canvasHeight: number, text: string): void {
    console.log('Dibujando texto de la cita en el canvas');
    
    // Guardar el estado actual del contexto
    ctx.save();
    
    // Configurar el estilo del texto
    ctx.font = 'italic 24px Helvetica, Arial, sans-serif';
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Añadir sombra al texto para mejorar legibilidad
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    
    // Calcular la posición vertical del texto (centrado)
    const textY = canvasHeight / 2 + 20;
    
    // Dividir el texto en líneas
    const maxWidth = canvasWidth - 60;
    const lines = this.getLines(ctx, text, maxWidth);
    
    // Dibujar cada línea de texto
    const lineHeight = 30;
    const totalTextHeight = lines.length * lineHeight;
    const startY = textY - totalTextHeight / 2;
    
    lines.forEach((line, index) => {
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
            // En dispositivos móviles, intentamos abrir Instagram directamente
            if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
              console.log('Dispositivo móvil detectado, intentando compartir con Instagram');
              
              // Primero intentamos usar Web Share API si está disponible
              if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                try {
                  console.log('Web Share API disponible, intentando compartir archivo');
                  
                  // Usar setTimeout con 0ms para asegurar que se ejecute en el próximo ciclo de eventos
                  // Esto ayuda a que la acción se considere como respuesta directa al clic del usuario
                  setTimeout(async () => {
                    try {
                      await navigator.share({
                        files: [file]
                      });
                      console.log('Compartido exitosamente con Web Share API');
                      this.bottomSheetRef.dismiss();
                    } catch (shareError: any) {
                      console.error('Error al compartir con Web Share API:', shareError);
                      
                      // Manejar específicamente el error NotAllowedError
                      if (shareError.name === 'NotAllowedError') {
                        console.warn('Error de permiso en Web Share API, probablemente no se ejecutó como respuesta a un gesto del usuario');
                        this.snackBar.open('Por favor, intenta compartir nuevamente haciendo clic en el botón', 'OK', {
                          duration: 3000
                        });
                      }
                      
                      // Continuamos con otros métodos si falla
                      this.fallbackToInstagramShare(file);
                    }
                  }, 0);
                  
                  return; // Salimos para evitar ejecutar el código siguiente inmediatamente
                } catch (error) {
                  console.error('Error al preparar Web Share API:', error);
                  // Continuamos con otros métodos si falla
                }
              }
              
              this.fallbackToInstagramShare(file);
            } else {
              // En desktop, mostramos instrucciones para guardar y compartir manualmente
              console.log('Desktop detectado, mostrando instrucciones para compartir manualmente');
              this.downloadImage(file, 'Guarda esta imagen y súbela a Instagram');
            }
          } catch (error) {
            console.error('Error al compartir con Instagram:', error);
            this.handleSharingError(file, 'Instagram');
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
  
  // Método para manejar el fallback a Instagram
  private fallbackToInstagramShare(file: File) {
    // Si Web Share API no está disponible o falló, intentamos abrir Instagram directamente
    console.log('Intentando abrir Instagram directamente');
    
    // Crear una URL de datos para la imagen
    const reader = new FileReader();
    reader.readAsDataURL(file);
    
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      
      // Intentar abrir Instagram
      const instagramUrl = `instagram://library?AssetPath=${encodeURIComponent(dataUrl)}`;
      window.location.href = instagramUrl;
      
      // Cerrar el bottom sheet después de un breve retraso
      setTimeout(() => {
        this.bottomSheetRef.dismiss();
      }, 1000);
    };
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
} 