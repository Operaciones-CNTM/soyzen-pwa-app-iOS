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
  isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

  constructor(
    private bottomSheetRef: MatBottomSheetRef<ShareMobileSheetComponent>,
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: { quote: string, backgroundImage: string }
  ) {}

  async shareVia(platform: string) {
    const shareText = `${this.data.quote}\n\nDescubre más en SoyZen: ${window.location.origin}`;
    try {
      const fileExtension = this.data.backgroundImage.split('.').pop()?.toLowerCase() || 'jpg';
      const mimeType = `image/${fileExtension === 'jpg' ? 'jpeg' : fileExtension}`;
      
      // Intentar primero con proxy CORS
      const proxyUrl = `https://cors-anywhere.herokuapp.com/${this.data.backgroundImage}`;
      
      try {
        // Primer intento con proxy
        const response = await fetch(proxyUrl, {
          headers: {
            'Origin': window.location.origin
          }
        });
        const blob = await response.blob();
        const file = new File([blob], `soyzen-motivation.${fileExtension}`, { type: mimeType });
        await this.handleShare(platform, file, shareText);
      } catch (proxyError) {
        console.log('Error con proxy, intentando directamente:', proxyError);
        
        // Segundo intento directo con opciones de CORS
        const directResponse = await fetch(this.data.backgroundImage, {
          mode: 'cors',
          headers: {
            'Access-Control-Allow-Origin': '*'
          }
        });
        const blob = await directResponse.blob();
        const file = new File([blob], `soyzen-motivation.${fileExtension}`, { type: mimeType });
        await this.handleShare(platform, file, shareText);
      }

    } catch (error) {
      console.error('Error al compartir:', error);
      // Fallback a compartir solo texto y URL
      if (navigator.share) {
        try {
          await navigator.share({
            text: shareText,
            url: this.data.backgroundImage
          });
        } catch (shareError) {
          console.error('Error al compartir texto:', shareError);
        }
      }
    }
  }

  private async handleShare(platform: string, file: File, shareText: string) {
    switch (platform) {
      case 'whatsapp':
        if (this.isIOS) {
          window.location.href = `whatsapp://send?text=${encodeURIComponent(shareText + '\n' + this.data.backgroundImage)}`;
        } else if (navigator.share) {
          await navigator.share({
            files: [file],
            text: shareText
          });
        } else {
          window.open(`https://wa.me/?text=${encodeURIComponent(shareText + '\n' + this.data.backgroundImage)}`);
        }
        break;

      case 'facebook':
        if (this.isIOS) {
          window.location.href = `fb://share?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(this.data.backgroundImage)}`;
        } else {
          window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(this.data.backgroundImage)}&quote=${encodeURIComponent(shareText)}`);
        }
        break;

      case 'instagram':
        if (this.isIOS) {
          window.location.href = `instagram://library?AssetPath=${encodeURIComponent(this.data.backgroundImage)}`;
          // Fallback después de un pequeño delay si no se abre Instagram
          setTimeout(() => {
            if (navigator.share) {
              navigator.share({
                files: [file],
                text: shareText
              });
            }
          }, 500);
        } else if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            text: shareText
          });
        }
        break;

      case 'x':
        if (this.isIOS) {
          window.location.href = `twitter://post?message=${encodeURIComponent(shareText + '\n' + this.data.backgroundImage)}`;
        } else {
          window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(this.data.backgroundImage)}`);
        }
        break;

      default:
        if (navigator.share) {
          await navigator.share({
            files: [file],
            text: shareText,
            url: this.data.backgroundImage
          });
        }
    }
    this.bottomSheetRef.dismiss();
  }

  copyLink() {
    const url = `${window.location.origin}/motivacion-diaria`;
    navigator.clipboard.writeText(url);
    // Mostrar feedback
    alert('Enlace copiado al portapapeles');
    this.bottomSheetRef.dismiss();
  }
}