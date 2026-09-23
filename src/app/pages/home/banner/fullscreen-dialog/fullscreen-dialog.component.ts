import {
  Component,
  HostListener,
  inject,
  Inject,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { DailyMotivationService } from '@services/daily-motivation.service';
import {
  ImageGeneratorService,
  ImageData,
} from '../../../../services/image-generator.service';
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
  imports: [CommonModule, MatIconModule],
  templateUrl: './fullscreen-dialog.component.html',
  styleUrls: ['./fullscreen-dialog.component.scss'],
})
export class FullscreenDialogComponent implements OnInit {
  private readonly utilsService = inject(UtilsService);

  quote = signal('');
  background = signal<string | undefined>(undefined);
  isMobile = signal(false);
  /** Panel embebido solo en desktop (mismo UI que ShareDialogComponent). */
  showSharePanel = signal(false);
  copySuccess = signal(false);

  readonly shareUrl = `${window.location.origin}/motivacion-diaria`;

  constructor(
    public dialogRef: MatDialogRef<FullscreenDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: FullscreenDialogData,
    private router: Router,
    private dailyMotivationService: DailyMotivationService,
    private imageGenerator: ImageGeneratorService,
  ) {
    document.body.style.overflow = 'hidden';
    this.dialogRef.disableClose = true;
    this.dialogRef.afterClosed().subscribe(() => {
      document.body.style.overflow = 'auto';
    });
  }

  @HostListener('window:resize')
  onResize(): void {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile || window.innerWidth < 768);
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.showSharePanel()) {
      this.closeSharePanel();
      return;
    }
    this.closeDialog();
  }

  ngOnInit(): void {
    this.onResize();
    this.quote.set(this.data?.quote || DEFAULT_QUOTE);
    this.background.set(this.data?.background || TU_ESPACIO_QUOTE_GRADIENT);
    // Si llegamos por /motivacion-diaria sin frase del API (o con el fallback),
    // recargar para no mostrar una frase distinta a la de la home.
    const hasApiQuote =
      !!this.data?.quote && this.data.quote !== DEFAULT_QUOTE;
    if (!hasApiQuote || this.router.url.startsWith('/motivacion-diaria')) {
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

  /**
   * Móvil: genera y comparte la imagen (Web Share / Capacitor).
   * Desktop: modal con enlace para copiar.
   */
  handleShare(event?: Event): void {
    event?.preventDefault();
    event?.stopPropagation();
    if (this.isMobile()) {
      void this.createAndShareImage();
      return;
    }
    this.copySuccess.set(false);
    this.showSharePanel.set(true);
  }

  openSharePanel(event?: Event): void {
    this.handleShare(event);
  }

  closeSharePanel(event?: Event): void {
    event?.preventDefault();
    event?.stopPropagation();
    this.showSharePanel.set(false);
    this.copySuccess.set(false);
  }

  copyLink(event?: Event): void {
    event?.preventDefault();
    event?.stopPropagation();
    navigator.clipboard
      .writeText(this.shareUrl)
      .then(() => {
        this.copySuccess.set(true);
        window.setTimeout(() => this.copySuccess.set(false), 2000);
      })
      .catch((err) => {
        console.error('No se pudo copiar el enlace:', err);
      });
  }

  async createAndShareImage(): Promise<void> {
    const imageData: ImageData = {
      quote: this.quote() || DEFAULT_QUOTE,
      background: this.background() || TU_ESPACIO_QUOTE_GRADIENT,
    };
    await this.imageGenerator.createAndDownload(imageData);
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
