import { Component, OnInit, OnDestroy, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ImageGeneratorService, ImageData } from '../../../../services/image-generator.service';

export interface PreviewMobileData {
  quote: string;
  backgroundImage: string;
}

@Component({
  selector: 'app-preview-mobile',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatSnackBarModule],
  templateUrl: './preview-mobile.component.html',
  styleUrls: ['./preview-mobile.component.scss']
})
export class PreviewMobileComponent implements OnInit, OnDestroy {
  quote: string;
  backgroundImage: string;

  constructor(
    private snackBar: MatSnackBar,
    private imageGenerator: ImageGeneratorService,
    public dialogRef: MatDialogRef<PreviewMobileComponent>,
    @Inject(MAT_DIALOG_DATA) public data: PreviewMobileData
  ) {
    this.quote = data.quote;
    this.backgroundImage = data.backgroundImage;
  }

  ngOnInit(): void {
    // Deshabilitar scroll en el body cuando el componente se inicializa
    this.disableBodyScroll();
  }

  ngOnDestroy(): void {
    // Restaurar scroll en el body cuando el componente se destruye
    this.enableBodyScroll();
  }

  /**
   * Deshabilita el scroll en el body
   */
  private disableBodyScroll(): void {
    // Guardar la posición actual del scroll
    const scrollY = window.scrollY;
    
    // Añadir clase para deshabilitar scroll
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';
    document.body.style.overflow = 'hidden';
    
    // Guardar la posición del scroll como atributo de datos
    document.body.setAttribute('data-scroll-position', scrollY.toString());
  }

  /**
   * Habilita el scroll en el body
   */
  private enableBodyScroll(): void {
    // Restaurar la posición del scroll
    const scrollY = parseInt(document.body.getAttribute('data-scroll-position') || '0', 10);
    
    // Eliminar estilos que deshabilitan el scroll
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';
    document.body.style.overflow = '';
    
    // Restaurar la posición del scroll
    window.scrollTo(0, scrollY);
  }

  onClose() {
    this.dialogRef.close();
  }

  /**
   * Crea y comparte una imagen para Instagram
   */
  async createAndDownload() {
    try {
      // Verificar que tenemos los datos necesarios
      if (!this.quote) {
        throw new Error('No hay datos suficientes para generar la imagen');
      }
      
      // Generar la imagen usando el servicio - Mostrar indicador durante la generación
      this.snackBar.open('Preparando imagen...', '', {
        duration: 2000,
        verticalPosition: 'bottom',
        horizontalPosition: 'center',
        panelClass: ['mobile-snackbar', 'bottom-snackbar']
      });
      
      // Generar la imagen sin awaits adicionales entre el clic y la función share
      const imageData: ImageData = {
        quote: this.quote,
        backgroundImage: this.backgroundImage || 'assets/images/backgrounds/default-bg.jpg'
      };
      
      // Generación y compartir en secuencia directa para mantener el contexto del evento de usuario
      const dataUrl = await this.imageGenerator.generateImage(imageData);
      await this.imageGenerator.shareImage(
        dataUrl, 
        `soyzen-${Date.now()}.jpg`,
        '¡He creado esta imagen inspiradora con SoyZen!'
      );
      
      // Cerrar el dialog y notificar que se compartió
      // this.dialogRef.close({ action: 'share' });
      
    } catch (error) {
      console.error('Error al crear o compartir imagen:', error);
      
      // Mostrar mensaje de error específico según el tipo de error
      let errorMessage = 'No se pudo crear la imagen para compartir';
      
      if (error instanceof Error) {
        if (error.message.includes('no soporta') || error.message.includes('no permite')) {
          errorMessage = error.message;
        } else if (error.name === 'NotAllowedError') {
          errorMessage = 'Para compartir, debes hacer clic directamente en el botón de compartir';
        }
      }
      
      this.snackBar.open(errorMessage, 'OK', {
        duration: 3000,
        verticalPosition: 'bottom',
        horizontalPosition: 'center',
        panelClass: ['mobile-snackbar', 'bottom-snackbar'],
        viewContainerRef: undefined // Forzar que se muestre en el contenedor raíz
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
        // Mostrar mensaje de éxito con posición en la parte inferior
        this.snackBar.open('Enlace copiado', 'OK', {
          duration: 3000,
          verticalPosition: 'bottom',
          horizontalPosition: 'center',
          panelClass: ['mobile-snackbar', 'bottom-snackbar'],
          viewContainerRef: undefined // Forzar que se muestre en el contenedor raíz
        });
      })
      .catch(err => {
        console.error('Error al copiar el enlace:', err);
        this.snackBar.open('No se pudo copiar el enlace', 'OK', {
          duration: 3000,
          verticalPosition: 'bottom',
          horizontalPosition: 'center',
          panelClass: ['mobile-snackbar', 'bottom-snackbar'],
          viewContainerRef: undefined // Forzar que se muestre en el contenedor raíz
        });
      });
  }
} 