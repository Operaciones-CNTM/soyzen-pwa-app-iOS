import { Component, Inject, OnInit } from '@angular/core';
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
export class ShareMobileSheetComponent implements OnInit {
  // Imagen de respaldo en base64 (gradiente azul simple)
  private readonly FALLBACK_IMAGE_BASE64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  
  // Array de imágenes de respaldo locales
  private readonly LOCAL_BACKGROUND_IMAGES = [
    'assets/images/backgrounds/default-background.jpg',
    'assets/images/backgrounds/background1.jpg',
    'assets/images/backgrounds/background2.jpg',
    'assets/images/backgrounds/background3.jpg'
  ];
  
  // Array de imágenes de respaldo verificadas
  private validBackgroundImages: string[] = [];
  
  constructor(
    private bottomSheetRef: MatBottomSheetRef<ShareMobileSheetComponent>,
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: { quote: string, backgroundImage: string },
    private http: HttpClient,
    private snackBar: MatSnackBar
  ) {}

  async ngOnInit() {
    // Verificar las imágenes de respaldo al iniciar
    try {
      console.log('Verificando imágenes de respaldo disponibles...');
      this.validBackgroundImages = await this.verifyLocalBackgroundImages();
      console.log(`Se encontraron ${this.validBackgroundImages.length} imágenes de respaldo válidas`);
      
      // Verificar si la imagen de fondo proporcionada es válida
      if (this.data.backgroundImage && this.data.backgroundImage.includes('dev-media.soyzen.com')) {
        console.log('La imagen de fondo proporcionada es de un servidor con problemas conocidos');
        console.log('Se usará una imagen de respaldo si es necesario');
      }
    } catch (error) {
      console.error('Error al verificar imágenes de respaldo:', error);
    }
  }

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
    return new Promise<File>((resolve, reject) => {
      try {
        // Mostrar indicador de carga
        const loadingSnackBarRef = this.snackBar.open('Generando imagen...', '', {
          duration: 0,
          panelClass: ['loading-snackbar']
        });
        
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Determinar si estamos en un dispositivo móvil
        const isMobile = window.innerWidth <= 768;
        
        // Ajustar el tamaño del canvas según el dispositivo
        canvas.width = isMobile ? 800 : 1200;
        canvas.height = isMobile ? 800 : 630;
        
        if (!ctx) {
          throw new Error('No se pudo obtener el contexto del canvas');
        }
        
        // Dibujar un fondo azul oscuro como base
        ctx.fillStyle = '#1a2a3a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        const loadImage = async (url: string, timeout = 5000): Promise<HTMLImageElement> => {
          return new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            
            // Añadir timestamp para evitar caché
            const urlWithTimestamp = url.includes('?') 
              ? `${url}&t=${new Date().getTime()}` 
              : `${url}?t=${new Date().getTime()}`;
            
            const timeoutId = setTimeout(() => {
              console.warn(`Timeout al cargar la imagen: ${url}`);
              reject(new Error(`Timeout al cargar la imagen: ${url}`));
            }, timeout);
            
            img.onload = () => {
              clearTimeout(timeoutId);
              resolve(img);
            };
            
            img.onerror = (e) => {
              clearTimeout(timeoutId);
              console.error(`Error al cargar la imagen: ${url}`, e);
              reject(new Error(`Error al cargar la imagen: ${url}`));
            };
            
            img.src = urlWithTimestamp;
          });
        };
        
        // Función para obtener una imagen de respaldo local aleatoria
        const getRandomLocalBackgroundUrl = async (): Promise<string> => {
          return await this.getValidBackgroundImage();
        };
        
        // Función para cargar la imagen con reintentos y fallbacks
        const loadBackgroundWithFallback = async (): Promise<HTMLImageElement> => {
          // Obtener la URL original
          let backgroundUrl = this.data.backgroundImage;
          console.log('URL original de la imagen:', backgroundUrl);
          
          // Si la URL es de dev-media.soyzen.com, intentar usar una imagen local primero
          if (backgroundUrl && backgroundUrl.includes('dev-media.soyzen.com')) {
            console.log('La URL es de dev-media.soyzen.com, que tiene problemas conocidos de CORS');
            
            try {
              // Intentar cargar una imagen local válida
              console.log('Intentando cargar una imagen local como alternativa');
              const localImageUrl = await this.getValidBackgroundImage();
              console.log('Usando imagen local:', localImageUrl);
              
              const localImg = new Image();
              localImg.crossOrigin = 'anonymous';
              
              return await new Promise<HTMLImageElement>((resolve, reject) => {
                const timeoutId = setTimeout(() => {
                  console.warn(`Timeout al cargar la imagen local: ${localImageUrl}`);
                  reject(new Error('Timeout al cargar imagen local'));
                }, 3000);
                
                localImg.onload = () => {
                  clearTimeout(timeoutId);
                  console.log('Imagen local cargada exitosamente');
                  resolve(localImg);
                };
                
                localImg.onerror = () => {
                  clearTimeout(timeoutId);
                  console.error('Error al cargar la imagen local');
                  reject(new Error('Error al cargar imagen local'));
                };
                
                localImg.src = localImageUrl;
              });
            } catch (localError) {
              console.error('Error al cargar imagen local:', localError);
              // Continuar con el flujo normal si falla la carga de la imagen local
            }
          }
          
          // Convertir URL relativa a absoluta si es necesario
          if (backgroundUrl && backgroundUrl.startsWith('assets/')) {
            backgroundUrl = `${window.location.origin}/${backgroundUrl}`;
          }
          
          // Intentar cargar la imagen original primero
          try {
            console.log('Intentando cargar imagen original directamente');
            const img = new Image();
            img.crossOrigin = 'anonymous';
            
            // Añadir timestamp para evitar caché solo si no es una URL de datos
            let urlWithTimestamp = backgroundUrl;
            if (backgroundUrl && !backgroundUrl.startsWith('data:')) {
              urlWithTimestamp = backgroundUrl.includes('?') 
                ? `${backgroundUrl}&t=${new Date().getTime()}` 
                : `${backgroundUrl}?t=${new Date().getTime()}`;
            }
            
            // Intentar cargar la imagen con un timeout
            return await new Promise<HTMLImageElement>((resolve, reject) => {
              const timeoutId = setTimeout(() => {
                console.warn(`Timeout al cargar la imagen original: ${urlWithTimestamp}`);
                reject(new Error('Timeout'));
              }, 3000);
              
              img.onload = () => {
                clearTimeout(timeoutId);
                console.log('Imagen original cargada exitosamente');
                resolve(img);
              };
              
              img.onerror = () => {
                clearTimeout(timeoutId);
                console.error('Error al cargar la imagen original, intentando con HttpClient');
                reject(new Error('Error de carga'));
              };
              
              img.src = urlWithTimestamp;
            });
          } catch (error) {
            // Si falla la carga directa, intentar con HttpClient
            try {
              console.log('Intentando cargar imagen con HttpClient');
              const httpImg = await this.loadImageWithHttpClient(backgroundUrl);
              if (httpImg) {
                console.log('Imagen cargada exitosamente con HttpClient');
                return httpImg;
              }
            } catch (httpError) {
              console.error('Error al cargar con HttpClient:', httpError);
            }
            
            // Si todo lo anterior falla, usar una imagen local válida
            console.log('Todos los métodos fallaron, usando imagen local');
            try {
              const localImageUrl = await this.getValidBackgroundImage();
              console.log('Usando imagen local de respaldo:', localImageUrl);
              
              const localImg = new Image();
              localImg.crossOrigin = 'anonymous';
              
              return await new Promise<HTMLImageElement>((resolve, reject) => {
                const timeoutId = setTimeout(() => {
                  console.warn(`Timeout al cargar la imagen local: ${localImageUrl}`);
                  reject(new Error('Timeout al cargar imagen local'));
                }, 3000);
                
                localImg.onload = () => {
                  clearTimeout(timeoutId);
                  console.log('Imagen local cargada exitosamente');
                  resolve(localImg);
                };
                
                localImg.onerror = () => {
                  clearTimeout(timeoutId);
                  console.error('Error al cargar la imagen local');
                  reject(new Error('Error al cargar imagen local'));
                };
                
                localImg.src = localImageUrl;
              });
            } catch (localError) {
              console.error('Error al cargar imagen local:', localError);
            }
            
            // Si incluso la imagen local falla, usar la imagen de respaldo en base64
            console.log('Todos los métodos fallaron, usando imagen de respaldo en base64');
            const fallbackImg = new Image();
            fallbackImg.src = this.FALLBACK_IMAGE_BASE64;
            
            return await new Promise<HTMLImageElement>((resolve) => {
              fallbackImg.onload = () => {
                console.log('Imagen de respaldo en base64 cargada');
                resolve(fallbackImg);
              };
              
              // Si incluso esto falla, crear una imagen en memoria
              fallbackImg.onerror = () => {
                console.error('Error al cargar imagen de respaldo base64, creando imagen en memoria');
                const canvas = document.createElement('canvas');
                canvas.width = 800;
                canvas.height = 800;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                  // Crear un gradiente azul simple
                  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
                  gradient.addColorStop(0, '#1a2a5a');
                  gradient.addColorStop(1, '#0a1a3a');
                  ctx.fillStyle = gradient;
                  ctx.fillRect(0, 0, canvas.width, canvas.height);
                }
                
                const memoryImg = new Image();
                memoryImg.src = canvas.toDataURL('image/jpeg');
                resolve(memoryImg);
              };
            });
          }
        };
        
        // Cargar el logo de SoyZen
        const loadLogo = async (): Promise<HTMLImageElement | null> => {
          try {
            return await loadImage(`${window.location.origin}/assets/images/logo.png`);
          } catch (error) {
            console.error('No se pudo cargar el logo de SoyZen', error);
            return null;
          }
        };
        
        // Ejecutar todo el proceso de generación de imagen
        Promise.all([loadBackgroundWithFallback(), loadLogo()])
          .then(([backgroundImage, logoImage]) => {
            // Dibujar la imagen de fondo
            const aspectRatio = backgroundImage.width / backgroundImage.height;
            let drawWidth = canvas.width;
            let drawHeight = canvas.width / aspectRatio;
            
            if (drawHeight < canvas.height) {
              drawHeight = canvas.height;
              drawWidth = canvas.height * aspectRatio;
            }
            
            const offsetX = (canvas.width - drawWidth) / 2;
            const offsetY = (canvas.height - drawHeight) / 2;
            
            ctx.drawImage(backgroundImage, offsetX, offsetY, drawWidth, drawHeight);
            
            // Añadir un gradiente semi-transparente para mejorar la legibilidad del texto
            const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
            gradient.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
            gradient.addColorStop(1, 'rgba(0, 0, 0, 0.8)');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            // Dibujar el logo o texto de SoyZen
            if (logoImage) {
              const logoWidth = canvas.width * 0.3;
              const logoHeight = logoWidth * (logoImage.height / logoImage.width);
              const logoX = (canvas.width - logoWidth) / 2;
              const logoY = canvas.height * 0.1;
              ctx.drawImage(logoImage, logoX, logoY, logoWidth, logoHeight);
            } else {
              // Si no se pudo cargar el logo, mostrar texto
              ctx.font = 'bold 48px Arial';
              ctx.fillStyle = 'white';
              ctx.textAlign = 'center';
              ctx.fillText('SoyZen', canvas.width / 2, canvas.height * 0.15);
            }
            
            // Dibujar el texto de la cita
            const quote = this.data.quote || 'Vive el momento presente con atención plena';
            
            ctx.font = isMobile ? '32px Arial' : '36px Arial';
            ctx.fillStyle = 'white';
            ctx.textAlign = 'center';
            
            // Añadir sombra al texto para mejor legibilidad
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
            const lineHeight = isMobile ? 40 : 48;
            const startY = canvas.height / 2 - (lines.length - 1) * lineHeight / 2;
            
            lines.forEach((line, index) => {
              ctx.fillText(line, canvas.width / 2, startY + index * lineHeight);
            });
            
            // Quitar la sombra para el resto del contenido
            ctx.shadowColor = 'transparent';
            ctx.shadowBlur = 0;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 0;
            
            // Convertir el canvas a un blob y luego a un archivo
            canvas.toBlob((blob) => {
              // Cerrar el indicador de carga
              loadingSnackBarRef.dismiss();
              
              if (blob) {
                console.log('Blob generado correctamente. Tamaño:', blob.size, 'bytes');
                const file = new File([blob], 'soyzen-motivacion.jpg', { type: 'image/jpeg' });
                console.log('Archivo creado correctamente. Tamaño:', file.size, 'bytes');
                resolve(file);
              } else {
                console.error('No se pudo convertir el canvas a blob');
                reject(new Error('No se pudo convertir el canvas a blob'));
              }
            }, 'image/jpeg', 0.9);
          })
          .catch(error => {
            console.error('Error al generar la imagen:', error);
            
            // Cerrar el indicador de carga
            loadingSnackBarRef.dismiss();
            
            // Último recurso: crear una imagen simple como respaldo
            try {
              const simpleCanvas = document.createElement('canvas');
              simpleCanvas.width = 400;
              simpleCanvas.height = 400;
              const simpleCtx = simpleCanvas.getContext('2d')!;
              
              simpleCtx.fillStyle = '#1a2a3a';
              simpleCtx.fillRect(0, 0, 400, 400);
              
              simpleCtx.fillStyle = 'white';
              simpleCtx.font = 'bold 24px Arial';
              simpleCtx.textAlign = 'center';
              simpleCtx.fillText('SoyZen', 200, 150);
              
              const shortQuote = this.data.quote && this.data.quote.length > 50 ? 
                              this.data.quote.substring(0, 50) + '...' : 
                              this.data.quote || 'Vive el momento presente';
              
              simpleCtx.font = 'italic 18px Arial';
              simpleCtx.fillText(`"${shortQuote}"`, 200, 200);
              
              simpleCanvas.toBlob((blob) => {
                if (blob) {
                  const file = new File([blob], 'soyzen-simple.jpg', { type: 'image/jpeg' });
                  resolve(file);
                } else {
                  reject(new Error('No se pudo crear la imagen de respaldo'));
                }
              }, 'image/jpeg', 0.7);
            } catch (e) {
              console.error('Error al crear imagen simple:', e);
              reject(error);
            }
          });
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
                  await navigator.share({
                    files: [file]
                  });
                  console.log('Compartido exitosamente con Web Share API');
                  this.bottomSheetRef.dismiss();
                  return;
                } catch (error) {
                  console.error('Error al compartir con Web Share API:', error);
                  // Continuamos con otros métodos si falla
                }
              }
              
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
      }
    } catch (error) {
      console.error('Error al compartir:', error);
      
      // Mostrar mensaje de error al usuario
      this.snackBar.open('No se pudo compartir la imagen. Intentando alternativa...', 'OK', {
        duration: 3000
      });
      
      try {
        // Intentamos generar la imagen nuevamente con configuración más simple
        console.log('Intentando generar imagen alternativa...');
        const file = await this.generateImage();
        const shareText = `${this.data.quote}\n\nDescubre más en SoyZen: ${window.location.origin}`;
        
        // Fallback a compartir solo texto
        if (navigator.share) {
          try {
            console.log('Intentando compartir con Web Share API (fallback)');
            // Intentamos compartir tanto la imagen como el texto
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
              await navigator.share({
                files: [file],
                text: shareText
              });
              console.log('Compartido exitosamente con Web Share API (fallback)');
              this.bottomSheetRef.dismiss();
            } else {
              // Si no podemos compartir archivos, compartimos solo el texto
              console.log('No se pueden compartir archivos, compartiendo solo texto');
              await navigator.share({
                text: shareText
              });
              console.log('Texto compartido exitosamente');
              this.bottomSheetRef.dismiss();
            }
          } catch (shareError) {
            console.error('Error al usar Web Share API (fallback):', shareError);
            this.downloadImage(file, 'No se pudo compartir directamente. Guarda la imagen y compártela manualmente.');
          }
        } else {
          // Si Web Share API no está disponible, ofrecemos descargar la imagen
          console.log('Web Share API no disponible, ofreciendo descarga manual');
          this.downloadImage(file, 'Guarda esta imagen y compártela manualmente');
        }
      } catch (fallbackError) {
        console.error('Error en el fallback de compartir:', fallbackError);
        
        // Último recurso: mostrar mensaje y cerrar
        this.snackBar.open('No se pudo compartir la imagen. Por favor, intenta más tarde.', 'OK', {
          duration: 5000
        });
        
        this.bottomSheetRef.dismiss();
      }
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

  // Verificar si las imágenes de respaldo existen
  private async verifyLocalBackgroundImages(): Promise<string[]> {
    const validImages: string[] = [];
    
    // Función para verificar si una imagen existe
    const checkImageExists = (url: string): Promise<boolean> => {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = url;
      });
    };
    
    // Verificar cada imagen en el array
    for (const imagePath of this.LOCAL_BACKGROUND_IMAGES) {
      const fullUrl = `${window.location.origin}/${imagePath}`;
      const exists = await checkImageExists(fullUrl);
      
      if (exists) {
        validImages.push(imagePath);
      } else {
        console.warn(`Imagen de respaldo no encontrada: ${imagePath}`);
      }
    }
    
    // Si no hay imágenes válidas, crear una imagen de respaldo en base64
    if (validImages.length === 0) {
      console.warn('No se encontraron imágenes de respaldo válidas, usando imagen en base64');
      return [this.FALLBACK_IMAGE_BASE64];
    }
    
    return validImages;
  }
  
  // Obtener una imagen de respaldo válida
  private async getValidBackgroundImage(): Promise<string> {
    // Si ya tenemos imágenes verificadas, usamos esas
    if (this.validBackgroundImages.length > 0) {
      const randomIndex = Math.floor(Math.random() * this.validBackgroundImages.length);
      const selectedImage = this.validBackgroundImages[randomIndex];
      
      // Si es una URL de base64, devolverla directamente
      if (selectedImage.startsWith('data:')) {
        return selectedImage;
      }
      
      // Si es una ruta relativa, convertirla a absoluta
      return `${window.location.origin}/${selectedImage}`;
    }
    
    // Si no tenemos imágenes verificadas, verificarlas ahora
    const validImages = await this.verifyLocalBackgroundImages();
    this.validBackgroundImages = validImages; // Guardar para uso futuro
    
    const randomIndex = Math.floor(Math.random() * validImages.length);
    const selectedImage = validImages[randomIndex];
    
    // Si es una URL de base64, devolverla directamente
    if (selectedImage.startsWith('data:')) {
      return selectedImage;
    }
    
    // Si es una ruta relativa, convertirla a absoluta
    return `${window.location.origin}/${selectedImage}`;
  }

  // Método para obtener URL a través de un proxy para evitar CORS
  private getProxiedImageUrl(originalUrl: string): string {
    // Si la URL es de dev-media.soyzen.com, usamos un proxy
    if (originalUrl.includes('dev-media.soyzen.com')) {
      // Intentar con varios servicios de proxy alternativos
      // Nota: estos servicios pueden tener limitaciones o requerir registro
      
      // Opción 1: AllOrigins (más confiable que cors-anywhere)
      return `https://api.allorigins.win/raw?url=${encodeURIComponent(originalUrl)}`;
      
      // Opción 2: CORS Proxy (alternativa)
      // return `https://corsproxy.io/?${encodeURIComponent(originalUrl)}`;
      
      // Opción 3: thingproxy
      // return `https://thingproxy.freeboard.io/fetch/${originalUrl}`;
      
      // Opción 4: cors-anywhere (requiere activación previa visitando https://cors-anywhere.herokuapp.com/corsdemo)
      // return `https://cors-anywhere.herokuapp.com/${originalUrl}`;
    }
    
    // Si no es una URL problemática, devolver la original
    return originalUrl;
  }

  // Método para cargar una imagen usando HttpClient
  private async loadImageWithHttpClient(url: string): Promise<HTMLImageElement | null> {
    try {
      console.log('Intentando cargar imagen con HttpClient:', url);
      
      // Añadir timestamp para evitar caché
      const urlWithTimestamp = url.includes('?') 
        ? `${url}&t=${new Date().getTime()}` 
        : `${url}?t=${new Date().getTime()}`;
      
      // Configurar la solicitud HTTP
      const options = {
        responseType: 'blob' as 'blob',
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      };
      
      // Usar un timeout para la solicitud
      const timeoutMs = 5000;
      const timeoutPromise = new Promise<null>((_, reject) => {
        setTimeout(() => reject(new Error('Timeout en HttpClient')), timeoutMs);
      });
      
      // Realizar la solicitud HTTP con timeout
      const responsePromise = firstValueFrom(this.http.get(urlWithTimestamp, options));
      const response = await Promise.race([responsePromise, timeoutPromise]) as Blob;
      
      console.log('Respuesta HTTP recibida, tamaño del blob:', response.size, 'bytes');
      
      // Crear una URL para el blob
      const blobUrl = URL.createObjectURL(response);
      
      // Cargar la imagen desde la URL del blob
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      return await new Promise<HTMLImageElement>((resolve, reject) => {
        const imgTimeoutId = setTimeout(() => {
          console.warn('Timeout al cargar la imagen desde blob URL');
          reject(new Error('Timeout al cargar desde blob URL'));
        }, 3000);
        
        img.onload = () => {
          clearTimeout(imgTimeoutId);
          console.log('Imagen cargada exitosamente desde blob URL');
          resolve(img);
        };
        
        img.onerror = (e) => {
          clearTimeout(imgTimeoutId);
          console.error('Error al cargar la imagen desde blob URL:', e);
          reject(new Error('Error al cargar desde blob URL'));
        };
        
        img.src = blobUrl;
      });
    } catch (error) {
      console.error('Error en loadImageWithHttpClient:', error);
      return null;
    }
  }
} 