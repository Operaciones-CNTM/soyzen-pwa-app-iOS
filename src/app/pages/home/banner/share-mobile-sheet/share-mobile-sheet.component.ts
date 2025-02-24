import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatBottomSheetRef, MAT_BOTTOM_SHEET_DATA } from '@angular/material/bottom-sheet';
import html2canvas from 'html2canvas';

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

      const canvas = await html2canvas(previewElement, {
        useCORS: true,
        allowTaint: true,
        logging: false,
        width: previewElement.offsetWidth * 2,
        height: previewElement.offsetHeight * 2
      });

      const imageUrl = canvas.toDataURL('image/png');
      const blob = await (await fetch(imageUrl)).blob();
      const file = new File([blob], 'soyzen-motivation.png', { type: 'image/png' });

      // Texto para compartir
      const shareText = `${this.data.quote}\n\nDescubre más en SoyZen: ${window.location.origin}`;

      switch (platform) {
        case 'whatsapp':
          window.open(`whatsapp://send?text=${encodeURIComponent(shareText)}`);
          break;

        case 'facebook':
          // Facebook no permite compartir directamente, usamos el diálogo de compartir
          window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`);
          break;

        case 'instagram':
          // Instagram requiere la app instalada
          if (navigator.share) {
            await navigator.share({
              files: [file],
              text: shareText
            });
          }
          break;

        case 'x':
          window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`);
          break;

        default:
          // Compartir general usando Web Share API
          if (navigator.share) {
            await navigator.share({
              files: [file],
              text: shareText,
              url: window.location.href
            });
          }
      }

      this.bottomSheetRef.dismiss();
    } catch (error) {
      console.error('Error al compartir:', error);
      // Intentar compartir solo el texto si falla la imagen
      const shareText = `${this.data.quote}\n\nDescubre más en SoyZen: ${window.location.origin}`;
      
      if (navigator.share) {
        try {
          await navigator.share({
            text: shareText,
            url: window.location.href
          });
        } catch (shareError) {
          console.error('Error al compartir texto:', shareError);
        }
      }
    }
  }

  copyLink() {
    const url = `${window.location.origin}/motivacion-diaria`;
    navigator.clipboard.writeText(url);
    // Mostrar feedback
    alert('Enlace copiado al portapapeles');
    this.bottomSheetRef.dismiss();
  }
} 