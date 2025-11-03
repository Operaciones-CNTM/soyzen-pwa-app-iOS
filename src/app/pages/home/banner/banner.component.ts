import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, ChangeDetectorRef, inject, signal, ComponentRef } from '@angular/core';
import { MatDivider } from '@angular/material/divider';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { AuthService, Roles } from '@services/auth.service';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { FullscreenDialogComponent } from './fullscreen-dialog/fullscreen-dialog.component';
import { ShareDialogComponent } from './share-dialog/share-dialog.component';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { ShareMobileSheetComponent } from './share-mobile-sheet/share-mobile-sheet.component';
import { PreviewMobileComponent } from './preview-mobile/preview-mobile.component';
import { DailyMotivationService } from '@services/daily-motivation.service';
import { ClevertapService } from '@shared/services/clevertap.service';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';

@Component({
  selector: 'app-banner',
  standalone: true,
  imports: [
    CommonModule,
    MatDivider,
    RouterModule,
    MatIconModule,
    MatDialogModule
  ],
  templateUrl: './banner.component.html',
  styleUrls: ['./banner.component.scss','./banner-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BannerComponent implements OnInit {
  public roles = Roles;
  public role = localStorage.getItem('role');
  public name = localStorage.getItem('name');
  public programSlug= localStorage.getItem('programSlug');
  quote: string = '';
  backgroundImage: string = '';
  clevertapService = inject(ClevertapService);
  private authService = inject(AuthService);
  public email = signal<string | null>('');
  public phone = signal<string | null>('');
  public roleUser = signal<string | null>('');
  private overlayRef: OverlayRef | null = null;
  private previewComponentRef: ComponentRef<PreviewMobileComponent> | null = null;

  constructor(
    private dialog: MatDialog,
    private bottomSheet: MatBottomSheet,
    private route: ActivatedRoute,
    private router: Router,
    private dailyMotivationService: DailyMotivationService,
    private cdr: ChangeDetectorRef,
    private overlay: Overlay
  ) {}

  ngOnInit() {
    this.loadDailyMotivation();
    if (this.router.url === '/motivacion-diaria') {
      this.openFullscreen();
    }
    this.email.set(localStorage.getItem('email'));
    this.roleUser.set( localStorage.getItem('role'));
    this.phone.set(localStorage.getItem('phone'));
  }

  loadDailyMotivation() {
    this.dailyMotivationService.getDailyMotivation().subscribe({
      next: (response) => {
        this.quote = response.phrase.content;
        this.backgroundImage = response.image.imageUrl;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading daily motivation:', error);
        this.cdr.detectChanges();
      }
    });
  }

  openFullscreen(quote?: string) {
    this.dialog.open(FullscreenDialogComponent, {
      maxWidth: '100vw',
      maxHeight: '100vh',
      height: '100%',
      width: '100%',
      panelClass: 'fullscreen-dialog-container',
      data: { 
        quote: this.quote,
        backgroundImage: this.backgroundImage
      }
    });
  }

  openLink(){
    window.open("https://5i2obl45shl.typeform.com/to/n61HEIqH?typeform-source=www.google.com", "_blank");
  }

  onShare() {
    this.sendEventClevertap();
    if (this.isMobile()) {
      this.openPreviewMobile();
    } else {
      this.dialog.open(ShareDialogComponent, {
        width: '600px',
        panelClass: 'share-dialog-container',
        hasBackdrop: true,
        backdropClass: 'share-dialog-backdrop',
        autoFocus: false,
        disableClose: false,
        data: { quote: '"Tu mente merece la misma atención que tu cuerpo. Nutre tus pensamientos con calma y claridad."' }
      });
    }
  }

  private openPreviewMobile() {
    // Crear overlay sin backdrop, posicionado globalmente
    this.overlayRef = this.overlay.create({
      hasBackdrop: false,
      positionStrategy: this.overlay.position().global(),
      scrollStrategy: this.overlay.scrollStrategies.block(),
      panelClass: 'preview-mobile-overlay-pane'
    });

    // Crear el portal del componente
    const previewPortal = new ComponentPortal(PreviewMobileComponent);
    this.previewComponentRef = this.overlayRef.attach(previewPortal);

    // Pasar los datos al componente
    this.previewComponentRef.instance.quote = this.quote;
    this.previewComponentRef.instance.backgroundImage = this.backgroundImage;

    // Escuchar el evento de cierre
    this.previewComponentRef.instance.close.subscribe(() => {
      this.closePreviewMobile();
    });

    // Escuchar el evento de compartir
    this.previewComponentRef.instance.share.subscribe(() => {
      this.openShareSheet();
    });
  }

  private closePreviewMobile() {
    if (this.overlayRef) {
      this.overlayRef.dispose();
      this.overlayRef = null;
      this.previewComponentRef = null;
    }
  }

  openShareSheet() {
    this.bottomSheet.open(ShareMobileSheetComponent, {
      data: {
        quote: this.quote,
        backgroundImage: this.backgroundImage
      }
    });
  }

  private isMobile(): boolean {
    return window.innerWidth < 768;
  }

  sendEventClevertap(){
    const userId= this.phone() ?? this.email()
    const dataClevertap = {
      timestamp: new Date(),
      user_id: userId ?? '',
      device_type: this.clevertapService.detectDevice(),
      user_subscription: this.roleUser() ?? 'guest',
      phrase: this.quote
    }
    this.clevertapService.sendEvent("quotes", dataClevertap);
  }
}
