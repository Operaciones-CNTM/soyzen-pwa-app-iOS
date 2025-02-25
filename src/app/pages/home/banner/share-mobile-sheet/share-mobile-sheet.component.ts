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
    // Precargar el logo
    this.preloadLogo();
  }

  // Precargar el logo para usarlo en la generación de imágenes
  private preloadLogo(): void {
    const logoImg = new Image();
    logoImg.onload = () => {
      console.log('Logo cargado correctamente con dimensiones:', logoImg.width, 'x', logoImg.height);
      this.logoImage = logoImg;
    };
    logoImg.onerror = (err) => {
      console.error('Error al cargar el logo:', err);
      // Intentar con rutas alternativas
      const alternativeLogoImg = new Image();
      alternativeLogoImg.onload = () => {
        console.log('Logo cargado desde ruta alternativa correctamente');
        this.logoImage = alternativeLogoImg;
      };
      alternativeLogoImg.onerror = () => {
        console.error('Error al cargar el logo desde ruta alternativa');
        // Usar el logo en base64 como último recurso
        const base64LogoImg = new Image();
        base64LogoImg.onload = () => {
          console.log('Logo cargado desde base64 correctamente');
          this.logoImage = base64LogoImg;
        };
        base64LogoImg.onerror = () => {
          console.error('Error crítico: No se pudo cargar ninguna versión del logo');
          this.logoImage = null;
        };
        base64LogoImg.src = this.logoBase64;
      };
      // Probar con ruta absoluta
      alternativeLogoImg.src = window.location.origin + '/src/assets/images/logoSZWhite.svg';
    };
    // Primero intentar con ruta relativa
    logoImg.src = 'src/assets/images/logoSZWhite.svg';
    console.log('Intentando cargar logo desde:', logoImg.src);
  }

  private async loadImage(url: string): Promise<HTMLImageElement> {
    console.log('Intentando cargar imagen desde:', url);
    
    // Intentar cargar directamente la imagen original
    try {
      return new Promise((resolve, reject) => {
        const img = new Image();
        
        img.onload = () => {
          console.log('Imagen cargada exitosamente');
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
  
  // Método para crear un fondo basado en la URL proporcionada
  private createBackgroundFromUrl(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve) => {
      console.log('Creando imagen de fondo en memoria basada en:', url);
      
      // Extraer el número de la imagen de fondo para elegir un color apropiado
      let colorBase = '#1a2a5a'; // Color predeterminado
      
      try {
        // Intentar obtener un número del nombre de archivo (ej: motivacional3.jpg)
        const match = url.match(/motivacional(\d+)\.jpg/);
        if (match && match[1]) {
          const num = parseInt(match[1], 10);
          // Generar colores basados en el número de imagen
          switch (num % 6) {
            case 0: colorBase = '#1a2a5a'; break; // azul oscuro
            case 1: colorBase = '#2a4080'; break; // azul medio
            case 2: colorBase = '#3a1a5a'; break; // púrpura
            case 3: colorBase = '#5a1a2a'; break; // rojo oscuro
            case 4: colorBase = '#1a5a3a'; break; // verde oscuro
            case 5: colorBase = '#5a5a1a'; break; // mostaza
          }
        }
      } catch (e) {
        console.log('Error al extraer número de imagen, usando color predeterminado');
      }
      
      // Crear un canvas con un gradiente
      const canvas = document.createElement('canvas');
      canvas.width = 398;
      canvas.height = 480;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Crear un gradiente basado en el color extraído
        const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
        gradient.addColorStop(0, colorBase);
        gradient.addColorStop(1, this.adjustColor(colorBase, -20)); // Color más oscuro para el fondo
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Añadir patrones decorativos (círculos, líneas) según el número
        this.addDecorativeElements(ctx, canvas.width, canvas.height, colorBase);
      }
      
      // Convertir el canvas a una imagen
      const img = new Image();
      img.src = canvas.toDataURL('image/jpeg');
      
      img.onload = () => {
        console.log('Imagen de fondo creada con éxito');
        resolve(img);
      };
    });
  }
  
  // Método para ajustar un color (hacerlo más claro u oscuro)
  private adjustColor(hex: string, amount: number): string {
    let r = parseInt(hex.substring(1, 3), 16);
    let g = parseInt(hex.substring(3, 5), 16);
    let b = parseInt(hex.substring(5, 7), 16);
    
    r = Math.max(0, Math.min(255, r + amount));
    g = Math.max(0, Math.min(255, g + amount));
    b = Math.max(0, Math.min(255, b + amount));
    
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }
  
  // Método para añadir elementos decorativos al fondo
  private addDecorativeElements(ctx: CanvasRenderingContext2D, width: number, height: number, baseColor: string): void {
    // Color complementario para decoraciones
    const complementary = this.getComplementaryColor(baseColor);
    
    // Añadir círculos decorativos
    for (let i = 0; i < 5; i++) {
      const x = Math.random() * width;
      const y = Math.random() * height;
      const radius = 20 + Math.random() * 40;
      
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${parseInt(complementary.substring(1, 3), 16)}, ${parseInt(complementary.substring(3, 5), 16)}, ${parseInt(complementary.substring(5, 7), 16)}, 0.1)`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    
    // Añadir líneas diagonales sutiles
    ctx.beginPath();
    for (let i = 0; i < width; i += 30) {
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 100, height);
    }
    ctx.strokeStyle = `rgba(255, 255, 255, 0.05)`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  
  // Obtener color complementario (opuesto en el círculo cromático)
  private getComplementaryColor(hex: string): string {
    let r = parseInt(hex.substring(1, 3), 16);
    let g = parseInt(hex.substring(3, 5), 16);
    let b = parseInt(hex.substring(5, 7), 16);
    
    // Obtener complementario (255 - valor)
    r = 255 - r;
    g = 255 - g;
    b = 255 - b;
    
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }
  
  // Reemplazamos createMemoryImage con nuestra nueva función
  private createMemoryImage(): Promise<HTMLImageElement> {
    return this.createBackgroundFromUrl('default');
  }

  async generateImage(): Promise<File> {
    return new Promise<File>(async (resolve, reject) => {
      try {
        const loadingSnackBarRef = this.snackBar.open('Generando imagen...', '', {
          duration: 0,
          panelClass: ['loading-snackbar']
        });
        
        // Asegurarse de que el logo esté cargado
        if (!this.logoImage) {
          console.log('Logo no cargado, intentando cargarlo nuevamente');
          await new Promise<void>((resolveLogoLoad) => {
            // Intentar cargar desde base64 directamente como opción más segura
            const reloadLogo = new Image();
            reloadLogo.onload = () => {
              console.log('Logo recargado correctamente desde base64');
              this.logoImage = reloadLogo;
              resolveLogoLoad();
            };
            reloadLogo.onerror = () => {
              console.error('Error crítico: No se pudo cargar el logo desde base64');
              resolveLogoLoad(); // Continuamos incluso si falla
            };
            reloadLogo.src = this.logoBase64;
          });
        }
        
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Tamaño fijo requerido
        canvas.width = 398;
        canvas.height = 480;
        
        if (!ctx) {
          throw new Error('No se pudo obtener el contexto del canvas');
        }
        
        // Dibujar un fondo azul oscuro como base temporal
        ctx.fillStyle = '#1a2a3a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Intentar cargar la imagen de fondo directamente desde data.backgroundImage
        let backgroundImage;
        try {
          console.log('Intentando cargar la imagen de fondo directamente:', this.data.backgroundImage);
          backgroundImage = await this.loadImage(this.data.backgroundImage);
        } catch (error) {
          console.error('Error al cargar la imagen de fondo, usando generada:', error);
          backgroundImage = await this.createBackgroundFromUrl(this.data.backgroundImage);
        }
        
        try {
          // Calcular dimensiones para mantener la proporción y cubrir todo el canvas
          const scale = Math.max(
            canvas.width / backgroundImage.width,
            canvas.height / backgroundImage.height
          );
          
          const scaledWidth = backgroundImage.width * scale;
          const scaledHeight = backgroundImage.height * scale;
          
          // Centrar la imagen
          const x = (canvas.width - scaledWidth) / 2;
          const y = (canvas.height - scaledHeight) / 2;
          
          // Intentar dibujar la imagen de fondo
          try {
            ctx.drawImage(backgroundImage, x, y, scaledWidth, scaledHeight);
          } catch (drawError) {
            console.error('Error al dibujar la imagen de fondo, usando respaldo:', drawError);
            // Si falla el dibujo, crear una imagen de respaldo directamente en el canvas
            await this.drawFallbackBackground(ctx, canvas.width, canvas.height);
          }
          
          // Añadir gradiente semi-transparente para mejorar legibilidad
          const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
          gradient.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
          gradient.addColorStop(1, 'rgba(0, 0, 0, 0.8)');
          ctx.fillStyle = gradient;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          
          // Dibujar el logo de SoyZen en la parte superior
          await this.drawLogoOnCanvas(ctx, canvas.width, 50);
          
          // Dibujar el texto de la cita con Helvetica itálica
          const quote = this.data.quote || 'Vive el momento presente con atención plena';
          
          ctx.font = 'italic 24px Helvetica, Arial, sans-serif';
          ctx.fillStyle = 'white';
          ctx.textAlign = 'center';
          
          // Añadir sombra al texto
          ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetX = 2;
          ctx.shadowOffsetY = 2;
          
          // Función para ajustar el texto a múltiples líneas
          const wrapText = (text: string, maxWidth: number) => {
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
          };
          
          const maxWidth = canvas.width * 0.8;
          const lines = wrapText(quote, maxWidth);
          const lineHeight = 32;
          const startY = canvas.height / 2 - (lines.length - 1) * lineHeight / 2;
          
          lines.forEach((line, index) => {
            ctx.fillText(line, canvas.width / 2, startY + index * lineHeight);
          });
          
          // Quitar sombra
          ctx.shadowColor = 'transparent';
          ctx.shadowBlur = 0;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 0;
          
          // No añadimos www.soyzen.com como solicitado
          
          // Convertir canvas a archivo
          canvas.toBlob((blob) => {
            loadingSnackBarRef.dismiss();
            
            if (blob) {
              const file = new File([blob], 'soyzen-motivacion.jpg', { type: 'image/jpeg' });
              resolve(file);
            } else {
              reject(new Error('No se pudo convertir el canvas a blob'));
            }
          }, 'image/jpeg', 0.9);
          
        } catch (error) {
          console.error('Error al generar la imagen:', error);
          loadingSnackBarRef.dismiss();
          reject(error);
        }
        
      } catch (error) {
        console.error('Error en generateImage:', error);
        reject(error);
      }
    });
  }
  
  // Método para dibujar el logo en el canvas
  private async drawLogoOnCanvas(ctx: CanvasRenderingContext2D, canvasWidth: number, yPosition: number): Promise<void> {
    console.log('Intentando dibujar logo, logoImage disponible:', !!this.logoImage);
    
    // Si ya tenemos el logo precargado, lo usamos
    if (this.logoImage) {
      const logoWidth = 150; // Ancho deseado del logo
      const logoHeight = (logoWidth * this.logoImage.height) / this.logoImage.width;
      
      // Centrar el logo horizontalmente
      const xPosition = (canvasWidth - logoWidth) / 2;
      
      console.log('Dibujando logo en posición:', xPosition, yPosition - 30, 'dimensiones:', logoWidth, logoHeight);
      
      // Dibujar el logo
      try {
        ctx.drawImage(this.logoImage, xPosition, yPosition - 30, logoWidth, logoHeight);
        console.log('Logo dibujado exitosamente');
      } catch (error) {
        console.error('Error al dibujar el logo:', error);
        // Intentar dibujar manualmente un SVG básico del logo
        this.drawSvgLogoManually(ctx, xPosition, yPosition - 30, logoWidth, logoHeight);
      }
    } else {
      console.warn('Logo no disponible, dibujando texto como respaldo');
      // Si no se pudo cargar el logo, dibujar texto como respaldo
      this.drawTextLogo(ctx, canvasWidth, yPosition);
    }
  }
  
  // Método para dibujar manualmente un SVG del logo como respaldo
  private drawSvgLogoManually(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number): void {
    console.log('Dibujando SVG del logo manualmente');
    
    // Guardar estado actual del contexto
    ctx.save();
    
    // Crear un rectángulo blanco con bordes redondeados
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
    ctx.font = 'bold 28px Helvetica, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SoyZen', x + width/2, y + height/2);
    
    // Restaurar el estado del contexto
    ctx.restore();
    
    console.log('Logo SVG dibujado manualmente');
  }
  
  // Método de respaldo para dibujar el logo como texto
  private drawTextLogo(ctx: CanvasRenderingContext2D, canvasWidth: number, yPosition: number): void {
    ctx.font = 'bold 28px Arial';
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.fillText('SoyZen', canvasWidth / 2, yPosition);
    
    // Añadir una línea decorativa debajo del logo
    ctx.beginPath();
    ctx.moveTo(canvasWidth / 2 - 50, yPosition + 10);
    ctx.lineTo(canvasWidth / 2 + 50, yPosition + 10);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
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

  async shareVia(platform: string) {
    try {
      // Mostrar indicador de carga
      const loadingSnackBarRef = this.snackBar.open('Preparando imagen para compartir...', '', {
        duration: 0,
        panelClass: ['loading-snackbar']
      });
      
      console.log(`Iniciando proceso de compartir vía ${platform}...`);
      
      // Generar la imagen primero
      const file = await this.generateImage();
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
      this.generateImage().then(file => {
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
} 