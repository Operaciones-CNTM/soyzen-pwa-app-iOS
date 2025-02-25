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
  constructor(
    private bottomSheetRef: MatBottomSheetRef<ShareMobileSheetComponent>,
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: { quote: string, backgroundImage: string },
    private http: HttpClient,
    private snackBar: MatSnackBar
  ) {}

  private async loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      
      // Configurar un timeout para la carga de la imagen
      const timeoutId = setTimeout(() => {
        console.warn('Timeout al cargar la imagen:', url);
        reject(new Error('Timeout al cargar la imagen'));
      }, 10000); // 10 segundos de timeout
      
      // Configurar crossOrigin para manejar CORS
      if (url.startsWith('http') && !url.includes(window.location.hostname)) {
        // Intentar con crossOrigin anonymous para imágenes externas
        img.crossOrigin = 'anonymous';
      }
      
      img.onload = () => {
        clearTimeout(timeoutId);
        resolve(img);
      };
      
      img.onerror = (error) => {
        clearTimeout(timeoutId);
        console.error('Error cargando imagen:', error);
        
        // Si falló con crossOrigin, intentar sin él
        if (img.crossOrigin) {
          console.log('Reintentando sin crossOrigin');
          const newImg = new Image();
          newImg.onload = () => resolve(newImg);
          newImg.onerror = () => reject(error);
          newImg.src = url;
        } else {
          reject(error);
        }
      };
      
      img.src = url;
    });
  }

  private async downloadAndCreateTempUrl(imageUrl: string): Promise<string> {
    try {
      // Verificar si la URL es externa (de otro dominio)
      const isExternalUrl = imageUrl.startsWith('http') && !imageUrl.includes(window.location.hostname);
      
      if (isExternalUrl) {
        // Para URLs externas, usamos un proxy CORS o configuramos la solicitud con modo no-cors
        const blob = await firstValueFrom(
          this.http.get(imageUrl, { 
            responseType: 'blob',
            headers: {
              'Cache-Control': 'no-cache',
              'Pragma': 'no-cache'
            }
          })
        );
        const url = URL.createObjectURL(blob);
        console.log('URL creada para imagen externa:', url);
        return url;
      } else {
        // Para URLs internas, hacemos una solicitud normal
        const blob = await firstValueFrom(
          this.http.get(imageUrl, { 
            responseType: 'blob'
          })
        );
        const url = URL.createObjectURL(blob);
        console.log('URL creada para imagen interna:', url);
        return url;
      }
    } catch (error) {
      console.error('Error descargando imagen:', error);
      
      // Intentar cargar la imagen directamente como fallback
      try {
        console.log('Intentando cargar imagen directamente como fallback');
        const img = await this.loadImage(imageUrl);
        
        // Crear un canvas para convertir la imagen a blob
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0);
        
        // Convertir el canvas a blob
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(blob => {
            if (blob) resolve(blob);
            else reject(new Error('No se pudo convertir la imagen a blob'));
          }, 'image/png');
        });
        
        const url = URL.createObjectURL(blob);
        console.log('URL creada mediante canvas:', url);
        return url;
      } catch (fallbackError) {
        console.error('Error en fallback de imagen:', fallbackError);
        
        // Si todo falla, usamos una imagen de placeholder
        this.snackBar.open('No se pudo cargar la imagen. Usando imagen predeterminada.', 'OK', {
          duration: 3000
        });
        
        // Retornar una imagen de placeholder o una imagen base64 embebida
        return 'assets/images/placeholder.png';
      }
    }
  }

  async generateImage(): Promise<File> {
    let backgroundTempUrl: string | null = null;
    let logoTempUrl: string | null = null;

    try {
      // Crear URLs temporales usando HttpClient con manejo de errores mejorado
      try {
        backgroundTempUrl = await this.downloadAndCreateTempUrl(this.data.backgroundImage);
        console.log('URL temporal de fondo:', backgroundTempUrl);
      } catch (error) {
        console.error('Error al obtener imagen de fondo, usando respaldo:', error);
        // Usar una imagen de fondo de respaldo
        backgroundTempUrl = 'assets/images/default-background.jpg';
      }

      try {
        logoTempUrl = await this.downloadAndCreateTempUrl('assets/images/logoSZWhite.svg');
        console.log('URL temporal de logo:', logoTempUrl);
      } catch (error) {
        console.error('Error al obtener logo, usando respaldo:', error);
        // Usar un logo de respaldo
        logoTempUrl = 'assets/images/logoSZWhite.svg';
      }

      // Cargar imágenes desde URLs temporales con manejo de errores
      let backgroundImage: HTMLImageElement;
      let logoImage: HTMLImageElement;
      
      try {
        backgroundImage = await this.loadImage(backgroundTempUrl);
        console.log('Imagen de fondo cargada correctamente');
      } catch (error) {
        console.error('Error al cargar imagen de fondo, usando respaldo:', error);
        // Crear un canvas negro como respaldo
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1080;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = 'black';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Convertir el canvas a una imagen
        backgroundImage = new Image();
        backgroundImage.src = canvas.toDataURL();
        await new Promise(resolve => backgroundImage.onload = resolve);
      }
      
      try {
        logoImage = await this.loadImage(logoTempUrl);
        console.log('Logo cargado correctamente');
      } catch (error) {
        console.error('Error al cargar logo, creando texto como respaldo:', error);
        // Crear un canvas con texto "SoyZen" como respaldo
        const canvas = document.createElement('canvas');
        canvas.width = 183;
        canvas.height = 40;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = 'white';
        ctx.font = 'bold 30px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('SoyZen', canvas.width / 2, 30);
        
        // Convertir el canvas a una imagen
        logoImage = new Image();
        logoImage.src = canvas.toDataURL();
        await new Promise(resolve => logoImage.onload = resolve);
      }

      // Crear y configurar canvas
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1080;
      const ctx = canvas.getContext('2d')!;

      // Dibujar fondo negro
      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Dibujar imagen de fondo
      try {
        ctx.drawImage(backgroundImage, 0, 0, canvas.width, canvas.height);
      } catch (error) {
        console.error('Error al dibujar imagen de fondo:', error);
        // Ya tenemos un fondo negro como respaldo
      }

      // Dibujar gradiente
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
      gradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.8)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Dibujar logo
      const logoWidth = 183;
      const logoHeight = 40;
      const logoX = (canvas.width - logoWidth) / 2;
      const logoY = canvas.height * 0.3;
      try {
        ctx.drawImage(logoImage, logoX, logoY, logoWidth, logoHeight);
      } catch (error) {
        console.error('Error al dibujar logo:', error);
        // Dibujar texto "SoyZen" como respaldo
        ctx.fillStyle = 'white';
        ctx.font = 'bold 30px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('SoyZen', canvas.width / 2, logoY + 30);
      }

      // Configurar texto
      ctx.fillStyle = 'white';
      ctx.font = 'italic 36px Helvetica';
      ctx.textAlign = 'center';
      
      // Dibujar texto
      const maxWidth = 601;
      const text = `"${this.data.quote}"`;
      const words = text.split(' ');
      let line = '';
      let y = canvas.height * 0.6;

      for (let word of words) {
        const testLine = line + word + ' ';
        const metrics = ctx.measureText(testLine);
        
        if (metrics.width > maxWidth && line !== '') {
          ctx.fillText(line, canvas.width / 2, y);
          line = word + ' ';
          y += 48;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, canvas.width / 2, y);
      console.log('Canvas generado correctamente');

      // Convertir a blob con manejo de errores
      try {
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(blob => {
            if (blob) resolve(blob);
            else reject(new Error('No se pudo convertir el canvas a blob'));
          }, 'image/png', 1.0);
        });

        console.log('Imagen generada correctamente:', blob);

        // Limpiar URLs temporales
        if (backgroundTempUrl && backgroundTempUrl.startsWith('blob:')) {
          URL.revokeObjectURL(backgroundTempUrl);
          console.log('backgroundTempUrl revocado', backgroundTempUrl);
        }
        if (logoTempUrl && logoTempUrl.startsWith('blob:')) {
          URL.revokeObjectURL(logoTempUrl);
          console.log('logoTempUrl revocado', logoTempUrl);
        }

        return new File([blob], 'soyzen-motivacion.png', { type: 'image/png' });
      } catch (error) {
        console.error('Error al convertir canvas a blob:', error);
        throw error;
      }
    } catch (error) {
      // Limpiar URLs temporales en caso de error
      if (backgroundTempUrl && backgroundTempUrl.startsWith('blob:')) {
        URL.revokeObjectURL(backgroundTempUrl);
      }
      if (logoTempUrl && logoTempUrl.startsWith('blob:')) {
        URL.revokeObjectURL(logoTempUrl);
      }
      console.error('Error al generar la imagen:', error);
      
      // Crear una imagen de error como último recurso
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1080;
        const ctx = canvas.getContext('2d')!;
        
        // Fondo negro
        ctx.fillStyle = 'black';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Texto SoyZen
        ctx.fillStyle = 'white';
        ctx.font = 'bold 40px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('SoyZen', canvas.width / 2, canvas.height * 0.3);
        
        // Texto de la cita
        ctx.font = 'italic 36px Arial';
        ctx.fillText(`"${this.data.quote}"`, canvas.width / 2, canvas.height * 0.6);
        
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(blob => {
            if (blob) resolve(blob);
            else reject(new Error('No se pudo crear imagen de respaldo'));
          }, 'image/png', 1.0);
        });
        
        return new File([blob], 'soyzen-motivacion.png', { type: 'image/png' });
      } catch (fallbackError) {
        console.error('Error al crear imagen de respaldo:', fallbackError);
        throw error; // Propagar el error original si el fallback también falla
      }
    }
  }

  private async downloadImage(file: File): Promise<void> {
    try {
      // Crear un enlace de descarga
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = 'soyzen-motivacion.png';
      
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