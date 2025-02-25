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
  constructor(
    private bottomSheetRef: MatBottomSheetRef<ShareMobileSheetComponent>,
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: { quote: string, backgroundImage: string },
    private http: HttpClient,
    private snackBar: MatSnackBar
  ) {}

  private async loadImage(url: string): Promise<HTMLImageElement> {
    console.log('Intentando cargar imagen desde:', url);
    
    // Si la URL es de dev-media.soyzen.com, intentamos varios métodos
    if (url.includes('dev-media.soyzen.com')) {
      // Lista de proxies a intentar
      const proxies = [
        // Proxy 1: AllOrigins
        (u: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
        // Proxy 2: CORS Anywhere (requiere registro para uso prolongado)
        (u: string) => `https://cors-anywhere.herokuapp.com/${u}`,
        // Proxy 3: Otro proxy alternativo
        (u: string) => `https://corsproxy.io/?${encodeURIComponent(u)}`
      ];
      
      // Intentar cada proxy secuencialmente
      for (const proxyFn of proxies) {
        try {
          const proxyUrl = proxyFn(url);
          console.log('Intentando con proxy:', proxyUrl);
          
          // Establecer un timeout más corto para cada intento
          const img = await this.loadImageWithTimeout(proxyUrl, 3000, true);
          console.log('Imagen cargada exitosamente con proxy');
          return img;
        } catch (error) {
          console.log('Error con este proxy, intentando siguiente método:', error);
          // Continuar con el siguiente proxy
        }
      }
      
      // Si todos los proxies fallan, intentar cargar directamente con no-cors
      try {
        console.log('Todos los proxies fallaron, intentando cargar directamente con fetch no-cors');
        const img = await this.loadImageWithFetchNoCors(url);
        return img;
      } catch (error) {
        console.log('Error al cargar con fetch no-cors:', error);
      }
      
      // Si todo falla, crear imagen en memoria
      console.log('Todos los métodos fallaron, creando imagen en memoria');
      return this.createMemoryImage();
    }
    
    // Para otras URLs, usamos el método estándar
    return this.loadImageStandard(url);
  }
  
  // Método para cargar imagen con timeout específico
  private loadImageWithTimeout(url: string, timeoutMs: number, setCrossOrigin: boolean = false): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      
      // Configurar timeout
      const timeoutId = setTimeout(() => {
        console.warn(`Timeout al cargar imagen desde ${url}`);
        img.src = ''; // Cancelar la carga
        reject(new Error('Timeout al cargar la imagen'));
      }, timeoutMs);
      
      img.onerror = (e) => {
        clearTimeout(timeoutId);
        console.error(`Error al cargar imagen desde ${url}:`, e);
        reject(new Error(`No se pudo cargar la imagen desde ${url}`));
      };
      
      img.onload = () => {
        clearTimeout(timeoutId);
        console.log(`Imagen cargada exitosamente desde ${url}`);
        resolve(img);
      };
      
      // Establecer crossOrigin si es necesario
      if (setCrossOrigin) {
        img.crossOrigin = 'anonymous';
        console.log('Estableciendo crossOrigin=anonymous para:', url);
      }
      
      // Añadir timestamp para evitar caché
      const urlWithCache = url.includes('?') 
        ? `${url}&_t=${new Date().getTime()}` 
        : `${url}?_t=${new Date().getTime()}`;
      
      img.src = urlWithCache;
    });
  }
  
  // Método para cargar imagen usando fetch con modo no-cors
  private async loadImageWithFetchNoCors(url: string): Promise<HTMLImageElement> {
    console.log('Intentando cargar imagen con fetch no-cors:', url);
    
    // Añadir timestamp para evitar caché
    const urlWithCache = url.includes('?') 
      ? `${url}&_t=${new Date().getTime()}` 
      : `${url}?_t=${new Date().getTime()}`;
    
    try {
      // Usar fetch con modo no-cors
      const response = await fetch(urlWithCache, {
        mode: 'no-cors',
        cache: 'no-cache',
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });
      
      // Crear un objeto URL para la respuesta
      // Nota: con modo no-cors, no podemos acceder al contenido directamente
      // pero podemos crear un blob URL
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      
      // Cargar la imagen desde el blob URL
      return new Promise((resolve, reject) => {
        const img = new Image();
        
        // Las imágenes cargadas desde blob URL son seguras para canvas
        // No necesitan crossOrigin
        
        img.onload = () => {
          console.log('Imagen cargada exitosamente con fetch no-cors');
          // Liberar el objeto URL después de cargar
          URL.revokeObjectURL(objectUrl);
          resolve(img);
        };
        
        img.onerror = (e) => {
          console.error('Error al cargar imagen desde blob URL:', e);
          URL.revokeObjectURL(objectUrl);
          reject(new Error('No se pudo cargar la imagen desde blob URL'));
        };
        
        img.src = objectUrl;
        
        // Timeout para esta carga también
        setTimeout(() => {
          if (!img.complete) {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('Timeout al cargar la imagen desde blob URL'));
          }
        }, 3000);
      });
    } catch (error) {
      console.error('Error en fetch no-cors:', error);
      throw error;
    }
  }
  
  // Método estándar para cargar imágenes
  private loadImageStandard(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      
      // Establecer crossOrigin para todas las imágenes
      img.crossOrigin = 'anonymous';
      console.log('Estableciendo crossOrigin=anonymous para:', url);
      
      img.onerror = (e) => {
        console.error(`Error al cargar imagen desde ${url}:`, e);
        reject(new Error(`No se pudo cargar la imagen desde ${url}`));
      };
      
      img.onload = () => {
        console.log(`Imagen cargada exitosamente desde ${url}`);
        resolve(img);
      };
      
      // Añadir timestamp para evitar caché
      const urlWithCache = url.includes('?') 
        ? `${url}&_t=${new Date().getTime()}` 
        : `${url}?_t=${new Date().getTime()}`;
      
      img.src = urlWithCache;
      
      setTimeout(() => {
        if (!img.complete) {
          console.warn(`Timeout al cargar imagen desde ${url}`);
          reject(new Error('Timeout al cargar la imagen'));
        }
      }, 5000);
    });
  }
  
  // Método para crear una imagen en memoria como respaldo
  private createMemoryImage(): Promise<HTMLImageElement> {
    return new Promise((resolve) => {
      console.log('Creando imagen en memoria como último recurso');
      
      // Crear un canvas con un gradiente
      const canvas = document.createElement('canvas');
      canvas.width = 398;
      canvas.height = 480;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Crear un gradiente azul
        const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
        gradient.addColorStop(0, '#1a2a5a');
        gradient.addColorStop(1, '#0a1a3a');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Añadir el logo de SoyZen
        ctx.font = 'bold 40px Arial';
        ctx.fillStyle = 'white';
        ctx.textAlign = 'center';
        ctx.fillText('SoyZen', canvas.width / 2, canvas.height / 2);
        
        // Añadir un círculo decorativo alrededor del logo
        ctx.beginPath();
        ctx.arc(canvas.width / 2, canvas.height / 2 - 5, 50, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Añadir un segundo círculo decorativo
        ctx.beginPath();
        ctx.arc(canvas.width / 2, canvas.height / 2 - 5, 60, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      
      // Convertir el canvas a una imagen
      const img = new Image();
      img.src = canvas.toDataURL('image/jpeg');
      
      img.onload = () => {
        console.log('Imagen en memoria creada como respaldo');
        resolve(img);
      };
    });
  }

  async generateImage(): Promise<File> {
    return new Promise<File>(async (resolve, reject) => {
      try {
        const loadingSnackBarRef = this.snackBar.open('Generando imagen...', '', {
          duration: 0,
          panelClass: ['loading-snackbar']
        });
        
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
        
        // Cargar y dibujar la imagen de fondo
        try {
          console.log('Cargando imagen de fondo:', this.data.backgroundImage);
          let backgroundImage;
          
          try {
            // Intentar cargar la imagen con nuestros métodos
            backgroundImage = await this.loadImage(this.data.backgroundImage);
          } catch (loadError) {
            console.error('Todos los métodos de carga fallaron, usando imagen de respaldo:', loadError);
            backgroundImage = await this.createMemoryImage();
          }
          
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
          
          try {
            // Verificar si la imagen es segura para el canvas
            let isSafe = true;
            try {
              // Intentar dibujar un pixel para verificar si es segura
              const testCanvas = document.createElement('canvas');
              testCanvas.width = 1;
              testCanvas.height = 1;
              const testCtx = testCanvas.getContext('2d');
              testCtx?.drawImage(backgroundImage, 0, 0, 1, 1);
              testCanvas.toDataURL(); // Esto lanzará error si el canvas está "tainted"
            } catch (e) {
              console.warn('La imagen no es segura para el canvas, usando respaldo:', e);
              isSafe = false;
            }
            
            if (isSafe) {
              // Dibujar la imagen de fondo
              ctx.drawImage(backgroundImage, x, y, scaledWidth, scaledHeight);
            } else {
              // Si la imagen no es segura, usar respaldo
              throw new Error('La imagen no es segura para el canvas');
            }
          } catch (drawError) {
            console.error('Error al dibujar la imagen de fondo:', drawError);
            // Si falla el dibujo, crear una imagen de respaldo directamente en el canvas
            const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
            gradient.addColorStop(0, '#1a2a5a');
            gradient.addColorStop(1, '#0a1a3a');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            // Añadir el logo de SoyZen
            ctx.font = 'bold 40px Arial';
            ctx.fillStyle = 'white';
            ctx.textAlign = 'center';
            ctx.fillText('SoyZen', canvas.width / 2, canvas.height / 3);
          }
          
          // Añadir gradiente semi-transparente para mejorar legibilidad
          const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
          gradient.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
          gradient.addColorStop(1, 'rgba(0, 0, 0, 0.8)');
          ctx.fillStyle = gradient;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          
          // Dibujar el logo de SoyZen en la parte superior
          ctx.font = 'bold 28px Arial';
          ctx.fillStyle = 'white';
          ctx.textAlign = 'center';
          ctx.fillText('SoyZen', canvas.width / 2, 50);
          
          // Añadir una línea decorativa debajo del logo
          ctx.beginPath();
          ctx.moveTo(canvas.width / 2 - 50, 60);
          ctx.lineTo(canvas.width / 2 + 50, 60);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
          ctx.lineWidth = 2;
          ctx.stroke();
          
          // Dibujar el texto de la cita
          const quote = this.data.quote || 'Vive el momento presente con atención plena';
          
          ctx.font = '24px Arial';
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
          
          // Añadir el logo de SoyZen en la parte inferior
          ctx.font = 'bold 20px Arial';
          ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
          ctx.textAlign = 'center';
          ctx.fillText('www.soyzen.com', canvas.width / 2, canvas.height - 30);
          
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
          console.error('Error al cargar la imagen de fondo:', error);
          loadingSnackBarRef.dismiss();
          reject(error);
        }
        
      } catch (error) {
        console.error('Error en generateImage:', error);
        reject(error);
      }
    });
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