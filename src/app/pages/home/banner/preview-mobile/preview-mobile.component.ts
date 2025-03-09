import { Component, EventEmitter, Output, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { ImageGeneratorService, ImageData } from '../../../../services/image-generator.service';

@Component({
  selector: 'app-preview-mobile',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatSnackBarModule],
  templateUrl: './preview-mobile.component.html',
  styleUrls: ['./preview-mobile.component.scss']
})
export class PreviewMobileComponent {
  @Input() quote: string = '';
  @Input() backgroundImage: string = '';
  @Output() close = new EventEmitter<void>();
  @Output() share = new EventEmitter<void>();
  @Output() copyLink = new EventEmitter<void>();

  constructor(
    private snackBar: MatSnackBar,
    private imageGenerator: ImageGeneratorService
  ) {}

  onClose() {
    this.close.emit();
  }

  /**
   * Crea y comparte una imagen para Instagram
   */
  async createAndDownloadForInstagram() {
    console.log('Datos para compartir:', { quote: this.quote, backgroundImage: this.backgroundImage });
    
    try {
      // Verificar que tenemos los datos necesarios
      if (!this.quote) {
        throw new Error('No hay datos suficientes para generar la imagen');
      }
      
      // Generar la imagen usando el servicio
      const imageData: ImageData = {
        quote: this.quote,
        backgroundImage: this.backgroundImage || 'assets/images/backgrounds/default-bg.jpg'
      };
      
      console.log('Enviando datos al servicio:', imageData);
      
      const dataUrl = await this.imageGenerator.generateImage(imageData, 'instagram');
      
      // Compartir la imagen usando Web Share API (o descargar como respaldo)
      await this.imageGenerator.shareImage(
        dataUrl, 
        'soyzen-instagram.jpg',
        '¡He creado esta imagen inspiradora con SoyZen!'
      );
      
      // Ya no emitimos el evento share para evitar que aparezca el sheet
      // this.share.emit();
    } catch (error) {
      console.error('Error al crear imagen para compartir:', error);
      this.snackBar.open('No se pudo crear la imagen para compartir', 'OK', {
        duration: 3000
      });
    }
  }

  onCopyLink() {
    // Obtener la URL base y construir la URL específica
    const baseUrl = window.location.origin;
    const shareUrl = `${baseUrl}/motivacion-diaria`;
    
    // Intentar copiar al portapapeles
    navigator.clipboard.writeText(shareUrl)
      .then(() => {
        // Mostrar mensaje de éxito
        this.snackBar.open('Enlace copiado al portapapeles', 'OK', {
          duration: 3000
        });
        
        // Emitir evento
        this.copyLink.emit();
      })
      .catch(err => {
        console.error('Error al copiar el enlace:', err);
        this.snackBar.open('No se pudo copiar el enlace', 'OK', {
          duration: 3000
        });
      });
  }
} 