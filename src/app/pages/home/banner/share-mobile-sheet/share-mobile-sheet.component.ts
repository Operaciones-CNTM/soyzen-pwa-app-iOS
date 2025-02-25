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
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      
      // Para URLs externas en dispositivos móviles, intentamos usar un proxy CORS si está disponible
      if (isExternalUrl) {
        try {
          // Intentar con cabeceras especiales para evitar problemas de CORS
          const blob = await firstValueFrom(
            this.http.get(imageUrl, { 
              responseType: 'blob',
              headers: {
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0'
              }
            })
          );
          const url = URL.createObjectURL(blob);
          console.log('URL creada para imagen externa:', url);
          return url;
        } catch (corsError) {
          console.error('Error CORS al descargar imagen externa:', corsError);
          
          // Si estamos en desarrollo, podríamos intentar con un proxy CORS
          if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            try {
              // Usar un proxy CORS público (solo para desarrollo)
              const proxyUrl = `https://cors-anywhere.herokuapp.com/${imageUrl}`;
              const proxyBlob = await firstValueFrom(
                this.http.get(proxyUrl, { responseType: 'blob' })
              );
              const url = URL.createObjectURL(proxyBlob);
              console.log('URL creada mediante proxy CORS:', url);
              return url;
            } catch (proxyError) {
              console.error('Error al usar proxy CORS:', proxyError);
              // Continuar con el siguiente método
            }
          }
          
          // Si falla, intentamos cargar la imagen directamente
          throw corsError; // Propagar el error para que se maneje en el siguiente catch
        }
      } else {
        // Para URLs internas, hacemos una solicitud normal
        try {
          const blob = await firstValueFrom(
            this.http.get(imageUrl, { 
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
      
      // Intentar cargar la imagen directamente como fallback
      try {
        console.log('Intentando cargar imagen directamente como fallback');
        
        // En dispositivos móviles, intentamos con una imagen más pequeña
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        
        // Crear una promesa con timeout para evitar bloqueos
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new Image();
          
          // Configurar un timeout más corto para móviles
          const timeoutDuration = isMobile ? 5000 : 10000;
          const timeoutId = setTimeout(() => {
            console.warn('Timeout al cargar la imagen:', imageUrl);
            reject(new Error('Timeout al cargar la imagen'));
          }, timeoutDuration);
          
          // Configurar crossOrigin para manejar CORS
          if (imageUrl.startsWith('http') && !imageUrl.includes(window.location.hostname)) {
            image.crossOrigin = 'anonymous';
          }
          
          image.onload = () => {
            clearTimeout(timeoutId);
            resolve(image);
          };
          
          image.onerror = (err) => {
            clearTimeout(timeoutId);
            reject(err);
          };
          
          image.src = imageUrl;
        });
        
        // Crear un canvas para convertir la imagen a blob
        const canvas = document.createElement('canvas');
        
        // Reducir el tamaño para dispositivos móviles
        const scale = isMobile ? 0.5 : 1.0;
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        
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
        console.log('URL creada mediante canvas:', url);
        
        // Liberar memoria
        canvas.width = 1;
        canvas.height = 1;
        ctx?.clearRect(0, 0, 1, 1);
        
        return url;
      } catch (fallbackError) {
        console.error('Error en fallback de imagen:', fallbackError);
        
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
      
      // En lugar de cargar imágenes por separado, usamos html2canvas para capturar el preview exactamente como se ve
      try {
        // Configuración optimizada para html2canvas
        const options = {
          scale: isMobile ? 1 : 2, // Escala más baja para móviles
          useCORS: true, // Permitir imágenes de otros dominios
          allowTaint: true, // Permitir imágenes que puedan "contaminar" el canvas
          backgroundColor: '#000000', // Fondo negro por defecto
          logging: false, // Desactivar logs para mejorar rendimiento
          imageTimeout: isMobile ? 5000 : 10000, // Timeout más corto para móviles
          removeContainer: true, // Eliminar el contenedor temporal después de usarlo
          foreignObjectRendering: false // Desactivar foreignObject para mejor compatibilidad
        };
        
        // Capturar el contenedor de vista previa
        const canvas = await html2canvas(this.previewContainer.nativeElement, options);
        
        console.log('Canvas generado correctamente con html2canvas');
        
        // Cerrar el indicador de carga antes de la operación potencialmente bloqueante
        loadingSnackBarRef.dismiss();
        
        // Convertir a blob con manejo de errores y optimización para móviles
        const format = isMobile ? 'image/jpeg' : 'image/png'; // JPEG es más ligero para móviles
        const quality = isMobile ? 0.8 : 0.9;
        
        const blob = await new Promise<Blob>((resolve, reject) => {
          // Usar setTimeout para evitar bloquear el hilo principal
          setTimeout(() => {
            try {
              canvas.toBlob(blob => {
                if (blob) resolve(blob);
                else reject(new Error('No se pudo convertir el canvas a blob'));
              }, format, quality);
            } catch (err) {
              reject(err);
            }
          }, 0);
        });
        
        console.log('Imagen generada correctamente:', blob);
        
        // Liberar memoria del canvas
        canvas.width = 1;
        canvas.height = 1;
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, 1, 1);
        
        // Crear el archivo con el formato correcto
        const extension = format === 'image/png' ? 'png' : 'jpg';
        return new File([blob], `soyzen-motivacion.${extension}`, { type: format });
      } catch (html2canvasError) {
        console.error('Error al usar html2canvas:', html2canvasError);
        
        // Si html2canvas falla, volvemos al método de generación manual con los estilos del PreviewMobileComponent
        console.log('Volviendo al método de generación manual de imagen con estilos del preview');
        
        let backgroundTempUrl: string | null = null;
        let logoTempUrl: string | null = null;

        try {
          // Crear URLs temporales usando HttpClient con manejo de errores mejorado
          try {
            // Para dispositivos móviles, intentamos cargar una versión más pequeña de la imagen si está disponible
            if (isMobile && this.data.backgroundImage.includes('?')) {
              backgroundTempUrl = await this.downloadAndCreateTempUrl(`${this.data.backgroundImage}&size=small`);
            } else {
              backgroundTempUrl = await this.downloadAndCreateTempUrl(this.data.backgroundImage);
            }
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
          let backgroundImage: HTMLImageElement | null = null;
          let logoImage: HTMLImageElement | null = null;
          
          try {
            backgroundImage = await this.loadImage(backgroundTempUrl);
            console.log('Imagen de fondo cargada correctamente');
          } catch (error) {
            console.error('Error al cargar imagen de fondo, usando respaldo:', error);
            backgroundImage = null;
          }
          
          try {
            logoImage = await this.loadImage(logoTempUrl);
            console.log('Logo cargado correctamente');
          } catch (error) {
            console.error('Error al cargar logo, creando texto como respaldo:', error);
            logoImage = null;
          }

          // Crear y configurar canvas con tamaño optimizado y proporción 3:4 como en el preview
          const canvas = document.createElement('canvas');
          canvas.width = canvasWidth;
          canvas.height = canvasHeight;
          
          // Usar alpha: false para mejor rendimiento en móviles
          const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: false });
          if (!ctx) {
            throw new Error('No se pudo obtener el contexto del canvas');
          }
          
          // Limpiar el canvas antes de dibujar (mejora rendimiento)
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Dibujar fondo negro como base
          ctx.fillStyle = 'black';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // Dibujar imagen de fondo con manejo de errores
          if (backgroundImage) {
            try {
              // Usar drawImage con parámetros optimizados
              ctx.drawImage(backgroundImage, 0, 0, canvas.width, canvas.height);
              
              // Liberar memoria de la imagen de fondo
              if (isMobile) {
                backgroundImage.src = '';
              }
            } catch (error) {
              console.error('Error al dibujar imagen de fondo:', error);
              // Ya tenemos un fondo negro como respaldo
            }
          }

          // Dibujar gradiente para mejorar legibilidad del texto
          // Usar el mismo gradiente que en el preview-mobile.component.scss
          try {
            const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
            gradient.addColorStop(0, 'rgba(0, 0, 0, 0.00)');
            gradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.80)');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          } catch (error) {
            console.error('Error al crear gradiente:', error);
            // Usar un rectángulo semitransparente como respaldo
            ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }

          // Calcular posiciones para centrar elementos como en el preview-mobile
          // Basado en preview-mobile.component.scss
          const logoWidth = Math.round(canvas.width * 0.35); // Aproximadamente 146.497px en un canvas de 480px
          const logoHeight = Math.round(logoWidth * 0.22); // Mantener proporción (32px / 146.497px)
          const logoX = (canvas.width - logoWidth) / 2;
          const logoY = canvas.height * 0.3; // Posicionado como en el preview
          
          // Dibujar logo
          if (logoImage) {
            try {
              ctx.drawImage(logoImage, logoX, logoY, logoWidth, logoHeight);
              
              // Liberar memoria del logo
              if (isMobile) {
                logoImage.src = '';
              }
            } catch (error) {
              console.error('Error al dibujar logo:', error);
              // Dibujar texto "SoyZen" como respaldo
              ctx.fillStyle = 'white';
              ctx.font = `bold ${Math.round(canvas.height * 0.04)}px Arial`;
              ctx.textAlign = 'center';
              ctx.fillText('SoyZen', canvas.width / 2, logoY + logoHeight / 2);
            }
          } else {
            // Dibujar texto "SoyZen" como respaldo
            ctx.fillStyle = 'white';
            ctx.font = `bold ${Math.round(canvas.height * 0.04)}px Arial`;
            ctx.textAlign = 'center';
            ctx.fillText('SoyZen', canvas.width / 2, logoY + logoHeight / 2);
          }

          // Configurar texto de la cita con el mismo estilo que en preview-mobile.component.scss
          ctx.fillStyle = 'white';
          const fontSize = Math.round(canvas.height * 0.058); // Equivalente a 28px en un canvas de 480px
          ctx.font = `italic ${fontSize}px Helvetica`;
          ctx.textAlign = 'center';
          ctx.letterSpacing = '1.12px'; // Igual que en el CSS
          
          // Dibujar texto con manejo de errores
          try {
            const maxWidth = Math.round(canvas.width * 0.8); // 80% del ancho del canvas
            const text = `"${this.data.quote}"`;
            const words = text.split(' ');
            let line = '';
            let y = canvas.height * 0.6; // Posicionado como en el preview
            const lineHeight = fontSize * 1.28571; // 128.571% como en el CSS (36px / 28px)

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
            
            // Añadir sombra al texto para mejorar legibilidad
            ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
            ctx.shadowBlur = 2;
            ctx.shadowOffsetX = 1;
            ctx.shadowOffsetY = 1;
          } catch (error) {
            console.error('Error al dibujar texto:', error);
            // Dibujar texto simple como respaldo
            ctx.fillText(`"${this.data.quote.substring(0, 50)}..."`, canvas.width / 2, canvas.height * 0.6);
          }
          
          console.log('Canvas generado correctamente');

          // Cerrar el indicador de carga antes de la operación potencialmente bloqueante
          loadingSnackBarRef.dismiss();
          
          // Convertir a blob con manejo de errores y optimización para móviles
          const format = isMobile ? 'image/jpeg' : 'image/png'; // JPEG es más ligero para móviles
          const quality = isMobile ? 0.8 : 0.9;
          
          const blob = await new Promise<Blob>((resolve, reject) => {
            // Usar setTimeout para evitar bloquear el hilo principal
            setTimeout(() => {
              try {
                canvas.toBlob(blob => {
                  if (blob) resolve(blob);
                  else reject(new Error('No se pudo convertir el canvas a blob'));
                }, format, quality);
              } catch (err) {
                reject(err);
              }
            }, 0);
          });

          console.log('Imagen generada correctamente:', blob);

          // Limpiar URLs temporales
          if (backgroundTempUrl && backgroundTempUrl.startsWith('blob:')) {
            try {
              URL.revokeObjectURL(backgroundTempUrl);
              console.log('backgroundTempUrl revocado', backgroundTempUrl);
            } catch (e) {
              console.warn('Error al revocar backgroundTempUrl:', e);
            }
          }
          if (logoTempUrl && logoTempUrl.startsWith('blob:')) {
            try {
              URL.revokeObjectURL(logoTempUrl);
              console.log('logoTempUrl revocado', logoTempUrl);
            } catch (e) {
              console.warn('Error al revocar logoTempUrl:', e);
            }
          }

          // Liberar memoria del canvas
          canvas.width = 1;
          canvas.height = 1;
          ctx.clearRect(0, 0, 1, 1);
          
          // Crear el archivo con el formato correcto
          const extension = format === 'image/png' ? 'png' : 'jpg';
          return new File([blob], `soyzen-motivacion.${extension}`, { type: format });
        } catch (error) {
          console.error('Error en el método de generación manual:', error);
          throw error;
        }
      }
    } catch (error) {
      console.error('Error al generar la imagen:', error);
      
      // Cerrar el indicador de carga si sigue abierto
      loadingSnackBarRef.dismiss();
      
      // Mostrar mensaje de error
      this.snackBar.open('No se pudo generar la imagen. Intente de nuevo.', 'OK', {
        duration: 5000
      });
      
      // Crear una imagen de error como último recurso (versión simplificada para móviles)
      try {
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        const canvasWidth = isMobile ? 400 : 800;
        const canvasHeight = isMobile ? 533 : 1067; // Proporción 3:4
        
        const canvas = document.createElement('canvas');
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;
        const ctx = canvas.getContext('2d', { alpha: false })!;
        
        // Fondo negro
        ctx.fillStyle = 'black';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Texto SoyZen
        ctx.fillStyle = 'white';
        ctx.font = `bold ${Math.round(canvasHeight * 0.05)}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillText('SoyZen', canvas.width / 2, canvas.height * 0.3);
        
        // Texto de la cita (versión corta para evitar problemas)
        ctx.font = `italic ${Math.round(canvasHeight * 0.04)}px Arial`;
        const shortQuote = this.data.quote.length > 50 ? 
                          this.data.quote.substring(0, 50) + '...' : 
                          this.data.quote;
        ctx.fillText(`"${shortQuote}"`, canvas.width / 2, canvas.height * 0.6);
        
        // Usar formato JPEG para móviles (más ligero)
        const format = isMobile ? 'image/jpeg' : 'image/png';
        const quality = isMobile ? 0.7 : 0.9;
        
        const blob = await new Promise<Blob>((resolve, reject) => {
          setTimeout(() => {
            canvas.toBlob(blob => {
              if (blob) resolve(blob);
              else reject(new Error('No se pudo crear imagen de respaldo'));
            }, format, quality);
          }, 0);
        });
        
        // Liberar memoria
        canvas.width = 1;
        canvas.height = 1;
        ctx.clearRect(0, 0, 1, 1);
        
        const extension = format === 'image/png' ? 'png' : 'jpg';
        return new File([blob], `soyzen-motivacion.${extension}`, { type: format });
      } catch (fallbackError) {
        console.error('Error al crear imagen de respaldo:', fallbackError);
        
        // Si todo falla, crear una imagen extremadamente simple
        try {
          const simpleCanvas = document.createElement('canvas');
          simpleCanvas.width = 200;
          simpleCanvas.height = 267; // Proporción 3:4
          const simpleCtx = simpleCanvas.getContext('2d')!;
          simpleCtx.fillStyle = 'black';
          simpleCtx.fillRect(0, 0, 200, 267);
          simpleCtx.fillStyle = 'white';
          simpleCtx.font = '20px Arial';
          simpleCtx.textAlign = 'center';
          simpleCtx.fillText('SoyZen', 100, 80);
          simpleCtx.fillText('Motivación', 100, 120);
          
          const simpleBlob = await new Promise<Blob>((resolve) => {
            simpleCanvas.toBlob(blob => resolve(blob!), 'image/jpeg', 0.5);
          });
          
          return new File([simpleBlob], 'soyzen-simple.jpg', { type: 'image/jpeg' });
        } catch (e) {
          // Si incluso esto falla, lanzar el error original
          throw error;
        }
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