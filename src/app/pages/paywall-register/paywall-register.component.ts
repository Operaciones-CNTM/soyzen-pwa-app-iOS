import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { AuthService } from '@shared/services/auth.service';
import { PaywallHeaderComponent } from '../paywall/components/paywall-header/paywall-header.component';
import { PaywallFooterComponent } from '../paywall/components/paywall-footer/paywall-footer.component';
import { TerminosCondicionesGlobalComponent } from '../../shared/components/terminos-condiciones-global/terminos-condiciones-global.component';

// Interfaz para la respuesta de validación de email
interface EmailCheckResponse {
  isValid: boolean;
  isExist: boolean;
}

@Component({
  selector: 'app-paywall-register',
  standalone: true,
  imports: [
    CommonModule, 
    ReactiveFormsModule, 
    MatIconModule, 
    MatSnackBarModule,
    MatBottomSheetModule,
    PaywallHeaderComponent,
    PaywallFooterComponent,
    TerminosCondicionesGlobalComponent
  ],
  templateUrl: './paywall-register.component.html',
  styleUrls: ['./paywall-register.component.scss']
})
export class PaywallRegisterComponent implements OnInit {
  isMobile: boolean = false;
  selectedPlan: any = null;
  selectedPaymentMethod: any = null;
  
  registerForm: FormGroup;
  passwordVisible = false;
  emailExists: boolean = false;
  isLoading = false;
  
  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private _snackBar: MatSnackBar,
    private router: Router,
    private bottomSheet: MatBottomSheet
  ) {
    this.registerForm = this.fb.group({
      name: [null, [Validators.required, Validators.maxLength(40)]],
      lastname: [null, [Validators.required, Validators.maxLength(40)]],
      email: [null, [Validators.required, Validators.email]],
      password: [null, [Validators.required, Validators.minLength(6), Validators.maxLength(10)]]
    });
  }
  
  ngOnInit() {
    this.checkScreenSize();
    this.loadSavedData();
  }
  
  checkScreenSize() {
    this.isMobile = window.innerWidth < 768;
  }
  
  loadSavedData() {
    const planData = localStorage.getItem('selectedPlan');
    const paymentData = localStorage.getItem('selectedPaymentMethod');
    
    if (planData) {
      this.selectedPlan = JSON.parse(planData);
    }
    
    if (paymentData) {
      this.selectedPaymentMethod = JSON.parse(paymentData);
    }
  }
  
  togglePasswordVisibility() {
    this.passwordVisible = !this.passwordVisible;
  }
  
  getInputError(field: string): boolean {
    const control = this.registerForm.get(field);
    return control ? (control.invalid && (control.dirty || control.touched)) : false;
  }
  
  getTypeError(field: string, type: string): boolean {
    const control = this.registerForm.get(field);
    return control ? (control.hasError(type) && (control.dirty || control.touched)) : false;
  }
  
  allowOnlyLetters(event: KeyboardEvent): boolean {
    const pattern = /[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/;
    const inputChar = String.fromCharCode(event.charCode);
    
    if (!pattern.test(inputChar)) {
      event.preventDefault();
      return false;
    }
    return true;
  }
  
  limitInputLength(event: any) {
    const input = event.target;
    if (input.value.length > 40) {
      input.value = input.value.slice(0, 40);
    }
  }
  
  limitPasswordInput(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.value.length > 10) {
      input.value = input.value.slice(0, 10);
    }
  }
  
  validateEmailFormat(event: Event): void {
    const emailControl = this.registerForm.get('email');
    const emailValue = (event.target as HTMLInputElement).value;
    
    if (emailControl) {
      const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailPattern.test(emailValue) && emailValue) {
        emailControl.setErrors({ invalidFormat: true });
      }
    }
  }
  
  validateUserEmail() {
    const email = this.registerForm.get('email')?.value;
    if (!email) return;
    
    this.authService.validateEmail(email).subscribe({
      next: (response: EmailCheckResponse) => {
        if (response.isExist) {
          this.emailExists = true;
          this.showSnackBar('Este email ya está registrado. Por favor inicia sesión.', 'snack-red snack-bottom');
        } else {
          this.emailExists = false;
        }
      },
      error: (err: any) => {
        console.error('Error al verificar email:', err);
      }
    });
  }
  
  showSnackBar(message: string, panelClass: string) {
    this._snackBar.open(message, 'Cerrar', {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: [panelClass]
    });
  }
  
  onSubmit() {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }
    
    if (this.emailExists) {
      this.showSnackBar('Este email ya está registrado. Por favor inicia sesión.', 'snack-red snack-bottom');
      return;
    }
    
    this.isLoading = true;
    
    const userData = {
      firstname: this.registerForm.get('name')?.value,
      lastname: this.registerForm.get('lastname')?.value,
      email: this.registerForm.get('email')?.value,
      password: this.registerForm.get('password')?.value,
      plan: this.selectedPlan,
      paymentMethod: this.selectedPaymentMethod
    };
    
    // Aquí iría la lógica para procesar el registro y pago
    console.log('Procesando registro con:', userData);
    
    // Simular proceso completado
    setTimeout(() => {
      this.isLoading = false;
      // Limpiar datos guardados
      localStorage.removeItem('selectedPlan');
      localStorage.removeItem('selectedPaymentMethod');
      
      // Navegar a la página de éxito
      this.router.navigate(['/premium/subscription-success']);
    }, 2000);
  }
  
  onContinue() {
    this.onSubmit();
  }
  
  onBackClick() {
    this.router.navigate(['/paywall']);
  }
  
  onClose() {
    // Limpiar datos guardados
    localStorage.removeItem('selectedPlan');
    localStorage.removeItem('selectedPaymentMethod');
    
    // Navegar a la página anterior o a una página específica
    this.router.navigate(['/home']);
  }
  
  onTermsClick() {
    try {
      // Importar el componente TerminosCondicionesGlobalComponent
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