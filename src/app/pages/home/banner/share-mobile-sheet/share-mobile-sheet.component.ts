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
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  }

  private async downloadAndCreateTempUrl(imageUrl: string): Promise<string> {
    try {

      const blob = await firstValueFrom(
        this.http.get(imageUrl, { 
          responseType: 'blob'
        })
      );
      const url = URL.createObjectURL(blob);
      console.log('url', url);
      return url;
    } catch (error) {
      console.error('Error descargando imagen:', error);
      throw error;
    }
  }

  async generateImage(): Promise<File> {
    let backgroundTempUrl: string | null = null;
    let logoTempUrl: string | null = null;

    try {
      // Crear URLs temporales usando HttpClient
      backgroundTempUrl = await this.downloadAndCreateTempUrl(this.data.backgroundImage);
      logoTempUrl = await this.downloadAndCreateTempUrl('assets/images/logoSZWhite.svg');

      console.log('URL temporal de fondo:', backgroundTempUrl);
      console.log('URL temporal de logo:', logoTempUrl);

      // Cargar imágenes desde URLs temporales
      const [backgroundImage, logoImage] = await Promise.all([
        this.loadImage(backgroundTempUrl),
        this.loadImage(logoTempUrl)
      ]);
      console.log('backgroundImage', backgroundImage);
      // Crear y configurar canvas
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1080;
      const ctx = canvas.getContext('2d')!;

      // Dibujar fondo negro
      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Dibujar imagen de fondo
      ctx.drawImage(backgroundImage, 0, 0, canvas.width, canvas.height);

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
      ctx.drawImage(logoImage, logoX, logoY, logoWidth, logoHeight);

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
      console.log('canvas generado');
      // Convertir a blob
      const blob = await new Promise<Blob>(resolve => {
        canvas.toBlob(blob => resolve(blob!), 'image/png', 1.0);
      });

      console.log('Imagen generada:', blob);

      // Limpiar URLs temporales
      if (backgroundTempUrl) URL.revokeObjectURL(backgroundTempUrl);
      console.log('backgroundTempUrl revocado', backgroundTempUrl);
      if (logoTempUrl) URL.revokeObjectURL(logoTempUrl);
      console.log('logoTempUrl revocadox', logoTempUrl);

      return new File([blob], 'soyzen-motivation.png', { type: 'image/png' });

    } catch (error) {
      // Limpiar URLs temporales en caso de error
      if (backgroundTempUrl) URL.revokeObjectURL(backgroundTempUrl);
      if (logoTempUrl) URL.revokeObjectURL(logoTempUrl);
      console.error('Error al generar la imagen:', error);
      throw error;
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