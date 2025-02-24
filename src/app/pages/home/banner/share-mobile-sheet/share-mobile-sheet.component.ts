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
  async generateImage(): Promise<File> {
    try {
      // Crear un contenedor temporal con el estilo del fullscreen-dialog
      const tempDiv = document.createElement('div');
      tempDiv.style.cssText = `
        position: fixed;
        left: -9999px;
        width: 1080px;
        height: 1080px;
        background-color: black;
        display: flex;
        align-items: center;
        justify-content: center;
      `;

      // Crear el contenido con el estilo exacto del fullscreen-dialog
      tempDiv.innerHTML = `
        <div class="share-capture" style="
          width: 100%;
          height: 100%;
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background-image: linear-gradient(180deg, rgba(0, 0, 0, 0.00) 0%, rgba(0, 0, 0, 0.80) 70%), url('${this.data.backgroundImage}');
          background-position: center;
          background-size: cover;
          padding: 40px;
          box-sizing: border-box;
        ">
          <img 
            src="assets/images/logoSZWhite.svg" 
            alt="Soy Zen" 
            style="
              width: 183px;
              height: 40px;
              margin-bottom: 72px;
              object-fit: contain;
            "
          >
          <h2 style="
            color: white;
            text-align: center;
            font-family: Helvetica, sans-serif;
            font-size: 36px;
            font-style: italic;
            font-weight: 400;
            line-height: 48px;
            letter-spacing: 1.44px;
            max-width: 601px;
            margin: 0;
            padding: 0 20px;
          ">"${this.data.quote}"</h2>
        </div>
      `;

      // Agregar al DOM temporalmente
      document.body.appendChild(tempDiv);

      try {
        // Capturar con html2canvas
        const canvas = await html2canvas(tempDiv.querySelector('.share-capture')!, {
          useCORS: true,
          allowTaint: true,
          width: 1080,
          height: 1080,
          logging: false
        });

        // Convertir a blob con máxima calidad
        const blob = await new Promise<Blob>(resolve => {
          canvas.toBlob(blob => resolve(blob!), 'image/png', 1.0);
        });

        console.log('Imagen generada:', blob);

        // Limpiar el DOM
        document.body.removeChild(tempDiv);

        // Crear y retornar el archivo
        return new File([blob], 'soyzen-motivation.png', { type: 'image/png' });

      } catch (error) {
        document.body.removeChild(tempDiv);
        throw error;
      }
    } catch (error) {
      console.error('Error al generar la imagen:', error);
      throw error;
    }
  }
  async shareVia(platform: string) {
  
     
      try {
        const file = await this.generateImage();
        await navigator.share({ files: [file] });

      } catch (err) {
        console.error('Error con la imagen:', err);
        // Si falla, intentar compartir sin la imagen de fondo
        const previewElement = document.querySelector('.preview-image') as HTMLElement;
        if (!previewElement) {
          throw new Error('No se encontró el elemento a compartir');
        }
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

   
  }

  copyLink() {
    const url = `${window.location.origin}/motivacion-diaria`;
    navigator.clipboard.writeText(url);
    // Opcional: Mostrar feedback de copiado
    this.bottomSheetRef.dismiss();
  }
} 