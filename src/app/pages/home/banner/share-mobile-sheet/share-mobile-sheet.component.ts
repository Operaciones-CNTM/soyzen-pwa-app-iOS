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

  async shareVia(platform: string) {
    try {
      const file = await this.generateImage();
      const shareText = `${this.data.quote}\n\nDescubre más en SoyZen: ${window.location.origin}`;
      
      switch (platform) {
        case 'whatsapp':
          if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
            try {
              await navigator.share({
                files: [file],
                text: shareText
              });
              this.bottomSheetRef.dismiss();
            } catch (error: unknown) {
              if ((error as { name?: string }).name === 'AbortError') {
                // El usuario canceló la acción de compartir - no hacemos nada
                return;
              }
              // Si es otro tipo de error, intentamos el fallback
              const waText = `${shareText}\n${this.data.backgroundImage}`;
              const waUrl = `https://wa.me/?text=${encodeURIComponent(waText)}`;
              window.open(waUrl, '_blank');
            }
          } else {
            const waText = `${shareText}\n${this.data.backgroundImage}`;
            const waUrl = `https://wa.me/?text=${encodeURIComponent(waText)}`;
            window.open(waUrl, '_blank');
          }
          break;
        // ... resto de los casos ...
      }
    } catch (error) {
      console.error('Error al compartir:', error);
      // Fallback a compartir solo texto
      const shareText = `${this.data.quote}\n\nDescubre más en SoyZen: ${window.location.origin}`;
      if (navigator.share) {
        try {
          await navigator.share({
            text: shareText,
            url: this.data.backgroundImage
          });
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
      }
    }
  }

  copyLink() {
    const url = `${window.location.origin}/motivacion-diaria`;
    navigator.clipboard.writeText(url);
    // Opcional: Mostrar feedback de copiado
    this.bottomSheetRef.dismiss();
  }
} 