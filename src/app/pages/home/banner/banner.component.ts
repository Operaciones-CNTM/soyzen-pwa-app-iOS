import { UtilsService } from './../../../shared/utils/utils.service';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal, HostListener } from '@angular/core';
import { RouterModule, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { FullscreenDialogComponent } from './fullscreen-dialog/fullscreen-dialog.component';
import { ShareDialogComponent } from './share-dialog/share-dialog.component';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { ShareMobileSheetComponent } from './share-mobile-sheet/share-mobile-sheet.component';
import { PreviewMobileComponent } from './preview-mobile/preview-mobile.component';
import { DailyMotivationService } from '@services/daily-motivation.service';
import { TU_ESPACIO_QUOTE_GRADIENT } from '../components/tu-espacio/tu-espacio.constants';

export const DEFAULT_BACKGROUND = 'linear-gradient(90deg, #103450 0%, #2A5449 100%)';
export const DEFAULT_QUOTE = 'Tu mente merece la misma atención que tu cuerpo. Nutre tus pensamientos con calma y claridad.';

@Component({
  selector: 'app-banner',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatIconModule,
    MatDialogModule,
    NgOptimizedImage
  ],
  templateUrl: './banner.component.html',
  styleUrls: ['./banner.component.scss','./banner-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BannerComponent implements OnInit {

  private readonly utilsService = inject(UtilsService);

  isMobile = signal<boolean>(false);
  quote = signal<string>(DEFAULT_QUOTE);
  background = signal<string | undefined>(undefined);
  // backgroundImage = signal<string>('');
  
  constructor(
    private dialog: MatDialog,
    private bottomSheet: MatBottomSheet,
    private router: Router,
    private dailyMotivationService: DailyMotivationService
  ) {}

  ngOnInit() {
    this.onResize();
    const shouldOpenShareRoute = this.router.url.startsWith('/motivacion-diaria');
    this.loadDailyMotivation(shouldOpenShareRoute);
  }

  @HostListener("window:resize")
  onResize() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
  }

  get backgroundOrBackgroundImage() {
    if (this.background()) {
      return {'background': this.background()};
    }

    /*if (this.backgroundImage()) {
      return {'background-image': ' url(' + this.backgroundImage() + ')'}
    }*/

    return {'background': TU_ESPACIO_QUOTE_GRADIENT};
  }

  loadDailyMotivation(openFullscreenWhenReady = false) {
    this.dailyMotivationService.getDailyMotivation().subscribe({
      next: (response) => {
        this.quote.set(response?.phrase?.content ?? DEFAULT_QUOTE);
        this.background.set(
          response?.background?.color || TU_ESPACIO_QUOTE_GRADIENT,
        );
        if (openFullscreenWhenReady) {
          this.openFullscreen();
        }
      },
      error: (error) => {
        console.error('Error loading daily motivation:', error);
        this.quote.set(DEFAULT_QUOTE);
        this.background.set(TU_ESPACIO_QUOTE_GRADIENT);
        if (openFullscreenWhenReady) {
          this.openFullscreen();
        }
      }
    });
  }

  openFullscreen() {
    this.dialog.open(FullscreenDialogComponent, {
      maxWidth: '100vw',
      maxHeight: '100vh',
      height: '100%',
      width: '100%',
      panelClass: 'fullscreen-dialog-container',
      backdropClass: 'fullscreen-dialog-backdrop',
      disableClose: true,
      autoFocus: false,
      data: { 
        quote: this.quote(),
        background: this.background() || TU_ESPACIO_QUOTE_GRADIENT,
      }
    });
  }

  onShare() {
    if (this.isMobile()) {
      this.dialog.open(PreviewMobileComponent, {
        maxWidth: '100vw',
        maxHeight: '100vh',
        height: '100%',
        width: '100%',
        panelClass: 'preview-mobile-dialog',
        hasBackdrop: false,
        autoFocus: false,
        disableClose: false,
        data: {
          quote: this.quote(),
          background: this.background() || TU_ESPACIO_QUOTE_GRADIENT,
        },
      });
    } else {
      this.dialog.open(ShareDialogComponent, {
        width: '600px',
        panelClass: 'share-dialog-container',
        hasBackdrop: true,
        backdropClass: 'share-dialog-backdrop',
        autoFocus: false,
        disableClose: false,
        data: { quote: `"${this.quote()}"` },
      });
    }
  }

  openShareSheet() {
    this.bottomSheet.open(ShareMobileSheetComponent, {
      data: {
        quote: this.quote(),
        background: this.background()
        // backgroundImage: this.backgroundImage()
      }
    });
  }
}
