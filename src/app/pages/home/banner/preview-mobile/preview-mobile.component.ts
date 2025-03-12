import { Component, EventEmitter, Input, Output, OnInit, OnDestroy } from '@angular/core';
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
export class PreviewMobileComponent implements OnInit, OnDestroy {
  @Input() quote: string = '';
  @Input() backgroundImage: string = '';
  @Output() close = new EventEmitter<void>();
  @Output() share = new EventEmitter<void>();
  @Output() copyLink = new EventEmitter<void>();

  constructor(
    private snackBar: MatSnackBar,
    private imageGenerator: ImageGeneratorService
  ) {}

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
      
      // Mostrar un indicador de carga
      this.snackBar.open('Preparando imagen...', '', {
        duration: 2000,
        verticalPosition: 'bottom',
        horizontalPosition: 'center',
        panelClass: ['mobile-snackbar', 'bottom-snackbar']
      });
      
      // Generar la imagen
      const dataUrl = await this.imageGenerator.generateImage(imageData, 'instagram');
      
      // Compartir la imagen usando Web Share API (sin descarga como respaldo)
      // IMPORTANTE: Esta acción debe ejecutarse dentro del mismo contexto del evento de clic
      // para cumplir con los requisitos de seguridad de la Web Share API
      await this.imageGenerator.shareImage(
        dataUrl, 
        'soyzen-instagram.jpg',
        '¡He creado esta imagen inspiradora con SoyZen!'
      );
      
      // Ya no emitimos el evento share para evitar que aparezca el sheet
      // this.share.emit();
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
        
        // Emitir evento
        this.copyLink.emit();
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