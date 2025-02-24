import { Component, inject, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatBottomSheetRef, MAT_BOTTOM_SHEET_DATA } from '@angular/material/bottom-sheet';
import { saveAs } from 'file-saver';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-share-mobile-sheet',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './share-mobile-sheet.component.html',
  styleUrls: ['./share-mobile-sheet.component.scss']
})
export class ShareMobileSheetComponent {
  isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  private http = inject(HttpClient);
  constructor(
    private bottomSheetRef: MatBottomSheetRef<ShareMobileSheetComponent>,
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: { quote: string, backgroundImage: string },
  ) {}

  async shareVia(platform: string) {
    console.log('Iniciando shareVia con plataforma:', platform);
    const shareText = `${this.data.quote}\n\nDescubre más en SoyZen: ${window.location.origin}`;
    try {
      console.log('Intentando descargar imagen:', this.data.backgroundImage);
      const fileExtension = this.data.backgroundImage.split('.').pop()?.toLowerCase() || 'jpg';
      const mimeType = `image/${fileExtension === 'jpg' ? 'jpeg' : fileExtension}`;

      const imageBlob = await firstValueFrom(
        this.http.get(this.data.backgroundImage, { responseType: 'blob' })
      );
      console.log('Blob obtenido:', imageBlob);

      const file = new File([imageBlob], `soyzen-motivation.${fileExtension}`, { type: mimeType });
      console.log('File creado:', file);
      
      await this.handleShare(platform, file, shareText);

    } catch (error) {
      console.error('Error en shareVia:', error);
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

  private async downloadImage(url: string): Promise<Blob> {
    try {
      const response = await firstValueFrom(
        this.http.get(url, { responseType: 'blob' })
      );
      return response;
    } catch (error) {
      console.error('Error descargando imagen:', error);
      throw error;
    }
  }

  private async handleShare(platform: string, file: File, shareText: string) {
    console.log('handleShare iniciado:', { platform, file, shareText });
    
    switch (platform) {
      case 'whatsapp':
        if (this.isIOS) {
          console.log('WhatsApp iOS');
          const whatsappUrl = `whatsapp://send?text=${encodeURIComponent(shareText)}&media=${encodeURIComponent(this.data.backgroundImage)}`;
          console.log('URL WhatsApp iOS:', whatsappUrl);
          window.location.href = whatsappUrl;
          setTimeout(() => {
            const fallbackUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText + '\n' + this.data.backgroundImage)}`;
            console.log('Fallback WhatsApp URL:', fallbackUrl);
            window.location.href = fallbackUrl;
          }, 500);
        } else {
          console.log('WhatsApp Android');
          const intentUrl = `intent://send?text=${encodeURIComponent(shareText + '\n' + this.data.backgroundImage)}#Intent;package=com.whatsapp;scheme=whatsapp;end`;
          console.log('URL WhatsApp Android:', intentUrl);
          window.location.href = intentUrl;
        }
        break;

      case 'facebook':
        console.log('Facebook share iniciado');
        if (this.isIOS) {
          console.log('Facebook iOS');
          const fbUrl = `fb://share?text=${encodeURIComponent(shareText)}&href=${encodeURIComponent(this.data.backgroundImage)}`;
          console.log('URL Facebook iOS:', fbUrl);
          window.location.href = fbUrl;
        } else {
          console.log('Facebook Web');
          const quote = `${shareText}\n${this.data.backgroundImage}`;
          const fbWebUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(this.data.backgroundImage)}&quote=${encodeURIComponent(quote)}`;
          console.log('URL Facebook Web:', fbWebUrl);
          window.open(fbWebUrl);
        }
        break;

      case 'instagram':
        console.log('Instagram share iniciado');
        try {
          if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
            console.log('Usando Web Share API para Instagram');
            await navigator.share({
              files: [file],
              text: shareText
            });
          } else {
            console.log('Usando URL scheme para Instagram');
            const instagramUrl = this.isIOS 
              ? `instagram://library?AssetPath=${encodeURIComponent(this.data.backgroundImage)}&InstagramCaption=${encodeURIComponent(shareText)}`
              : `intent://instagram.com/_n/mainfeed#Intent;package=com.instagram.android;scheme=https;end`;
            
            console.log('URL Instagram:', instagramUrl);
            window.location.href = instagramUrl;
            
            setTimeout(() => {
              console.log('Fallback a Instagram web');
              window.location.href = 'https://instagram.com';
            }, 2000);
          }
        } catch (error) {
          console.error('Error en Instagram share:', error);
          window.location.href = 'https://instagram.com';
        }
        break;

      case 'x':
        if (this.isIOS) {
          window.location.href = `twitter://post?message=${encodeURIComponent(shareText)}&url=${encodeURIComponent(this.data.backgroundImage)}`;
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
    console.log('Compartir completado');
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