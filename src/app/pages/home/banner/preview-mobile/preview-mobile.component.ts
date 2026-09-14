import { Component, OnInit, OnDestroy, Inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import {
  ImageGeneratorService,
  ImageData,
} from '../../../../services/image-generator.service';
import { DEFAULT_QUOTE } from '../banner.component';
import { TU_ESPACIO_QUOTE_GRADIENT } from '../../components/tu-espacio/tu-espacio.constants';

export interface PreviewMobileData {
  quote: string;
  backgroundImage?: string;
  background?: string;
}

@Component({
  selector: 'app-preview-mobile',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatSnackBarModule],
  templateUrl: './preview-mobile.component.html',
  styleUrls: ['./preview-mobile.component.scss'],
})
export class PreviewMobileComponent implements OnInit, OnDestroy {
  quote = signal('');
  background = signal(TU_ESPACIO_QUOTE_GRADIENT);

  constructor(
    private snackBar: MatSnackBar,
    private imageGenerator: ImageGeneratorService,
    public dialogRef: MatDialogRef<PreviewMobileComponent>,
    @Inject(MAT_DIALOG_DATA) public data: PreviewMobileData,
  ) {}

  ngOnInit(): void {
    this.quote.set(this.data?.quote || DEFAULT_QUOTE);
    this.background.set(this.data?.background || TU_ESPACIO_QUOTE_GRADIENT);
    this.disableBodyScroll();
  }

  ngOnDestroy(): void {
    this.enableBodyScroll();
  }

  get cardStyle(): Record<string, string> {
    return { background: this.background() || TU_ESPACIO_QUOTE_GRADIENT };
  }

  onClose(): void {
    this.dialogRef.close();
  }

  async createAndDownload(): Promise<void> {
    const imageData: ImageData = {
      quote: this.quote() || DEFAULT_QUOTE,
      background: this.background() || TU_ESPACIO_QUOTE_GRADIENT,
    };
    await this.imageGenerator.createAndDownload(imageData);
    this.dialogRef.close({ action: 'shared' });
  }

  onCopyLink(): void {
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
      .catch(() => {
        this.snackBar.open('No se pudo copiar el enlace', 'OK', {
          duration: 3000,
          verticalPosition: 'bottom',
          horizontalPosition: 'center',
          panelClass: ['mobile-snackbar', 'bottom-snackbar'],
        });
      });
  }

  private disableBodyScroll(): void {
    const scrollY = window.scrollY;
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';
    document.body.style.overflow = 'hidden';
    document.body.setAttribute('data-scroll-position', scrollY.toString());
  }

  private enableBodyScroll(): void {
    const scrollY = parseInt(
      document.body.getAttribute('data-scroll-position') || '0',
      10,
    );
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';
    document.body.style.overflow = '';
    window.scrollTo(0, scrollY);
  }
}
