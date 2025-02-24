import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatBottomSheetRef, MAT_BOTTOM_SHEET_DATA } from '@angular/material/bottom-sheet';
import html2canvas from 'html2canvas';
import { environment } from '../../../../../environments/environment';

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
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: { quote: string, backgroundImage: string }
  ) {}

  private async loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  }

  async generateImage(): Promise<File> {
    try {
      // Cargar la imagen primero
      const backgroundImage = await this.loadImage(this.data.backgroundImage);
      const logoImage = await this.loadImage('assets/images/logoSZWhite.svg');
      console.log('backgroundImage', backgroundImage);
      console.log('logoImage', logoImage);
      // Crear canvas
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

      // Convertir a blob
      const blob = await new Promise<Blob>(resolve => {
        canvas.toBlob(blob => resolve(blob!), 'image/png', 1.0);
      });

      console.log('Imagen generada:', blob);

      return new File([blob], 'soyzen-motivation.png', { type: 'image/png' });

    } catch (error) {
      console.error('Error al generar la imagen:', error);
      throw error;
    }
  }

  async shareVia(platform: string) {
  
      try {
        const file = await this.generateImage();
        await navigator.share({ files: [file] });

      } catch (err) {
        console.error('Error con la imagen:', err);
        // Si falla, intentar compartir sin la imagen de fondo
        const previewElement = document.querySelector('.preview-image') as HTMLElement;
        if (!previewElement) {
          throw new Error('No se encontró el elemento a compartir');
        }
        const canvas = await html2canvas(previewElement, {
          useCORS: true,
          allowTaint: false,
          logging: true,
     
        });

        canvas.toBlob(async (blob) => {
          if (blob) {
            const file = new File([blob], 'soyzen-motivation.png', { type: blob.type });
            await navigator.share({ files: [file] });
          }
        }, 'image/png', 1.0);
      }

   
  }

  copyLink() {
    const url = `${window.location.origin}/motivacion-diaria`;
    navigator.clipboard.writeText(url);
    // Opcional: Mostrar feedback de copiado
    this.bottomSheetRef.dismiss();
  }
} 