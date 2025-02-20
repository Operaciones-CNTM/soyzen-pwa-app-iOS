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

      // 1. Primero cargar la imagen con CORS habilitado
      const img = new Image();
      img.crossOrigin = "anonymous";
      
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        // Agregar timestamp para evitar cache
        img.src = `${this.data.backgroundImage}?t=${Date.now()}`;
      });

      // 2. Capturar con html2canvas
      const canvas = await html2canvas(previewElement, {
        useCORS: true,
        allowTaint: false,
        logging: true,
        proxy: environment.urlMedia // Usar proxy para las imágenes
      });

      // 2. Convertir a blob
      const blob = await new Promise<Blob>((resolve, reject) => {
        try {
          canvas.toBlob((b) => {
            if (b) resolve(b);
            else reject(new Error('Failed to create blob'));
          }, 'image/png');
        } catch (e) {
          reject(e);
        }
      });

      // 3. Crear archivo
      const file = new File([blob], 'soyzen-motivation.png', { type: 'image/png' });

      switch(platform) {
        case 'whatsapp':
        case 'instagram':
          if (!navigator.share) {
            throw new Error('Web Share API no está disponible');
          }

          if (!navigator.canShare({ files: [file] })) {
            throw new Error('No se puede compartir archivos');
          }

          await navigator.share({
            files: [file],
            title: platform === 'whatsapp' ? 'Compartir en WhatsApp' : 'Compartir en Instagram'
          });
          break;

        case 'facebook':
          window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.origin + '/motivacion-diaria')}`);
          break;

        case 'x':
          window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(this.data.quote)}&url=${encodeURIComponent(window.location.origin + '/motivacion-diaria')}`);
          break;
      }

    } catch (error) {
      console.error('Error detallado:', error);
      
      // Mostrar mensaje más específico
      if (error instanceof Error) {
        alert(`Error: ${error.message}`);
      } else {
        alert('Error al compartir. Por favor intenta de nuevo.');
      }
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