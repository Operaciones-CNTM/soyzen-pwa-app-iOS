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
      // 1. Crear canvas
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      // Dimensiones fijas para mejor calidad
      canvas.width = 1080;  // Ancho estándar para redes sociales
      canvas.height = 1350; // Proporción 4:5 para Instagram
      
      // 2. Cargar imagen de fondo
      const backgroundImage = new Image();
      await new Promise((resolve) => {
        backgroundImage.onload = resolve;
        // Usar base64 de una imagen por defecto si falla la carga
        backgroundImage.src = this.data.backgroundImage;
        backgroundImage.onerror = () => {
          backgroundImage.src = 'assets/images/default-background.jpg';
        };
      });

      // 3. Dibujar fondo
      ctx?.drawImage(backgroundImage, 0, 0, canvas.width, canvas.height);

      // 4. Agregar gradiente
      const gradient = ctx!.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, 'rgba(0, 0, 0, 0.00)');
      gradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.80)');
      ctx!.fillStyle = gradient;
      ctx!.fillRect(0, 0, canvas.width, canvas.height);

      // 5. Agregar logo
      const logo = new Image();
      await new Promise((resolve) => {
        logo.onload = resolve;
        logo.src = 'assets/images/logoSZWhite.svg';
      });
      ctx?.drawImage(logo, canvas.width/2 - 150, 100, 300, 65);

      // 6. Agregar texto
      ctx!.fillStyle = 'white';
      ctx!.font = 'italic 48px Helvetica';
      ctx!.textAlign = 'center';
      
      // Dividir texto en líneas
      const words = this.data.quote.split(' ');
      let line = '';
      let lines = [];
      const maxWidth = canvas.width - 100;
      
      words.forEach(word => {
        const testLine = line + word + ' ';
        if (ctx!.measureText(testLine).width > maxWidth) {
          lines.push(line);
          line = word + ' ';
        } else {
          line = testLine;
        }
      });
      lines.push(line);

      // Dibujar texto centrado
      lines.forEach((line, i) => {
        ctx?.fillText(line, canvas.width/2, canvas.height/2 + (i * 60));
      });

      // 7. Convertir y compartir
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => b ? resolve(b) : reject(), 'image/png', 1.0);
      });

      const file = new File([blob], 'soyzen-motivation.png', { type: 'image/png' });

      if (platform === 'whatsapp' || platform === 'instagram') {
        await navigator.share({ files: [file] });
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
      console.error('Error:', error);
      alert('Error al generar la imagen. Por favor intenta de nuevo.');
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