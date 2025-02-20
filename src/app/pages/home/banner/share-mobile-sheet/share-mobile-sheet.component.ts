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

      // 1. Crear canvas y contexto
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = previewElement.offsetWidth;
      canvas.height = previewElement.offsetHeight;

      // 2. Cargar imagen usando una URL proxy
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        // Usar la URL del proxy del servidor
        img.src = `${environment.apiUrl}/proxy-image?url=${encodeURIComponent(this.data.backgroundImage)}`;
      });

      // 3. Dibujar imagen y gradiente
      ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
      
      const gradient = ctx!.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, 'rgba(0, 0, 0, 0.00)');
      gradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.80)');
      ctx!.fillStyle = gradient;
      ctx!.fillRect(0, 0, canvas.width, canvas.height);

      // 4. Dibujar contenido
      const contentCanvas = await html2canvas(previewElement, {
        useCORS: true,
        allowTaint: true,
        background: 'transparent'
      });

      ctx!.drawImage(contentCanvas, 0, 0);

      // 5. Convertir a blob
      const contentBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => {
          if (b) resolve(b);
          else reject(new Error('Failed to create blob'));
        }, 'image/png', 1.0);
      });

      // 6. Crear y compartir el archivo
      const file = new File([contentBlob], 'soyzen-motivation.png', { type: 'image/png' });

      if (platform === 'whatsapp' || platform === 'instagram') {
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
      }

      switch(platform) {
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