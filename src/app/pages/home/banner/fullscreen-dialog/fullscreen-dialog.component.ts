import {
  Component,
  HostListener,
  inject,
  Inject,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { DailyMotivationService } from '@services/daily-motivation.service';
import {
  ImageGeneratorService,
  ImageData,
} from '../../../../services/image-generator.service';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ShareDialogComponent } from '../share-dialog/share-dialog.component';
import { UtilsService } from '@shared/utils/utils.service';
import { DEFAULT_QUOTE } from '../banner.component';
import { TU_ESPACIO_QUOTE_GRADIENT } from '../../components/tu-espacio/tu-espacio.constants';

export interface FullscreenDialogData {
  quote: string;
  backgroundImage?: string;
  background?: string;
}

@Component({
  selector: 'app-fullscreen-dialog',
  standalone: true,
  imports: [CommonModule, MatSnackBarModule],
  templateUrl: './fullscreen-dialog.component.html',
  styleUrls: ['./fullscreen-dialog.component.scss'],
})
export class FullscreenDialogComponent implements OnInit {
  private readonly utilsService = inject(UtilsService);

  quote = signal('');
  background = signal<string | undefined>(undefined);
  isMobile = signal(false);

  constructor(
    public dialogRef: MatDialogRef<FullscreenDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: FullscreenDialogData,
    private router: Router,
    private dailyMotivationService: DailyMotivationService,
    private imageGenerator: ImageGeneratorService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
  ) {
    document.body.style.overflow = 'hidden';
    this.dialogRef.afterClosed().subscribe(() => {
      document.body.style.overflow = 'auto';
    });
  }

  @HostListener('window:resize')
  onResize(): void {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile || window.innerWidth < 768);
  }

  ngOnInit(): void {
    this.onResize();
    this.quote.set(this.data?.quote || DEFAULT_QUOTE);
    this.background.set(this.data?.background || TU_ESPACIO_QUOTE_GRADIENT);
    if (!this.data?.quote) {
      this.loadDailyMotivation();
    }
  }

  get panelStyle(): Record<string, string> {
    return {
      background: this.background() || TU_ESPACIO_QUOTE_GRADIENT,
    };
  }

  closeDialog(): void {
    this.dialogRef.close();
    if (this.router.url.startsWith('/motivacion-diaria')) {
      void this.router.navigate(['/home']);
    }
  }

  handleShare(): void {
    if (this.isMobile()) {
      void this.createAndShareImage();
      return;
    }
    this.openShareDialog();
  }

  async createAndShareImage(): Promise<void> {
    const imageData: ImageData = {
      quote: this.quote() || DEFAULT_QUOTE,
      background: this.background() || TU_ESPACIO_QUOTE_GRADIENT,
    };
    await this.imageGenerator.createAndDownload(imageData);
  }

  openShareDialog(): void {
    try {
      this.dialog.open(ShareDialogComponent, {
        width: '600px',
        maxWidth: '90vw',
        panelClass: ['share-dialog-container', 'centered-dialog'],
        hasBackdrop: true,
        backdropClass: 'share-dialog-backdrop',
        disableClose: false,
        autoFocus: false,
        data: {
          quote: `"${this.quote()}"`,
          background: this.background() || TU_ESPACIO_QUOTE_GRADIENT,
        },
      });
    } catch (error) {
      console.error('Error al abrir el diálogo de compartir:', error);
      this.copyLink();
    }
  }

  copyLink(): void {
    const shareUrl = `${window.location.origin}/motivacion-diaria`;
    navigator.clipboard
      .writeText(shareUrl)
      .then(() => {
        this.snackBar.open('Enlace copiado', 'OK', {
          duration: 3000,
          verticalPosition: 'bottom',
          horizontalPosition: 'center',
          panelClass: ['mobile-snackbar', 'bottom-snackbar'],
        });
      })
      .catch((err) => {
        console.error('No se pudo copiar el enlace:', err);
      });
  }

  private loadDailyMotivation(): void {
    this.dailyMotivationService.getDailyMotivation().subscribe({
      next: (response) => {
        this.quote.set(response?.phrase?.content ?? DEFAULT_QUOTE);
      },
      error: () => {
        this.quote.set(DEFAULT_QUOTE);
      },
    });
  }
}
