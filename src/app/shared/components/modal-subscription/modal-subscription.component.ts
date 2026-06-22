import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, inject, signal, ChangeDetectorRef } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { Router, RouterModule } from '@angular/router';
import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { MatBottomSheetModule } from '@angular/material/bottom-sheet';

@Component({
  selector: 'app-modal-subscription',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule,
    RouterModule,
    MatBottomSheetModule
  ],
  templateUrl: './modal-subscription.component.html',
  styleUrl: './modal-subscription.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})

export class ModalSubscriptionComponent {
  @Input() redirectToHome: boolean = false;
  tryandbuy: boolean = false;
  responseTry: any = null;
  public email = signal<string | null>('');
  public phone = signal<string | null>('');
  public role = signal<string | null>('');
  private dialog = inject(MatDialog);
  private router = inject(Router);
  private tryAndBuyService = inject(TryAndBuyService);

  constructor(
    private cdr: ChangeDetectorRef,
  ){
    this.tryAndBuyService.tryAndBuy$.subscribe((tryAndBuy) => {
      this.responseTry = tryAndBuy;
      this.tryandbuy = tryAndBuy ? tryAndBuy.active : false;
      this.cdr.markForCheck();
    });
    
    this.email.set(localStorage.getItem('email'));
    this.role.set(localStorage.getItem('role'));
    this.phone.set(localStorage.getItem('phone'));
  }
  
  goSubscription(){
    window.location.href = '/paywall';
  }

  close(){
    if(this.dialog.openDialogs.length > 0){
      this.dialog.closeAll();
    }
    
    if(this.redirectToHome){
      this.router.navigate(['/home']);
    }
  }
  
  openOperatorsModal() {
    // Cerrar cualquier modal abierto antes de navegar
    this.dialog.closeAll();
    
    // Navegar a la ruta /paywall
    this.router.navigate(['/paywall']);
  }
}
