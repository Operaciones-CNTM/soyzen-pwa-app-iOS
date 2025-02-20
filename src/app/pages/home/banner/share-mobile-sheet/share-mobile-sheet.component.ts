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

      const canvas = await html2canvas(previewElement, {
        useCORS: true,
        allowTaint: true,
        logging: false
      });

      switch(platform) {
        case 'whatsapp':
        case 'instagram':
          try {
            const blob = await new Promise<Blob>((resolve) => {
              canvas.toBlob((blob) => resolve(blob!), 'image/png', 0.95);
            });

            if (navigator.share && navigator.canShare && navigator.canShare({ files: [new File([blob], 'soyzen-motivation.png', { type: 'image/png' })] })) {
              await navigator.share({
                files: [new File([blob], 'soyzen-motivation.png', { type: 'image/png' })]
              });
            } else {
              const dataUrl = canvas.toDataURL('image/png', 0.95);
              const shareUrl = platform === 'whatsapp' 
                ? `whatsapp://send?text=${encodeURIComponent('Motivación Diaria - SoyZen')}&image=${encodeURIComponent(dataUrl)}`
                : `instagram://library?AssetPath=${encodeURIComponent(dataUrl)}`;

              window.location.href = shareUrl;

              setTimeout(() => {
                const link = document.createElement('a');
                link.href = dataUrl;
                link.download = 'soyzen-motivation.png';
                link.click();

                setTimeout(() => {
                  window.location.href = platform === 'whatsapp' ? 'whatsapp://send' : 'instagram://camera';
                }, 500);
              }, 100);
            }
          } catch (shareError) {
            console.error('Error sharing:', shareError);
            const link = document.createElement('a');
            link.href = canvas.toDataURL('image/png', 0.95);
            link.download = 'soyzen-motivation.png';
            link.click();

            setTimeout(() => {
              window.location.href = platform === 'whatsapp' ? 'whatsapp://send' : 'instagram://camera';
            }, 500);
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