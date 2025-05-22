import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { PaywallHeaderComponent } from '../paywall/components/paywall-header/paywall-header.component';
import { PaywallFooterComponent } from '../paywall/components/paywall-footer/paywall-footer.component';
import { PaywallPaymentComponent, PaymentMethod } from '../paywall/components/paywall-payment/paywall-payment.component';
import { TerminosCondicionesGlobalComponent } from '../../shared/components/terminos-condiciones-global/terminos-condiciones-global.component';

@Component({
  selector: 'app-paywall-payment-international',
  standalone: true,
  imports: [
    CommonModule,
    MatSnackBarModule,
    MatBottomSheetModule,
    PaywallHeaderComponent,
    PaywallFooterComponent,
    PaywallPaymentComponent,
    TerminosCondicionesGlobalComponent
  ],
  templateUrl: './paywall-payment-international.component.html',
  styleUrls: ['./paywall-payment-international.component.scss']
})
export class PaywallPaymentInternationalComponent implements OnInit {
  isMobile: boolean = false;
  selectedPlan: any = null;
  selectedPaymentMethod: PaymentMethod | null = null;
  isLoading = false;
  isUserLoggedIn = false;
  
  paymentMethods: PaymentMethod[] = [
    {
      id: 'card',
      name: 'Tarjeta',
      type: 'card',
      logo: 'assets/images/logos-tdc.svg'
    }
  ];
  
  constructor(
    private _snackBar: MatSnackBar,
    private router: Router,
    private bottomSheet: MatBottomSheet
  ) {}
  
  ngOnInit() {
    this.checkScreenSize();
    this.loadSavedData();
    this.checkLoginStatus();
  }
  
  checkScreenSize() {
    this.isMobile = window.innerWidth < 768;
  }
  
  loadSavedData() {
    const planData = localStorage.getItem('selectedPlan');
    
    if (planData) {
      this.selectedPlan = JSON.parse(planData);
    }
  }
  
  checkLoginStatus() {
    // Verificar si existe un token en localStorage
    const token = localStorage.getItem('token');
    this.isUserLoggedIn = !!token;
  }
  
  onPaymentMethodSelected(method: PaymentMethod) {
    this.selectedPaymentMethod = method;
  }
  
  showSnackBar(message: string, panelClass: string) {
    this._snackBar.open(message, 'Cerrar', {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: [panelClass]
    });
  }
  
  onContinue() {
    if (!this.selectedPaymentMethod) {
      this.showSnackBar('Por favor selecciona un método de pago', 'snack-red snack-bottom');
      return;
    }
    
    if (!this.selectedPlan) {
      this.showSnackBar('No se ha seleccionado un plan', 'snack-red snack-bottom');
      return;
    }
    
    this.isLoading = true;
    
    // Guardar el método de pago seleccionado
    localStorage.setItem('selectedPaymentMethod', JSON.stringify(this.selectedPaymentMethod));
    
    // Simular proceso de pago con retraso para mostrar el spinner
    setTimeout(() => {
      this.isLoading = false;
      
      // Verificar si el usuario está logeado
      if (this.isUserLoggedIn) {
        // Si está logeado, proceder directamente con el pago
        this.router.navigate(['/home']); // O la ruta correspondiente para procesar el pago
        console.log('Usuario logeado, procesando pago directamente');
      } else {
        // Si no está logeado, navegar a la página de registro
        this.router.navigate(['/paywall-register']);
        console.log('Usuario no logeado, redirigiendo a registro');
      }
    }, 1000);
  }
  
  onBackClick() {
    this.router.navigate(['/paywall']);
  }
  
  onClose() {
    this.router.navigate(['/home']);
  }
  
  onTermsClick() {
    try {
      // Abrir el componente de términos y condiciones como bottom sheet
      const sheetRef = this.bottomSheet.open(TerminosCondicionesGlobalComponent, {
        panelClass: 'custom-bottom-sheet',
        hasBackdrop: true,
        disableClose: false
      });
      
      // Verificar si se abrió correctamente
      if (!sheetRef) {
        console.error('No se pudo abrir el bottom sheet');
      }
    } catch (error) {
      console.error('Error al abrir el bottom sheet:', error);
    }
  }
}
