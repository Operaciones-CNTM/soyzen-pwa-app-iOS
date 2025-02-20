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

      // 1. Primero cargar la imagen con CORS
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      try {
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          // Usar un proxy CORS
          const proxyUrl = 'https://images.weserv.nl/?url=' + encodeURIComponent(this.data.backgroundImage);
          img.src = proxyUrl;
        });

        // 2. Crear un canvas temporal y dibujar la imagen
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = previewElement.offsetWidth * 2;
        tempCanvas.height = previewElement.offsetHeight * 2;
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx?.drawImage(img, 0, 0, tempCanvas.width, tempCanvas.height);

        // 3. Capturar el contenido
        const canvas = await html2canvas(previewElement, {
          useCORS: true,
          allowTaint: false,
          logging: true,
          width: previewElement.offsetWidth * 2,
          height: previewElement.offsetHeight * 2,
      
        });

        // 4. Combinar los canvas
        tempCtx?.drawImage(canvas, 0, 0);

        // 5. Convertir a blob y compartir
        const blob = await new Promise<Blob>((resolve, reject) => {
          tempCanvas.toBlob((b) => b ? resolve(b) : reject(), 'image/png', 1.0);
        });

        const file = new File([blob], 'soyzen-motivation.png', { type: 'image/png' });
        await navigator.share({ files: [file] });

      } catch (err) {
        console.error('Error con la imagen:', err);
        // Si falla, intentar compartir sin la imagen de fondo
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