import { Component, input, output, signal, inject, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '@shared/services/auth.service';
import { ModalService } from '@shared/services/modal.service';
import { UtilsService } from '@shared/utils/utils.service';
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
export class PaywallRegisterComponent implements OnInit {
  private utilsService = inject(UtilsService);
  
  selectedPlan = input<any>();
  registerComplete = output<any>();
  
  registerForm: FormGroup;
  passwordVisible = signal(false);
  emailExists = signal(false);
  isLoading = signal(false);
  isMobile = signal(false);
  
  // Servicios inyectados
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private _snackBar = inject(MatSnackBar);
  private modalService = inject(ModalService);

  constructor() {
    this.registerForm = this.fb.group({
      firstname: [null, [Validators.required, Validators.maxLength(40)]],
      lastname: [null, [Validators.required, Validators.maxLength(40)]],
      email: [null, [Validators.required, Validators.email]],
      password: [null, [Validators.required, Validators.minLength(6), Validators.maxLength(10)]]
    });
  }
  
  ngOnInit() {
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
  
  togglePasswordVisibility() {
    this.passwordVisible.set(!this.passwordVisible());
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
        this.emailExists.set(response.isExist);
        if (response.isExist) {
          this.showSnackBar('Este email ya está registrado. Por favor inicia sesión.', 'snack-red snack-bottom');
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
    
    if (this.emailExists()) {
      this.showSnackBar('Este email ya está registrado. Por favor inicia sesión.', 'snack-red snack-bottom');
      return;
    }
    
    this.isLoading.set(true);
    
    const userData = {
      firstname: this.registerForm.get('firstname')?.value,
      lastname: this.registerForm.get('lastname')?.value,
      email: this.registerForm.get('email')?.value,
      password: this.registerForm.get('password')?.value,
      plan: this.selectedPlan()
    };
    
    // Emitir el evento con los datos del usuario registrado
    this.registerComplete.emit(userData);
    this.isLoading.set(false);
  }
  onTermsClick() {
    this.modalService.openTermsAndConditions({
      panelClass: 'custom-bottom-sheet'
    });
  }
  
  closeSheet() {
    this.modalService.closeBottomSheets();
  }
} 