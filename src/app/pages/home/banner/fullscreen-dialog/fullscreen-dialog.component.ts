import { Component, HostListener, inject, Inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { DailyMotivationService } from '@services/daily-motivation.service';
import { ImageGeneratorService, ImageData } from '../../../../services/image-generator.service';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ShareDialogComponent } from '../share-dialog/share-dialog.component';
import { UtilsService } from '@shared/utils/utils.service';
import { DEFAULT_BACKGROUND, DEFAULT_QUOTE } from '../banner.component';

export interface FullscreenDialogData {
  quote: string;
  backgroundImage: string;
  background: string;
}

@Component({
  selector: 'app-fullscreen-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatButtonModule,
    MatSnackBarModule
  ],
  templateUrl: './fullscreen-dialog.component.html',
  styleUrls: ['./fullscreen-dialog.component.scss']
})
export class FullscreenDialogComponent implements OnInit {

  private readonly utilsService = inject(UtilsService);

  quote = signal<string>('');
  background = signal<string | undefined>('');
  // backgroundImage = signal<string>('');
  isMobile = signal<boolean>(false);

  constructor(
    public dialogRef: MatDialogRef<FullscreenDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: FullscreenDialogData,
    private router: Router,
    private dailyMotivationService: DailyMotivationService,
    private imageGenerator: ImageGeneratorService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {
    // Prevenir scroll del body
    document.body.style.overflow = 'hidden';
    
    // Restaurar scroll cuando se cierre el diálogo
    this.dialogRef.afterClosed().subscribe(() => {
      document.body.style.overflow = 'auto';
    });
  }

  @HostListener("window:resize")
  onResize() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
  }

  ngOnInit() {
    this.onResize();
    this.quote.set(this.data.quote);
    this.background.set(this.data.background);
    // this.backgroundImage.set(this.data.backgroundImage);
    if (!this.data.quote || !this.data.background) {
      this.loadDailyMotivation();
    }
  }

  get backgroundOrBackgroundImage() {
    if (this.background()) {
      return {'background': this.background()};
    }

    /*if (this.backgroundImage()) {
      return {'background-image': ' url(' + this.backgroundImage() + ')'}
    }*/

    return {'background': DEFAULT_BACKGROUND};
  }

  loadDailyMotivation() {
    this.dailyMotivationService.getDailyMotivation().subscribe({
      next: (response) => {
        this.quote.set(response?.phrase?.content ?? DEFAULT_QUOTE);
        this.background.set(response?.background?.color);
        // this.backgroundImage.set(response.image.imageUrl);
      },
      error: (error) => {
        console.error('Error loading daily motivation:', error);
        this.quote.set(DEFAULT_QUOTE);
        // this.backgroundImage.set('assets/images/backgrounds/default-bg.jpg');
      }
    });
  }

  closeAndNavigate() {
    this.dialogRef.close();
    this.router.navigate(['/home']);
  }

  /**
   * Maneja la acción de compartir según el dispositivo
   * En móvil: Genera y comparte una imagen usando Web Share API
   * En desktop: Muestra un diálogo para copiar el enlace
   */
  handleShare() {
    if (this.isMobile()) {
      this.createAndShareImage();
      return;
    }
    
    this.openShareDialog();
  }

  /**
   * Crea y comparte una imagen
   */
  async createAndShareImage() {
    try {
      // Verificar que tenemos los datos necesarios
      if (!this.quote) {
        throw new Error('No hay datos suficientes para generar la imagen');
      }
      
      // Mostrar indicador de carga
      this.snackBar.open('Preparando imagen...', '', {
        duration: 2000,
        verticalPosition: 'bottom',
        horizontalPosition: 'center',
        panelClass: ['mobile-snackbar', 'bottom-snackbar']
      });
      
      // Generar y compartir la imagen en secuencia directa
      const imageData: ImageData = {
        quote: this.quote() || DEFAULT_QUOTE,
        background: this.background() || DEFAULT_BACKGROUND,
        // backgroundImage: this.background() || 'assets/images/backgrounds/default-bg.jpg'
      };
      
      // Generar y compartir la imagen en PNG de alta calidad
      const dataUrl = await this.imageGenerator.generateImage(imageData);
      await this.imageGenerator.shareImage(
        dataUrl, 
        'soyzen-quote.png',
        '¡He creado esta imagen inspiradora con SoyZen!'
      );
    } catch (error) {
      console.error('Error al crear o compartir imagen:', error);
      
      // Mostrar mensaje de error específico según el tipo de error
      let errorMessage = 'No se pudo crear la imagen para compartir';
      
      if (error instanceof Error) {
        if (error.message.includes('no soporta') || error.message.includes('no permite')) {
          errorMessage = error.message;
        } else if (error.name === 'NotAllowedError') {
          errorMessage = 'Error al compartir: intenta presionar el botón directamente';
        }
      }
      
      this.snackBar.open(errorMessage, 'OK', {
        duration: 3000,
        verticalPosition: 'bottom',
        horizontalPosition: 'center',
        panelClass: ['mobile-snackbar', 'bottom-snackbar']
      });
    }
  }

  /**
   * Abre el diálogo de compartir para desktop
   */
  openShareDialog() {
    // Ya no cerramos el diálogo actual para mantener la vista de pantalla completa
    
    try {
      // Abrir el diálogo de compartir con las mismas dimensiones que en el banner
      this.dialog.open(ShareDialogComponent, {
        width: '600px',
        maxWidth: '90vw',
        panelClass: ['share-dialog-container', 'centered-dialog'],
        hasBackdrop: true,
        backdropClass: 'share-dialog-backdrop',
        // Evitar que el usuario pueda cerrar el diálogo haciendo clic fuera
        disableClose: false,
        autoFocus: false,
        data: {
          quote: this.quote(),
          background: this.background(),
          // backgroundImage: this.backgroundImage
        }
      });
    } catch (error) {
      console.error('Error al abrir el diálogo de compartir:', error);
      // Fallback: copiar directamente al portapapeles
      this.copyLink();
    }
  }

  /**
   * Copia el enlace al portapapeles (fallback para cuando no se puede abrir el diálogo)
   */
  copyLink() {
    // Obtener la URL base y construir la URL específica
    const baseUrl = window.location.origin;
    const shareUrl = `${baseUrl}/motivacion-diaria`;
    
    // Intentar copiar al portapapeles
    navigator.clipboard.writeText(shareUrl)
      .then(() => {
        // Mostrar mensaje de éxito
        this.snackBar.open('Enlace copiado', 'OK', {
          duration: 3000,
          verticalPosition: 'bottom',
          horizontalPosition: 'center',
          panelClass: ['mobile-snackbar', 'bottom-snackbar'],
          viewContainerRef: undefined // Forzar que se muestre en el contenedor raíz
        });
      })
      .catch(err => {
        console.error('No se pudo copiar el enlace:', err);
        // this.snackBar.open('No se pudo copiar el enlace', 'OK', {
        //   duration: 3000,
        //   verticalPosition: 'bottom',
        //   horizontalPosition: 'center',
        //   panelClass: ['mobile-snackbar', 'bottom-snackbar'],
        //   viewContainerRef: undefined // Forzar que se muestre en el contenedor raíz
        // });
      });
  }
} 