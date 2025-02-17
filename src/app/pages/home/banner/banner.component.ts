import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { MatDivider } from '@angular/material/divider';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { Roles } from '@services/auth.service';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { FullscreenDialogComponent } from './fullscreen-dialog/fullscreen-dialog.component';
import { ShareDialogComponent } from './share-dialog/share-dialog.component';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { ShareMobileSheetComponent } from './share-mobile-sheet/share-mobile-sheet.component';
import { PreviewMobileComponent } from './preview-mobile/preview-mobile.component';

@Component({
  selector: 'app-banner',
  standalone: true,
  imports: [
    CommonModule,
    MatDivider,
    RouterModule,
    MatIconModule,
    MatDialogModule,
    PreviewMobileComponent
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
  showPreview = false;

  constructor(
    private dialog: MatDialog,
    private bottomSheet: MatBottomSheet,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit() {
    // Si la ruta es /motivacion-diaria, abrimos el modal
    if (this.router.url === '/motivacion-diaria') {
      this.openFullscreen();
    }
  }

  private getQuoteBySlug(slug: string): string {
    // Aquí podrías tener un mapeo de slugs a frases
    // o hacer una llamada a una API
    return '"Tu mente merece la misma atención que tu cuerpo. Nutre tus pensamientos con calma y claridad."';
  }

  openFullscreen(quote?: string) {
    this.dialog.open(FullscreenDialogComponent, {
      maxWidth: '100vw',
      maxHeight: '100vh',
      height: '100%',
      width: '100%',
      panelClass: 'fullscreen-dialog-container',
      data: { quote }
    });
  }

  openLink(){
    window.open("https://5i2obl45shl.typeform.com/to/n61HEIqH?typeform-source=www.google.com", "_blank");
  }

  onShare() {
    if (this.isMobile()) {
      this.showPreview = true;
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

  openShareSheet() {
    this.bottomSheet.open(ShareMobileSheetComponent);
  }

  private isMobile(): boolean {
    return window.innerWidth < 768;
  }
}
