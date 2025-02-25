import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatBottomSheetRef, MAT_BOTTOM_SHEET_DATA } from '@angular/material/bottom-sheet';
import html2canvas from 'html2canvas';
import { environment } from '../../../../../environments/environment';
import { HttpClient } from '@angular/common/http';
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
  // Imagen de respaldo en base64 (gradiente azul simple)
  private readonly FALLBACK_IMAGE_BASE64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  
  constructor(
    private bottomSheetRef: MatBottomSheetRef<ShareMobileSheetComponent>,
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: { quote: string, backgroundImage: string },
    private http: HttpClient,
    private snackBar: MatSnackBar
  ) {}

  private async loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      
      // Configurar manejo de errores
      img.onerror = (e) => {
        console.error(`Error al cargar imagen desde ${url}:`, e);
        reject(new Error(`No se pudo cargar la imagen desde ${url}`));
      };
      
      // Configurar evento de carga exitosa
      img.onload = () => {
        console.log(`Imagen cargada exitosamente desde ${url}`);
        resolve(img);
      };
      
      // Configurar crossOrigin para todas las imágenes para evitar problemas CORS
      img.crossOrigin = 'anonymous';
      
      // Agregar timestamp para evitar caché
      const urlWithCache = url.includes('?') 
        ? `${url}&_t=${new Date().getTime()}` 
        : `${url}?_t=${new Date().getTime()}`;
      
      // Iniciar la carga de la imagen
      img.src = urlWithCache;
      
      // Establecer un timeout para la carga de la imagen
      setTimeout(() => {
        if (!img.complete) {
          console.warn(`Timeout al cargar imagen desde ${url}`);
          reject(new Error('Timeout al cargar la imagen'));
        }
      }, 5000); // 5 segundos de timeout
    });
  }

  async generateImage(): Promise<File> {
    // Mostrar indicador de carga
    const loadingSnackBarRef = this.snackBar.open('Generando imagen...', '', {
      duration: 0,
      panelClass: ['loading-snackbar']
    });

    try {
      // Detectar si estamos en un dispositivo móvil
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      console.log('Dispositivo móvil detectado:', isMobile);
      
      // Ajustar tamaño del canvas a 398px x 480px como solicitado
      const canvasWidth = 398;
      const canvasHeight = 480;

      console.log('Iniciando generación de imagen con dimensiones:', canvasWidth, 'x', canvasHeight);
      
      // Crear canvas y contexto
      const canvas = document.createElement('canvas');
      canvas.width = canvasWidth;
      canvas.height = canvasHeight;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('No se pudo obtener el contexto del canvas');
      }
      
      // Dibujar fondo negro como base (será reemplazado por la imagen si se carga correctamente)
      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Cargar y dibujar la imagen de fondo
      try {
        console.log('Cargando imagen de fondo...');
        // Usar la imagen de fondo proporcionada en los datos
        let backgroundUrl = this.data.backgroundImage;
        let backgroundImage: HTMLImageElement;
        
        // Verificar si la URL es válida
        if (!backgroundUrl || backgroundUrl.trim() === '') {
          console.warn('URL de fondo vacía o inválida, usando imagen de respaldo');
          // Usar una imagen de respaldo predefinida
          backgroundUrl = 'assets/images/backgrounds/default-background.jpg';
        }
        
        try {
          console.log('Intentando cargar imagen de fondo desde:', backgroundUrl);
          
          // Si es una URL relativa, convertirla a absoluta
          if (backgroundUrl.startsWith('assets/')) {
            const baseUrl = window.location.origin;
            backgroundUrl = `${baseUrl}/${backgroundUrl}`;
            console.log('URL convertida a absoluta:', backgroundUrl);
          }
          
          // Intentar cargar la imagen con timeout
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 5000);
          
          try {
            // Crear una imagen y esperar a que cargue
            backgroundImage = await this.loadImage(backgroundUrl);
            clearTimeout(timeoutId);
            console.log('Imagen de fondo cargada correctamente');
          } catch (loadError) {
            clearTimeout(timeoutId);
            console.error('Error al cargar imagen de fondo:', loadError);
            throw loadError;
          }
        } catch (backgroundError) {
          console.warn('Error al cargar imagen de fondo, usando imagen base64 de respaldo:', backgroundError);
          
          // Usar la imagen base64 de respaldo
          backgroundImage = new Image();
          backgroundImage.src = this.FALLBACK_IMAGE_BASE64;
          
          // Esperar a que la imagen base64 cargue
          await new Promise<void>((resolve) => {
            backgroundImage.onload = () => resolve();
            // Si incluso la imagen base64 falla, continuamos de todos modos
            backgroundImage.onerror = () => {
              console.error('Error al cargar imagen base64 de respaldo');
              resolve();
            };
          });
          
          console.log('Usando imagen base64 como fondo');
        }
        
        // Calcular dimensiones para cubrir todo el canvas manteniendo la proporción
        const scale = Math.max(
          canvas.width / backgroundImage.width,
          canvas.height / backgroundImage.height
        );
        
        const scaledWidth = backgroundImage.width * scale;
        const scaledHeight = backgroundImage.height * scale;
        
        // Centrar la imagen
        const x = (canvas.width - scaledWidth) / 2;
        const y = (canvas.height - scaledHeight) / 2;
        
        // Dibujar la imagen de fondo
        ctx.drawImage(backgroundImage, x, y, scaledWidth, scaledHeight);
        console.log('Imagen de fondo dibujada en el canvas');
      } catch (error) {
        console.error('Error fatal al procesar imagen de fondo:', error);
        // Continuamos con el fondo negro si hay error
      }

      // Dibujar gradiente para mejorar legibilidad del texto
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, 'rgba(0, 0, 0, 0.2)');
      gradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.8)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Intentar cargar el logo desde assets
      try {
        console.log('Cargando logo desde assets...');
        const logoImage = new Image();
        logoImage.src = 'assets/images/logoSZWhite.svg';
        
        // Esperar a que el logo cargue
        await new Promise<void>((resolve, reject) => {
          logoImage.onload = () => resolve();
          logoImage.onerror = () => {
            console.error('Error al cargar el logo');
            resolve(); // Continuamos aunque falle
          };
        });
        
        // Dibujar logo si se cargó correctamente
        if (logoImage.complete && logoImage.naturalWidth !== 0) {
          const logoWidth = Math.round(canvas.width * 0.17);
          const logoHeight = Math.round(canvas.height * 0.037);
          const logoX = (canvas.width - logoWidth) / 2;
          const logoY = canvas.height * 0.3;
          
          ctx.drawImage(logoImage, logoX, logoY, logoWidth, logoHeight);
        } else {
          throw new Error('Logo no cargado correctamente');
        }
      } catch (error) {
        console.error('Error al cargar logo, usando texto:', error);
        // Dibujar texto "SoyZen" como respaldo
        ctx.fillStyle = 'white';
        ctx.font = 'bold 30px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('SoyZen', canvas.width / 2, canvas.height * 0.3 + 20);
      }

      // Configurar texto
      ctx.fillStyle = 'white';
      const fontSize = Math.round(canvas.height * 0.033);
      ctx.font = `italic ${fontSize}px Helvetica`;
      ctx.textAlign = 'center';
      
      // Dibujar texto
      const maxWidth = Math.round(canvas.width * 0.7);
      const text = `"${this.data.quote}"`;
      const words = text.split(' ');
      let line = '';
      let y = canvas.height * 0.6;
      const lineHeight = fontSize * 1.33;

      for (let word of words) {
        const testLine = line + word + ' ';
        const metrics = ctx.measureText(testLine);
        
        if (metrics.width > maxWidth && line !== '') {
          ctx.fillText(line, canvas.width / 2, y);
          line = word + ' ';
          y += lineHeight;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, canvas.width / 2, y);

      console.log('Convirtiendo a blob...');
      
      // Cerrar el indicador de carga
      loadingSnackBarRef.dismiss();
      
      // Convertir a blob con timeout para evitar bloqueos
      try {
        // Usar formato JPEG para móviles (más ligero)
        const format = 'image/jpeg';
        const quality = isMobile ? 0.9 : 0.95; // Aumentar calidad para móviles
        
        const blob = await new Promise<Blob>((resolve, reject) => {
          const timeoutId = setTimeout(() => {
            reject(new Error('Timeout al generar la imagen'));
          }, 10000); // 10 segundos de timeout
          
          canvas.toBlob(
            (blob) => {
              clearTimeout(timeoutId);
              if (blob) resolve(blob);
              else reject(new Error('No se pudo convertir el canvas a blob'));
            },
            format,
            quality
          );
        });
        
        console.log('Imagen generada correctamente');
        
        // Liberar memoria del canvas
        canvas.width = 1;
        canvas.height = 1;
        ctx.clearRect(0, 0, 1, 1);
        
        // Crear el archivo con el formato correcto
        return new File([blob], 'soyzen-motivacion.jpg', { type: format });
      } catch (error) {
        console.error('Error al convertir canvas a blob:', error);
        throw error;
      }
    } catch (error) {
      console.error('Error al generar la imagen:', error);
      
      // Cerrar el indicador de carga si sigue abierto
      loadingSnackBarRef.dismiss();
      
      // Mostrar mensaje de error
      this.snackBar.open('No se pudo generar la imagen. Intente de nuevo.', 'OK', {
        duration: 5000
      });
      
      // Crear una imagen extremadamente simple como último recurso
      try {
        const simpleCanvas = document.createElement('canvas');
        simpleCanvas.width = 400;
        simpleCanvas.height = 400;
        const simpleCtx = simpleCanvas.getContext('2d')!;
        
        simpleCtx.fillStyle = 'black';
        simpleCtx.fillRect(0, 0, 400, 400);
        
        simpleCtx.fillStyle = 'white';
        simpleCtx.font = 'bold 24px Arial';
        simpleCtx.textAlign = 'center';
        simpleCtx.fillText('SoyZen', 200, 150);
        
        const shortQuote = this.data.quote.length > 50 ? 
                          this.data.quote.substring(0, 50) + '...' : 
                          this.data.quote;
        
        simpleCtx.font = 'italic 18px Arial';
        simpleCtx.fillText(`"${shortQuote}"`, 200, 200);
        
        const simpleBlob = await new Promise<Blob>((resolve) => {
          simpleCanvas.toBlob(blob => resolve(blob!), 'image/jpeg', 0.7);
        });
        
        return new File([simpleBlob], 'soyzen-simple.jpg', { type: 'image/jpeg' });
      } catch (e) {
        console.error('Error al crear imagen simple:', e);
        throw error;
      }
    }
  }

  private async downloadImage(file: File): Promise<void> {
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
    } catch (error) {
      console.error('Error al descargar la imagen:', error);
      this.snackBar.open('No se pudo descargar la imagen', 'OK', {
        duration: 3000
      });
    }
  }

  async shareVia(platform: string) {
    try {
      const file = await this.generateImage();
      const shareText = `${this.data.quote}\n\nDescubre más en SoyZen: ${window.location.origin}`;
      
      switch (platform) {
        case 'instagram':
          try {
            // En dispositivos móviles, intentamos abrir Instagram directamente
            if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
              // Primero intentamos usar Web Share API si está disponible
              if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                try {
                  await navigator.share({
                    files: [file]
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
              
              // Para dispositivos iOS
              if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) {
                // Intentamos usar la URL scheme de Instagram para historias
                try {
                  // Primero guardamos la imagen en el dispositivo
                  this.downloadImage(file);
                  
                  // Mostramos instrucciones al usuario
                  this.snackBar.open('Imagen guardada. Abre Instagram y selecciona esta imagen desde tu galería', 'OK', {
                    duration: 8000
                  });
                  
                  // Intentamos abrir Instagram
                  setTimeout(() => {
                    window.location.href = 'instagram://';
                  }, 1500);
                  
                  this.bottomSheetRef.dismiss();
                  return;
                } catch (error) {
                  console.error('Error al abrir Instagram:', error);
                }
              } 
              // Para dispositivos Android
              else if (/Android/i.test(navigator.userAgent)) {
                try {
                  // Guardamos la imagen
                  this.downloadImage(file);
                  
                  // Mostramos instrucciones
                  this.snackBar.open('Imagen guardada. Abre Instagram y selecciona esta imagen desde tu galería', 'OK', {
                    duration: 8000
                  });
                  
                  // Intentamos abrir Instagram
                  setTimeout(() => {
                    window.location.href = 'intent://instagram.com/#Intent;package=com.instagram.android;scheme=https;end';
                  }, 1500);
                  
                  this.bottomSheetRef.dismiss();
                  return;
                } catch (error) {
                  console.error('Error al abrir Instagram en Android:', error);
                }
              }
            }
            
            // Fallback para todos los dispositivos
            this.downloadImage(file);
            this.snackBar.open('Imagen guardada en tu dispositivo. Ábrela desde Instagram para compartir', 'OK', {
              duration: 5000
            });
            this.bottomSheetRef.dismiss();
          } catch (error: unknown) {
            console.error('Error compartiendo en Instagram:', error);
            this.downloadImage(file);
            this.snackBar.open('Imagen descargada. Compártela manualmente en Instagram', 'OK', {
              duration: 5000
            });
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
              this.downloadImage(file);
              
              // Mostramos instrucciones
              this.snackBar.open('Imagen guardada. Abre WhatsApp y comparte la imagen desde tu galería', 'OK', {
                duration: 8000
              });
              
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
            this.downloadImage(file);
            this.snackBar.open('Imagen descargada. Puedes adjuntarla manualmente en WhatsApp', 'OK', {
              duration: 5000
            });
            this.bottomSheetRef.dismiss();
          } catch (error: unknown) {
            console.error('Error compartiendo en WhatsApp:', error);
            this.downloadImage(file);
            this.snackBar.open('Imagen descargada. Compártela manualmente en WhatsApp', 'OK', {
              duration: 5000
            });
            this.bottomSheetRef.dismiss();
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
              this.downloadImage(file);
              
              // Mostramos instrucciones
              this.snackBar.open('Imagen guardada. Abre Facebook y comparte la imagen desde tu galería', 'OK', {
                duration: 8000
              });
              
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
            
            this.downloadImage(file);
            this.snackBar.open('Imagen descargada. Puedes adjuntarla manualmente en Facebook', 'OK', {
              duration: 5000
            });
            this.bottomSheetRef.dismiss();
          } catch (error: unknown) {
            console.error('Error compartiendo en Facebook:', error);
            this.downloadImage(file);
            this.snackBar.open('Imagen descargada. Compártela manualmente en Facebook', 'OK', {
              duration: 5000
            });
            this.bottomSheetRef.dismiss();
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
              this.downloadImage(file);
              
              // Mostramos instrucciones
              this.snackBar.open('Imagen guardada. Abre X y comparte la imagen desde tu galería', 'OK', {
                duration: 8000
              });
              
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
            
            this.downloadImage(file);
            this.snackBar.open('Imagen descargada. Puedes adjuntarla manualmente en X', 'OK', {
              duration: 5000
            });
            this.bottomSheetRef.dismiss();
          } catch (error: unknown) {
            console.error('Error compartiendo en X:', error);
            this.downloadImage(file);
            this.snackBar.open('Imagen descargada. Compártela manualmente en X', 'OK', {
              duration: 5000
            });
            this.bottomSheetRef.dismiss();
          }
          break;
        // ... resto de los casos ...
      }
    } catch (error) {
      console.error('Error al compartir:', error);
      
      try {
        // Intentamos generar la imagen nuevamente
        const file = await this.generateImage();
        const shareText = `${this.data.quote}\n\nDescubre más en SoyZen: ${window.location.origin}`;
        
        // Fallback a compartir solo texto
        if (navigator.share) {
          try {
            // Intentamos compartir tanto la imagen como el texto
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
              await navigator.share({
                files: [file],
                text: shareText
              });
            } else {
              // Si no podemos compartir archivos, compartimos solo el texto
              await navigator.share({
                text: shareText,
                url: window.location.origin
              });
              
              // Y descargamos la imagen para que el usuario pueda compartirla manualmente
              this.downloadImage(file);
              this.snackBar.open('Imagen descargada. Puedes compartirla manualmente.', 'OK', {
                duration: 5000
              });
            }
            this.bottomSheetRef.dismiss();
          } catch (shareError: unknown) {
            if ((shareError as { name?: string }).name !== 'AbortError') {
              // Solo mostramos mensaje de error si no fue una cancelación del usuario
              this.snackBar.open('No se pudo compartir el contenido. Intente nuevamente.', 'Cerrar', {
                duration: 3000,
                horizontalPosition: 'center',
                verticalPosition: 'bottom'
              });
            }
          }
        } else {
          // Si Web Share API no está disponible, descargamos la imagen
          this.downloadImage(file);
          this.snackBar.open('Imagen descargada. Puedes compartirla manualmente.', 'OK', {
            duration: 5000
          });
        }
      } catch (fallbackError) {
        console.error('Error en el fallback:', fallbackError);
        this.snackBar.open('No se pudo generar la imagen. Intente nuevamente.', 'Cerrar', {
          duration: 3000,
          horizontalPosition: 'center',
          verticalPosition: 'bottom'
        });
      }
      
      this.bottomSheetRef.dismiss();
    }
  }

  copyLink() {
    const url = `${window.location.origin}/motivacion-diaria`;
    navigator.clipboard.writeText(url);
    // Opcional: Mostrar feedback de copiado
    this.bottomSheetRef.dismiss();
  }
} 