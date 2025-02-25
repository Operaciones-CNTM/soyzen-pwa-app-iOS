import { Component, Inject, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatBottomSheetRef, MAT_BOTTOM_SHEET_DATA } from '@angular/material/bottom-sheet';
import html2canvas from 'html2canvas';
import { environment } from '../../../../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';

interface Quote {
  text: string;
  author?: string;
}

@Component({
  selector: 'app-share-mobile-sheet',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './share-mobile-sheet.component.html',
  styleUrls: ['./share-mobile-sheet.component.scss']
})
export class ShareMobileSheetComponent {
  @ViewChild('previewContainer', { static: true }) previewContainer!: ElementRef;
  
  quote: Quote | null = null;
  
  constructor(
    private bottomSheetRef: MatBottomSheetRef<ShareMobileSheetComponent>,
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: { quote: string, backgroundImage: string },
    private http: HttpClient,
    private snackBar: MatSnackBar
  ) {
    // Inicializar la cita
    this.quote = {
      text: this.data.quote,
      author: '' // Si tienes el autor, puedes añadirlo aquí
    };
  }

  private async loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      
      // Configurar un timeout para la carga de la imagen
      const timeoutId = setTimeout(() => {
        console.warn('Timeout al cargar la imagen:', url);
        reject(new Error('Timeout al cargar la imagen'));
      }, 15000); // 15 segundos de timeout
      
      // Configurar crossOrigin para manejar CORS
      if (url.startsWith('http') && !url.includes(window.location.hostname)) {
        // Intentar con crossOrigin anonymous para imágenes externas
        img.crossOrigin = 'anonymous';
        
        // Añadir un parámetro de timestamp para evitar caché
        if (url.includes('?')) {
          url = `${url}&_t=${new Date().getTime()}`;
        } else {
          url = `${url}?_t=${new Date().getTime()}`;
        }
      }
      
      img.onload = () => {
        clearTimeout(timeoutId);
        console.log('Imagen cargada correctamente:', url);
        resolve(img);
      };
      
      img.onerror = (error) => {
        clearTimeout(timeoutId);
        console.error('Error cargando imagen:', url, error);
        
        // Si falló con crossOrigin, intentar sin él
        if (img.crossOrigin) {
          console.log('Reintentando sin crossOrigin:', url);
          const newImg = new Image();
          
          // Configurar un nuevo timeout
          const newTimeoutId = setTimeout(() => {
            console.warn('Timeout al recargar la imagen sin crossOrigin:', url);
            reject(new Error('Timeout al recargar la imagen'));
          }, 10000);
          
          newImg.onload = () => {
            clearTimeout(newTimeoutId);
            console.log('Imagen recargada correctamente sin crossOrigin:', url);
            resolve(newImg);
          };
          
          newImg.onerror = (err) => {
            clearTimeout(newTimeoutId);
            console.error('Error recargando imagen sin crossOrigin:', url, err);
            
            // Intentar con un proxy CORS como último recurso
            if (url.startsWith('http') && !url.includes('cors-anywhere')) {
              console.log('Intentando con proxy CORS como último recurso');
              this.loadImageWithProxy(url)
                .then(resolve)
                .catch(() => reject(err));
            } else {
              reject(err);
            }
          };
          
          // Intentar sin crossOrigin
          newImg.src = url;
        } else {
          reject(error);
        }
      };
      
      img.src = url;
    });
  }
  
  private async loadImageWithProxy(url: string): Promise<HTMLImageElement> {
    // Solo usar en desarrollo o cuando sea absolutamente necesario
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      try {
        // Intentar con un proxy CORS público (solo para desarrollo)
        const proxyUrl = `https://cors-anywhere.herokuapp.com/${url}`;
        
        return new Promise((resolve, reject) => {
          const img = new Image();
          
          const timeoutId = setTimeout(() => {
            reject(new Error('Timeout al cargar la imagen con proxy'));
          }, 10000);
          
          img.onload = () => {
            clearTimeout(timeoutId);
            resolve(img);
          };
          
          img.onerror = (err) => {
            clearTimeout(timeoutId);
            reject(err);
          };
          
          img.src = proxyUrl;
        });
      } catch (error) {
        console.error('Error al usar proxy CORS:', error);
        throw error;
      }
    } else {
      // En producción, no usamos proxy público
      throw new Error('No se pudo cargar la imagen y no se puede usar proxy en producción');
    }
  }

  private async downloadAndCreateTempUrl(imageUrl: string): Promise<string> {
    try {
      console.log('Descargando imagen:', imageUrl);
      
      // Verificar si la URL es externa (de otro dominio)
      const isExternalUrl = imageUrl.startsWith('http') && !imageUrl.includes(window.location.hostname);
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      
      // Añadir parámetro de timestamp para evitar caché
      let urlWithTimestamp = imageUrl;
      if (isExternalUrl) {
        if (imageUrl.includes('?')) {
          urlWithTimestamp = `${imageUrl}&_t=${new Date().getTime()}`;
        } else {
          urlWithTimestamp = `${imageUrl}?_t=${new Date().getTime()}`;
        }
      }
      
      // Para URLs externas, intentamos diferentes métodos
      if (isExternalUrl) {
        try {
          // Método 1: Intentar con cabeceras especiales para evitar problemas de CORS
          const blob = await firstValueFrom(
            this.http.get(urlWithTimestamp, { 
              responseType: 'blob',
              headers: {
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0'
              }
            })
          );
          const url = URL.createObjectURL(blob);
          console.log('URL creada para imagen externa (método 1):', url);
          return url;
        } catch (corsError) {
          console.error('Error CORS al descargar imagen externa (método 1):', corsError);
          
          // Método 2: Intentar con fetch directamente
          try {
            console.log('Intentando con fetch directo (método 2)');
            const response = await fetch(urlWithTimestamp, {
              cache: 'no-store',
              mode: 'cors',
              credentials: 'omit'
            });
            
            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            console.log('URL creada mediante fetch directo (método 2):', url);
            return url;
          } catch (fetchError) {
            console.error('Error al usar fetch directo (método 2):', fetchError);
            
            // Método 3: Si estamos en desarrollo, intentar con un proxy CORS
            if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
              try {
                console.log('Intentando con proxy CORS (método 3)');
                // Usar un proxy CORS público (solo para desarrollo)
                const proxyUrl = `https://cors-anywhere.herokuapp.com/${imageUrl}`;
                const proxyResponse = await fetch(proxyUrl, {
                  cache: 'no-store'
                });
                
                if (!proxyResponse.ok) {
                  throw new Error(`HTTP error! status: ${proxyResponse.status}`);
                }
                
                const proxyBlob = await proxyResponse.blob();
                const url = URL.createObjectURL(proxyBlob);
                console.log('URL creada mediante proxy CORS (método 3):', url);
                return url;
              } catch (proxyError) {
                console.error('Error al usar proxy CORS (método 3):', proxyError);
                // Continuar con el siguiente método
              }
            }
            
            // Si todos los métodos anteriores fallan, intentamos cargar la imagen directamente
            throw new Error('Todos los métodos de descarga fallaron');
          }
        }
      } else {
        // Para URLs internas, hacemos una solicitud normal
        try {
          const blob = await firstValueFrom(
            this.http.get(urlWithTimestamp, { 
              responseType: 'blob'
            })
          );
          const url = URL.createObjectURL(blob);
          console.log('URL creada para imagen interna:', url);
          return url;
        } catch (internalError) {
          console.error('Error al descargar imagen interna:', internalError);
          throw internalError;
        }
      }
    } catch (error) {
      console.error('Error descargando imagen:', error);
      
      // Método 4: Intentar cargar la imagen directamente como fallback
      try {
        console.log('Intentando cargar imagen directamente como fallback (método 4)');
        
        // Crear una promesa con timeout para evitar bloqueos
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new Image();
          
          // Configurar un timeout más corto para móviles
          const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
          const timeoutDuration = isMobile ? 8000 : 15000;
          const timeoutId = setTimeout(() => {
            console.warn('Timeout al cargar la imagen:', imageUrl);
            reject(new Error('Timeout al cargar la imagen'));
          }, timeoutDuration);
          
          image.onload = () => {
            clearTimeout(timeoutId);
            resolve(image);
          };
          
          image.onerror = (err) => {
            clearTimeout(timeoutId);
            reject(err);
          };
          
          // Añadir timestamp para evitar caché
          let urlToLoad = imageUrl;
          if (imageUrl.includes('?')) {
            urlToLoad = `${imageUrl}&_t=${new Date().getTime()}`;
          } else {
            urlToLoad = `${imageUrl}?_t=${new Date().getTime()}`;
          }
          
          image.src = urlToLoad;
        });
        
        // Crear un canvas para convertir la imagen a blob
        const canvas = document.createElement('canvas');
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        
        // Reducir el tamaño para dispositivos móviles
        const scale = isMobile ? 0.5 : 1.0;
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('No se pudo obtener el contexto del canvas');
        }
        
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        // Convertir el canvas a blob
        const blob = await new Promise<Blob>((resolve, reject) => {
          // Usar formato JPEG para móviles (más ligero)
          const format = isMobile ? 'image/jpeg' : 'image/png';
          const quality = isMobile ? 0.7 : 0.9;
          
          canvas.toBlob(blob => {
            if (blob) resolve(blob);
            else reject(new Error('No se pudo convertir la imagen a blob'));
          }, format, quality);
        });
        
        const url = URL.createObjectURL(blob);
        console.log('URL creada mediante canvas (método 4):', url);
        
        // Liberar memoria
        canvas.width = 1;
        canvas.height = 1;
        ctx.clearRect(0, 0, 1, 1);
        
        return url;
      } catch (fallbackError) {
        console.error('Error en fallback de imagen (método 4):', fallbackError);
        
        // Si todo falla, usamos una imagen de placeholder
        this.snackBar.open('No se pudo cargar la imagen. Usando imagen predeterminada.', 'OK', {
          duration: 3000
        });
        
        // Verificar si la imagen es de fondo o logo
        if (imageUrl.includes('logoSZ')) {
          return 'assets/images/logoSZWhite.svg';
        } else {
          // Retornar una imagen de placeholder para el fondo
          return 'assets/images/placeholder.png';
        }
      }
    }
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
      
      // Ajustar tamaño del canvas según el dispositivo
      // En móviles usamos un tamaño más pequeño para evitar problemas de memoria
      const canvasWidth = isMobile ? 720 : 1080;
      const canvasHeight = isMobile ? 960 : 1440; // Proporción 3:4 como en el preview
      
      // Crear canvas manualmente con el estilo exacto del preview-mobile
      const canvas = document.createElement('canvas');
      canvas.width = canvasWidth;
      canvas.height = canvasHeight;
      
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) {
        throw new Error('No se pudo obtener el contexto del canvas');
      }
      
      // Fondo negro como base
      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Cargar la imagen de fondo directamente
      try {
        const backgroundImage = await this.loadImage(this.data.backgroundImage);
        
        // Dibujar la imagen de fondo
        ctx.drawImage(backgroundImage, 0, 0, canvas.width, canvas.height);
        console.log('Imagen de fondo dibujada correctamente');
        
        // Liberar memoria
        if (isMobile) {
          backgroundImage.src = '';
        }
      } catch (error) {
        console.error('Error al cargar la imagen de fondo:', error);
        // Ya tenemos un fondo negro como respaldo
        this.snackBar.open('No se pudo cargar la imagen de fondo. Usando fondo negro.', 'OK', {
          duration: 3000
        });
      }
      
      // Aplicar el gradiente exactamente como en preview-mobile.component.scss
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, 'rgba(0, 0, 0, 0.00)');
      gradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.80)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Cargar y dibujar el logo
      try {
        const logoImage = await this.loadImage('assets/images/logoSZWhite.svg');
        
        // Dimensiones exactas como en preview-mobile.component.scss
        const logoWidth = Math.round(canvas.width * 0.136); // 146.497px en un canvas de 1080px
        const logoHeight = Math.round(canvas.width * 0.03); // 32px en un canvas de 1080px
        const logoX = (canvas.width - logoWidth) / 2;
        const logoY = canvas.height * 0.3;
        
        ctx.drawImage(logoImage, logoX, logoY, logoWidth, logoHeight);
        console.log('Logo dibujado correctamente');
        
        // Liberar memoria
        if (isMobile) {
          logoImage.src = '';
        }
      } catch (error) {
        console.error('Error al cargar el logo:', error);
        // Dibujar texto "SoyZen" como respaldo
        ctx.fillStyle = 'white';
        ctx.font = `bold ${Math.round(canvas.height * 0.04)}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillText('SoyZen', canvas.width / 2, canvas.height * 0.3);
      }
      
      // Configurar texto de la cita con el mismo estilo que en preview-mobile.component.scss
      ctx.fillStyle = 'white';
      const fontSize = Math.round(canvas.height * 0.058); // 28px en un canvas de 480px
      ctx.font = `italic ${fontSize}px Helvetica`;
      ctx.textAlign = 'center';
      
      // Dibujar texto con manejo de errores
      try {
        const maxWidth = Math.round(canvas.width * 0.8);
        const text = `"${this.data.quote}"`;
        const words = text.split(' ');
        let line = '';
        let y = canvas.height * 0.6; // Posicionado como en el preview
        const lineHeight = fontSize * 1.28571; // 128.571% como en el CSS
        
        // Añadir sombra al texto para mejorar legibilidad
        ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        ctx.shadowBlur = 2;
        ctx.shadowOffsetX = 1;
        ctx.shadowOffsetY = 1;
        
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
      } catch (error) {
        console.error('Error al dibujar texto:', error);
        // Dibujar texto simple como respaldo
        ctx.fillText(`"${this.data.quote.substring(0, 50)}..."`, canvas.width / 2, canvas.height * 0.6);
      }
      
      // Cerrar el indicador de carga
      loadingSnackBarRef.dismiss();
      
      // Convertir a blob con manejo de errores y optimización para móviles
      const format = isMobile ? 'image/jpeg' : 'image/png';
      const quality = isMobile ? 0.8 : 0.9;
      
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(blob => {
          if (blob) resolve(blob);
          else reject(new Error('No se pudo convertir el canvas a blob'));
        }, format, quality);
      });
      
      console.log('Imagen generada correctamente:', blob);
      
      // Liberar memoria del canvas
      canvas.width = 1;
      canvas.height = 1;
      ctx.clearRect(0, 0, 1, 1);
      
      // Crear el archivo con el formato correcto
      const extension = format === 'image/png' ? 'png' : 'jpg';
      return new File([blob], `soyzen-motivacion.${extension}`, { type: format });
    } catch (error) {
      console.error('Error al generar la imagen:', error);
      
      // Cerrar el indicador de carga si sigue abierto
      loadingSnackBarRef.dismiss();
      
      // Mostrar mensaje de error
      this.snackBar.open('No se pudo generar la imagen. Intente de nuevo.', 'OK', {
        duration: 5000
      });
      
      // Crear una imagen de error como último recurso
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 400;
        canvas.height = 533; // Proporción 3:4
        const ctx = canvas.getContext('2d')!;
        
        // Fondo negro
        ctx.fillStyle = 'black';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Texto SoyZen
        ctx.fillStyle = 'white';
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('SoyZen', canvas.width / 2, canvas.height * 0.3);
        
        // Texto de la cita
        ctx.font = 'italic 18px Arial';
        const shortQuote = this.data.quote.length > 50 ? 
                          this.data.quote.substring(0, 50) + '...' : 
                          this.data.quote;
        ctx.fillText(`"${shortQuote}"`, canvas.width / 2, canvas.height * 0.6);
        
        const blob = await new Promise<Blob>((resolve) => {
          canvas.toBlob(blob => resolve(blob!), 'image/jpeg', 0.7);
        });
        
        return new File([blob], 'soyzen-error.jpg', { type: 'image/jpeg' });
      } catch (e) {
        throw error;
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
    // Mostrar indicador de carga
    const loadingSnackBarRef = this.snackBar.open('Preparando para compartir...', '', {
      duration: 0,
      panelClass: ['loading-snackbar']
    });
    
    try {
      // Generar la imagen con manejo de errores mejorado
      const file = await this.generateImage();
      const shareText = `${this.data.quote}\n\nDescubre más en SoyZen: ${window.location.origin}`;
      
      // Cerrar el indicador de carga
      loadingSnackBarRef.dismiss();
      
      // Detectar tipo de dispositivo
      const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
      const isAndroid = /Android/i.test(navigator.userAgent);
      const isMobile = isIOS || isAndroid;
      
      switch (platform) {
        case 'instagram':
          try {
            // En dispositivos móviles, intentamos abrir Instagram directamente
            if (isMobile) {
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
                  console.warn('Error al usar Web Share API para Instagram:', shareError);
                  // Si hay otro error, continuamos con los métodos alternativos
                }
              }
              
              // Para dispositivos iOS
              if (isIOS) {
                // Intentamos usar la URL scheme de Instagram para historias
                try {
                  // Primero guardamos la imagen en el dispositivo
                  await this.downloadImage(file);
                  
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
                  console.error('Error al abrir Instagram en iOS:', error);
                }
              } 
              // Para dispositivos Android
              else if (isAndroid) {
                try {
                  // Guardamos la imagen
                  await this.downloadImage(file);
                  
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
            await this.downloadImage(file);
            this.snackBar.open('Imagen guardada en tu dispositivo. Ábrela desde Instagram para compartir', 'OK', {
              duration: 5000
            });
            this.bottomSheetRef.dismiss();
          } catch (error: unknown) {
            console.error('Error compartiendo en Instagram:', error);
            this.handleShareError(error, file, 'Instagram');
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
                console.warn('Error al usar Web Share API para WhatsApp:', shareError);
                // Si hay otro error, continuamos con los métodos alternativos
              }
            }
            
            // En dispositivos móviles, intentamos abrir WhatsApp directamente
            if (isMobile) {
              // Guardamos la imagen
              await this.downloadImage(file);
              
              // Mostramos instrucciones
              this.snackBar.open('Imagen guardada. Abre WhatsApp y comparte la imagen desde tu galería', 'OK', {
                duration: 8000
              });
              
              // Intentamos abrir WhatsApp
              setTimeout(() => {
                if (isIOS) {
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
            await this.downloadImage(file);
            this.snackBar.open('Imagen descargada. Puedes adjuntarla manualmente en WhatsApp', 'OK', {
              duration: 5000
            });
            this.bottomSheetRef.dismiss();
          } catch (error: unknown) {
            console.error('Error compartiendo en WhatsApp:', error);
            this.handleShareError(error, file, 'WhatsApp');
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
                console.warn('Error al usar Web Share API para Facebook:', shareError);
                // Si hay otro error, continuamos con los métodos alternativos
              }
            }
            
            // En dispositivos móviles, intentamos abrir Facebook directamente
            if (isMobile) {
              // Guardamos la imagen
              await this.downloadImage(file);
              
              // Mostramos instrucciones
              this.snackBar.open('Imagen guardada. Abre Facebook y comparte la imagen desde tu galería', 'OK', {
                duration: 8000
              });
              
              // Intentamos abrir Facebook
              setTimeout(() => {
                if (isIOS) {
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
            
            await this.downloadImage(file);
            this.snackBar.open('Imagen descargada. Puedes adjuntarla manualmente en Facebook', 'OK', {
              duration: 5000
            });
            this.bottomSheetRef.dismiss();
          } catch (error: unknown) {
            console.error('Error compartiendo en Facebook:', error);
            this.handleShareError(error, file, 'Facebook');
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
                console.warn('Error al usar Web Share API para X:', shareError);
                // Si hay otro error, continuamos con los métodos alternativos
              }
            }
            
            // En dispositivos móviles, intentamos abrir X/Twitter directamente
            if (isMobile) {
              // Guardamos la imagen
              await this.downloadImage(file);
              
              // Mostramos instrucciones
              this.snackBar.open('Imagen guardada. Abre X y comparte la imagen desde tu galería', 'OK', {
                duration: 8000
              });
              
              // Intentamos abrir X/Twitter
              setTimeout(() => {
                if (isIOS) {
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
            
            await this.downloadImage(file);
            this.snackBar.open('Imagen descargada. Puedes adjuntarla manualmente en X', 'OK', {
              duration: 5000
            });
            this.bottomSheetRef.dismiss();
          } catch (error: unknown) {
            console.error('Error compartiendo en X:', error);
            this.handleShareError(error, file, 'X');
          }
          break;
          
        default:
          // Compartir genérico
          try {
            if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
              await navigator.share({
                files: [file],
                text: shareText,
                url: window.location.origin
              });
            } else {
              // Si no podemos compartir archivos, descargamos la imagen
              await this.downloadImage(file);
              this.snackBar.open('Imagen descargada. Puedes compartirla manualmente.', 'OK', {
                duration: 5000
              });
            }
            this.bottomSheetRef.dismiss();
          } catch (error: unknown) {
            console.error('Error compartiendo:', error);
            this.handleShareError(error, file, 'la red social');
          }
      }
    } catch (error) {
      console.error('Error al generar la imagen para compartir:', error);
      
      // Cerrar el indicador de carga si sigue abierto
      loadingSnackBarRef.dismiss();
      
      // Mostrar mensaje de error
      this.snackBar.open('No se pudo generar la imagen. Intente nuevamente.', 'OK', {
        duration: 5000
      });
      
      this.bottomSheetRef.dismiss();
    }
  }
  
  // Método auxiliar para manejar errores de compartir
  private async handleShareError(error: unknown, file: File, platform: string): Promise<void> {
    // Si el error no es una cancelación del usuario, intentamos descargar la imagen
    if ((error as { name?: string }).name !== 'AbortError') {
      try {
        await this.downloadImage(file);
        this.snackBar.open(`Imagen descargada. Compártela manualmente en ${platform}`, 'OK', {
          duration: 5000
        });
      } catch (downloadError) {
        console.error('Error al descargar la imagen:', downloadError);
        this.snackBar.open(`No se pudo compartir en ${platform}. Intente nuevamente.`, 'OK', {
          duration: 3000
        });
      }
    }
    
    this.bottomSheetRef.dismiss();
  }

  copyLink() {
    const url = `${window.location.origin}/motivacion-diaria`;
    navigator.clipboard.writeText(url);
    // Opcional: Mostrar feedback de copiado
    this.bottomSheetRef.dismiss();
  }
} 