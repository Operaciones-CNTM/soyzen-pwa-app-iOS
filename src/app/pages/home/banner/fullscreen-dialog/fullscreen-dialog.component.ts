import { Component, Inject, EventEmitter, Output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { DailyMotivationService } from '@services/daily-motivation.service';
import { ImageGeneratorService, ImageData } from '../../../../services/image-generator.service';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ShareDialogComponent } from '../share-dialog/share-dialog.component';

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
  @Output() onShare = new EventEmitter<void>();
  quote: string = '';
  backgroundImage: string = '';
  isMobile: boolean = false;

  constructor(
    public dialogRef: MatDialogRef<FullscreenDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { quote: string, backgroundImage: string },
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

    // Detectar si es dispositivo móvil
    this.isMobile = this.detectMobile();
  }

  /**
   * Detecta si el dispositivo es móvil
   * @returns true si es móvil, false si es desktop
   */
  private detectMobile(): boolean {
    const userAgent = navigator.userAgent || navigator.vendor;
    return /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent.toLowerCase());
  }

  ngOnInit() {
    this.quote = this.data.quote;
    this.backgroundImage = this.data.backgroundImage;
    this.loadDailyMotivation();
  }

  loadDailyMotivation() {
    this.dailyMotivationService.getDailyMotivation().subscribe({
      next: (response) => {
        this.quote = response.phrase.content;
        this.backgroundImage = response.image.imageUrl;
      },
      error: (error) => {
        console.error('Error loading daily motivation:', error);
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
    if (this.isMobile) {
      this.createAndShareImage();
    } else {
      this.openShareDialog();
    }
  }

  /**
   * Crea y comparte una imagen
   */
  async createAndShareImage() {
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
      const dataUrl = await this.imageGenerator.generateImage(imageData);
      
      // Compartir la imagen usando Web Share API (sin descarga como respaldo)
      // IMPORTANTE: Esta acción debe ejecutarse dentro del mismo contexto del evento de clic
      // para cumplir con los requisitos de seguridad de la Web Share API
      await this.imageGenerator.shareImage(
        dataUrl, 
        'soyzen-quote.jpg',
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
          errorMessage = 'Para compartir, debes hacer clic directamente en el botón de compartir';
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
          quote: this.quote,
          backgroundImage: this.backgroundImage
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