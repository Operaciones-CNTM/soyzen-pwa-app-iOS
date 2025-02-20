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

      // Convertir a base64
      const base64Image = canvas.toDataURL('image/png').split(',')[1];

      switch(platform) {
        case 'whatsapp':
        case 'instagram':
          try {
            // Convertir canvas a blob
            const blob = await new Promise<Blob>((resolve) => {
              canvas.toBlob((blob) => resolve(blob!), 'image/png', 1.0);
            });

            // Crear archivo para compartir
            const file = new File([blob], 'soyzen-motivation.png', { type: 'image/png' });

            // Verificar específicamente si podemos compartir archivos
            if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
              await navigator.share({
                files: [file]  // Solo compartir el archivo, sin título ni texto
              });
            } else {
              // Si no podemos compartir archivos, descargar la imagen
              const link = document.createElement('a');
              link.href = URL.createObjectURL(blob);
              link.download = 'soyzen-motivation.png';
              link.click();
            }
          } catch (shareError) {
            console.error('Error sharing:', shareError);
            alert('No se pudo compartir la imagen. Por favor, intenta de nuevo.');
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
      alert(error instanceof Error ? error.message : 'Error al compartir. Por favor intenta de nuevo.');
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