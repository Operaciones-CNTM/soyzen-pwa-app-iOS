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
      // Texto para compartir
      const shareText = `${this.data.quote}\n\nDescubre más en SoyZen: ${window.location.origin}`;
      
      // Obtenemos la extensión del archivo de la URL
      const fileExtension = this.data.backgroundImage.split('.').pop()?.toLowerCase() || 'jpg';
      const mimeType = `image/${fileExtension === 'jpg' ? 'jpeg' : fileExtension}`;
      
      // Convertimos la imagen URL a File
      const response = await fetch(this.data.backgroundImage);
      const blob = await response.blob();
      const file = new File([blob], `soyzen-motivation.${fileExtension}`, { type: mimeType });

      switch (platform) {
        case 'whatsapp':
          if (navigator.share) {
            await navigator.share({
              files: [file],
              text: shareText
            });
          } else {
            window.open(`whatsapp://send?text=${encodeURIComponent(shareText + '\n' + this.data.backgroundImage)}`);
          }
          break;

        case 'facebook':
          window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(this.data.backgroundImage)}&quote=${encodeURIComponent(shareText)}`);
          break;

        case 'instagram':
          if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              files: [file],
              text: shareText
            });
          } else {
            window.location.href = `instagram://library?AssetPath=${encodeURIComponent(this.data.backgroundImage)}`;
          }
          break;

        case 'x':
          window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(this.data.backgroundImage)}`);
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
    } catch (error) {
      console.error('Error al compartir:', error);
      // Fallback: compartir solo texto y URL
      const shareText = `${this.data.quote}\n\nDescubre más en SoyZen: ${window.location.origin}`;
      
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

  copyLink() {
    const url = `${window.location.origin}/motivacion-diaria`;
    navigator.clipboard.writeText(url);
    // Mostrar feedback
    alert('Enlace copiado al portapapeles');
    this.bottomSheetRef.dismiss();
  }
}