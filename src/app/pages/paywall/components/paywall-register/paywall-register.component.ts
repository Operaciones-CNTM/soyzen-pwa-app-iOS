import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '@shared/services/auth.service';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { TerminosCondicionesGlobalComponent } from '../../../../shared/components/terminos-condiciones-global/terminos-condiciones-global.component';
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
    MatSnackBarModule
  ],
  templateUrl: './paywall-register.component.html',
  styleUrls: ['./paywall-register.component.scss']
})
export class PaywallRegisterComponent {
  @Input() isMobile: boolean = false;
  @Input() selectedPlan: any;
  @Output() registerComplete = new EventEmitter<any>();
  
  registerForm: FormGroup;
  passwordVisible = false;
  emailExists: boolean = false;
  isLoading = false;
  
  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private _snackBar: MatSnackBar,
    private bottomSheet: MatBottomSheet
  ) {
    this.registerForm = this.fb.group({
      name: [null, [Validators.required, Validators.maxLength(40)]],
      lastname: [null, [Validators.required, Validators.maxLength(40)]],
      email: [null, [Validators.required, Validators.email]],
      password: [null, [Validators.required, Validators.minLength(6), Validators.maxLength(10)]]
    });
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
      plan: this.selectedPlan
    };
    
    // Emitir el evento con los datos del usuario registrado
    this.registerComplete.emit(userData);
    this.isLoading = false;
  }
  onTermsClick() {
    // Abrir el componente de términos y condiciones como bottom sheet
    this.bottomSheet.open(TerminosCondicionesGlobalComponent, {
      panelClass: 'custom-bottom-sheet',
      hasBackdrop: true,
      disableClose: false
    });
  }
  
  closeSheet() {
    this.bottomSheet.dismiss();
  }
} 