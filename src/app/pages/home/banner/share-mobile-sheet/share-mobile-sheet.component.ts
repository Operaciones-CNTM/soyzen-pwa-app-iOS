import { Component, inject, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatBottomSheetRef, MAT_BOTTOM_SHEET_DATA } from '@angular/material/bottom-sheet';
import { saveAs } from 'file-saver';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import html2canvas from 'html2canvas';
import { MetaService } from '@shared/services/meta.service';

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
    private metaService: MetaService
  ) {}

  private async generateShareImage(): Promise<File> {
    // Crear un contenedor temporal
    console.log('Generando imagen para compartir');
    const tempDiv = document.createElement('div');
    tempDiv.style.position = 'absolute';
    tempDiv.style.left = '-9999px';
    tempDiv.style.top = '-9999px';
    tempDiv.style.width = '1080px'; // Tamaño fijo para mejor calidad
    tempDiv.style.height = '1080px';
    
    // Crear el contenido similar al fullscreen-dialog
    tempDiv.innerHTML = `
      <div class="share-capture" style="
        width: 100%;
        height: 100%;
        background-image: linear-gradient(180deg, rgba(0, 0, 0, 0.00) 0%, rgba(0, 0, 0, 0.80) 70%), url('${this.data.backgroundImage}');
        background-size: cover;
        background-position: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 40px;
        box-sizing: border-box;
      ">
        <img src="assets/images/logoSZWhite.svg" alt="Soy Zen" style="
          width: 183px;
          height: 40px;
          margin-bottom: 72px;
        ">
        <p style="
          color: white;
          font-family: Helvetica, sans-serif;
          font-size: 36px;
          font-style: italic;
          font-weight: 400;
          line-height: 48px;
          letter-spacing: 1.44px;
          text-align: center;
          margin: 0;
          padding: 0 20px;
        ">"${this.data.quote}"</p>
      </div>
    `;

    // Agregar al DOM temporalmente
    document.body.appendChild(tempDiv);

    try {
      // Capturar con html2canvas
      const canvas = await html2canvas(tempDiv.querySelector('.share-capture')!, {
        useCORS: true,
        allowTaint: true,
        width: 2160,
        height: 2160
      });

      // Convertir a File
      const blob = await new Promise<Blob>(resolve => {
        canvas.toBlob(blob => resolve(blob!), 'image/png', 1.0);
      });
      console.log('Imagen generada:', blob);
      // Limpiar
      document.body.removeChild(tempDiv);

      return new File([blob], 'soyzen-motivation.png', { type: 'image/png' });
    } catch (error) {
      document.body.removeChild(tempDiv);
      throw error;
    }
  }

  async shareVia(platform: string) {
    const shareText = `${this.data.quote}\n\nDescubre más en SoyZen: ${window.location.origin}`;
    try {
      // Generar la imagen para compartir
      const file = await this.generateShareImage();
      await this.handleShare(platform, file, shareText);
    } catch (error) {
      console.error('Error al generar imagen:', error);
      // Fallback a compartir solo texto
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
    // Configurar meta tags antes de compartir
    this.metaService.setShareMetaTags({
      quote: this.data.quote,
      image: this.data.backgroundImage,
      url: window.location.href
    });

    console.log('handleShare iniciado:', { platform, file, shareText });
    
    switch (platform) {
      case 'whatsapp':
        console.log('WhatsApp share iniciado');
        try {
          if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
            // Si podemos usar Web Share API con archivos
            console.log('Usando Web Share API para WhatsApp');
            await navigator.share({
              files: [file],
              text: shareText
            });
          } else {
            // Fallback: Usar wa.me con el enlace de la imagen
            console.log('Usando wa.me como fallback');
            const waText = `${shareText}\n${this.data.backgroundImage}`;
            const waUrl = `https://wa.me/?text=${encodeURIComponent(waText)}`;
            
            if (this.isIOS) {
              window.location.href = `whatsapp://send?text=${encodeURIComponent(waText)}`;
              setTimeout(() => {
                window.location.href = waUrl;
              }, 500);
            } else {
              window.open(waUrl, '_blank');
            }
          }
        } catch (error) {
          console.error('Error compartiendo en WhatsApp:', error);
          // Último fallback: Abrir WhatsApp web
          window.open('https://web.whatsapp.com', '_blank');
        }
        break;

      case 'facebook':
        console.log('Facebook share iniciado');
        if (this.isIOS) {
          console.log('Facebook iOS');
          // Para iOS intentamos abrir la app directamente
          const fbUrl = `fb://share?text=${encodeURIComponent(this.data.quote)}&href=${encodeURIComponent(this.data.backgroundImage)}`;
          console.log('URL Facebook iOS:', fbUrl);
          window.location.href = fbUrl;
          
          // Fallback a la versión web después de un delay
          setTimeout(() => {
            const quote = `${this.data.quote}\n\n${shareText}`;
            const fbWebUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(this.data.backgroundImage)}&quote=${encodeURIComponent(quote)}`;
            window.open(fbWebUrl, '_blank');
          }, 500);
        } else {
          console.log('Facebook Web');
          // Versión mejorada del sharer.php
          const quote = `${this.data.quote}\n\n${shareText}`;
          const fbWebUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(this.data.backgroundImage)}&quote=${encodeURIComponent(quote)}`;
          console.log('URL Facebook Web:', fbWebUrl);
          window.open(fbWebUrl, '_blank');
        }
        break;

      case 'instagram':
        console.log('Instagram share iniciado');
        try {
          if (this.isIOS) {
            // iOS: Intentar abrir Instagram directamente
            window.location.href = `instagram://library?AssetPath=${encodeURIComponent(this.data.backgroundImage)}`;
            
            // Fallback a navegador después de un delay
            setTimeout(() => {
              window.open('https://instagram.com', '_blank');
            }, 2000);
          } else {
            // Android: Usar intent
            const intentUrl = `intent://instagram.com/share?url=${encodeURIComponent(this.data.backgroundImage)}#Intent;package=com.instagram.android;scheme=https;end`;
            window.location.href = intentUrl;
            
            // Fallback si falla el intent
            setTimeout(() => {
              if (navigator.share) {
                navigator.share({
                  files: [file],
                  text: shareText
                }).catch(() => {
                  window.open('https://instagram.com', '_blank');
                });
              } else {
                window.open('https://instagram.com', '_blank');
              }
            }, 1000);
          }
        } catch (error) {
          console.error('Error en Instagram share:', error);
          window.open('https://instagram.com', '_blank');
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

    // Limpiar meta tags después de compartir
    setTimeout(() => {
      this.metaService.clearShareMetaTags();
    }, 2000);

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