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

  async shareVia(platform: string) {
    try {
      const previewElement = document.querySelector('.preview-image') as HTMLElement;
      if (!previewElement) {
        throw new Error('Preview element not found');
      }

      // 1. Asegurarnos que la imagen de fondo está cargada
      const backgroundImage = new Image();
      backgroundImage.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => {
        backgroundImage.onload = resolve;
        backgroundImage.onerror = reject;
        backgroundImage.src = this.data.backgroundImage;
      });

      // 2. Crear un canvas temporal con las dimensiones exactas
      const tempCanvas = document.createElement('canvas');
      const ctx = tempCanvas.getContext('2d');
      tempCanvas.width = previewElement.offsetWidth;
      tempCanvas.height = previewElement.offsetHeight;

      // 3. Dibujar la imagen de fondo
      ctx?.drawImage(backgroundImage, 0, 0, tempCanvas.width, tempCanvas.height);

      // 4. Capturar el contenido
      let resultCanvas = await html2canvas(previewElement, {
        useCORS: true,
        allowTaint: true,
        logging: false
      });

      // Usar el canvas temporal que ya tiene el fondo
      ctx?.drawImage(resultCanvas, 0, 0);
      resultCanvas = tempCanvas;

      switch(platform) {
        case 'whatsapp':
        case 'instagram':
          try {
            const blob = await new Promise<Blob>((resolve) => {
              resultCanvas.toBlob((blob) => resolve(blob!), 'image/png', 1.0);
            });

            const file = new File([blob], 'soyzen-motivation.png', { type: 'image/png' });

            if (navigator.share && navigator.canShare({ files: [file] })) {
              await navigator.share({
                files: [file],
                title: 'Compartir en WhatsApp',
                text: 'Motivación Diaria - SoyZen',
                url: 'whatsapp://send'
              });
            } else {
              const link = document.createElement('a');
              link.href = URL.createObjectURL(blob);
              link.download = 'soyzen-motivation.png';
              link.click();

              setTimeout(() => {
                window.location.href = platform === 'whatsapp' ? 'whatsapp://send' : 'instagram://camera';
              }, 500);
            }
          } catch (shareError) {
            console.error('Error sharing:', shareError);
            alert('No se pudo compartir la imagen. Por favor, intenta de nuevo.');
          }
          break;

        case 'facebook':
          window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.origin + '/motivacion-diaria')}`);
          break;

        case 'x':
          window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(this.data.quote)}&url=${encodeURIComponent(window.location.origin + '/motivacion-diaria')}`);
          break;
      }
    } catch (error: unknown) {
      console.error('Error al compartir:', error);
      alert('Error al compartir. Por favor intenta de nuevo.');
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