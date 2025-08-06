import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Inject, OnInit, inject, HostListener, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Plan } from '../paywall-plans/paywall-plans.component';
import { PaywallPlansComponent } from '../paywall-plans/paywall-plans.component';
import { Router } from '@angular/router';
import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { UtilsService } from '@shared/utils/utils.service';
import { ModalService } from '@shared/services/modal.service';
@Component({
  selector: 'app-paywall-plans-modal',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    PaywallPlansComponent
  ],
  templateUrl: './paywall-plans-modal.component.html',
  styleUrls: ['./paywall-plans-modal.component.scss']
})
export class PaywallPlansModalComponent implements OnInit {
  private router = inject(Router);
  private tryAndBuyService = inject(TryAndBuyService);
  private utilsService = inject(UtilsService);
  private modalService = inject(ModalService);
  
  isMobile = signal(false);
  selectedPlan = signal<Plan | null>(null);
  isUserLoggedIn = signal(false);
  tryandbuy = signal(false);
  responseTry = signal<any>(null);
  
  constructor(@Inject(MAT_DIALOG_DATA) public data: any, private cdr: ChangeDetectorRef) {
    // Si ya hay un plan seleccionado, lo usamos
    if (data && data.selectedPlan) {
      this.selectedPlan.set(data.selectedPlan);
    }
    
    // Verificar si el usuario está logueado
    this.checkLoginStatus();
    
    // Suscribirse al observable del servicio
    this.tryAndBuyService.tryAndBuy$.subscribe((tryAndBuy: any) => {
      this.responseTry.set(tryAndBuy);
      this.tryandbuy.set(tryAndBuy ? tryAndBuy.active : false);
      this.cdr.markForCheck();
    });
  }
  
  ngOnInit(): void {
    this.updateDeviceInfo();
  }
  
  @HostListener('window:resize', ['$event'])
  onResize() {
    this.updateDeviceInfo();
  }
  
  private updateDeviceInfo() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
  }
  
  checkLoginStatus() {
    // Verificar si existe un token en localStorage
    const token = localStorage.getItem('token');
    this.isUserLoggedIn.set(!!token);
  }

  close(): void {
    this.modalService.closeAll();
  }
  
  continue(): void {
    const selectedPlan = this.selectedPlan();
    if (selectedPlan) {
      // Guardar el plan seleccionado en localStorage
      localStorage.setItem('selectedPlan', JSON.stringify(selectedPlan));
      
      // Guardar el método de pago (que debe ser tarjeta en este caso)
      if (this.data && this.data.paymentMethod) {
        localStorage.setItem('selectedPaymentMethod', JSON.stringify(this.data.paymentMethod));
      }
      
      // Cerrar el modal usando ModalService
      this.modalService.closeAll();
      
      // Siempre navegar al registro, independientemente del estado de login
      this.router.navigate(['/paywall-register']);
    } else {
      this.modalService.closeAll();
    }
  }
  
  onPlanSelected(plan: Plan) {
    this.selectedPlan.set(plan);
  }
} 