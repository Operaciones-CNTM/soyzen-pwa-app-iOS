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
        throw new Error('No se encontró el elemento a compartir');
      }

      // 1. Capturar el elemento directamente
      const canvas = await html2canvas(previewElement, {
        useCORS: true,
        allowTaint: false,
        logging: true,
        width: previewElement.offsetWidth * 2,  // Mejor calidad
        height: previewElement.offsetHeight * 2
      });

      // 2. Convertir a blob y compartir
      canvas.toBlob(async (blob) => {
        if (!blob) {
          throw new Error('Error al generar la imagen');
        }

        const file = new File([blob], 'soyzen-motivation.png', { type: blob.type });
        const shareData = {
          files: [file],
          title: platform === 'whatsapp' ? 'Compartir en WhatsApp' : 'Compartir en Instagram'
        };

        if (navigator.canShare(shareData)) {
          try {
            await navigator.share(shareData);
          } catch (err: any) {
            if (err.name !== 'AbortError') {
              throw err;
            }
          }
        } else {
          // Fallback para navegadores que no soportan sharing
          const link = document.createElement('a');
          link.href = URL.createObjectURL(blob);
          link.download = 'soyzen-motivation.png';
          link.click();
        }
      }, 'image/png', 1.0);

    } catch (error) {
      console.error('Error al compartir:', error);
      alert('Error al compartir. Por favor intenta de nuevo.');
    }
  }

  copyLink() {
    const url = `${window.location.origin}/motivacion-diaria`;
    navigator.clipboard.writeText(url);
    // Opcional: Mostrar feedback de copiado
    this.bottomSheetRef.dismiss();
  }
} 