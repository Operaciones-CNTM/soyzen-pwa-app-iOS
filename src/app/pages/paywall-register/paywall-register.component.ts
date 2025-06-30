import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule, MatSnackBarConfig } from '@angular/material/snack-bar';
import { Router, RouterModule } from '@angular/router';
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
    RouterModule,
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
  token: any = null;
  userData: any = null;
  
  registerForm: FormGroup;
  passwordVisible = false;
  emailExists: boolean = false;
  isLoading = false;
  
  // Propiedades para controlar si los campos están precargados
  isNamePrecargado: boolean = false;
  isLastnamePrecargado: boolean = false;
  
  // Signal para mostrar errores del backend igual que en operator
  public errMessage = signal<string | null>(null);
  
  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private _snackBar: MatSnackBar,
    private router: Router,
    private bottomSheet: MatBottomSheet
  ) {
    this.token = localStorage.getItem('token');
    
    this.registerForm = this.fb.group({
      name: [null, [Validators.required, Validators.maxLength(40)]],
      lastname: [null, [Validators.required, Validators.maxLength(40)]],
      email: [null, [Validators.required, Validators.email, this.noGuestEmailValidator]],
      password: [null, [Validators.required, Validators.minLength(6), Validators.maxLength(10)]]
    });

    // Si el token está presente, consultamos la información del usuario y removemos validaciones
    if (this.token) {
      const userId = localStorage.getItem('userId');
      
      if (userId) {
        this.loadUserData(userId);
      }
      
      // Quitar validaciones de email y password si está logueado
      this.registerForm.get('email')?.clearValidators();
      this.registerForm.get('password')?.clearValidators();

      // Actualizar el estado del formulario después de remover validaciones
      this.registerForm.get('email')?.updateValueAndValidity();
      this.registerForm.get('password')?.updateValueAndValidity();
    }
  }
  
  ngOnInit() {
    this.checkScreenSize();
    this.loadSavedData();
    
    // Validar que exista un plan seleccionado
    this.validateSelectedPlan();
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
    
    // Validar plan después de cargar los datos
    this.validateSelectedPlan();
  }

  /**
   * Valida si hay un plan seleccionado, si no lo hay redirije a /paywall
   */
  private validateSelectedPlan() {
    if (!this.selectedPlan || !this.selectedPlan.id) {
      console.log('⚠️ No hay plan seleccionado, redirigiendo a /paywall');
      this.router.navigate(['/paywall']);
      return;
    }
    console.log('✅ Plan válido encontrado:', this.selectedPlan);
  }

  loadUserData(userId: string) {
    this.authService.getUser()?.subscribe({
      next: (userData) => {
        console.log('Datos del usuario:', userData);
        this.userData = userData;
        
        // Cargar datos en el formulario
        if (userData) {
          // Cargar nombre y apellido
          const firstname = userData.firstname || '';
          const lastname = userData.lastname || '';
          
          this.registerForm.get('name')?.setValue(firstname);
          this.registerForm.get('lastname')?.setValue(lastname);
          
          // Establecer si los campos están precargados
          this.isNamePrecargado = firstname.trim() !== '';
          this.isLastnamePrecargado = lastname.trim() !== '';
          
          // Solo cargar email si no es de @soyzenguest.com
          const userEmail = userData.email || '';
          if (!userEmail.includes('@soyzenguest.com')) {
            this.registerForm.get('email')?.setValue(userEmail);
          }
          if (userEmail.includes('@soyzenguest.com')) {
            // Agregar validador de email y contraseña si no es de @soyzenguest.com
            this.registerForm.get('email')?.addValidators([Validators.required, Validators.email, this.noGuestEmailValidator]);
            this.registerForm.get('email')?.updateValueAndValidity();
            this.registerForm.get('password')?.addValidators([Validators.required, Validators.minLength(6), Validators.maxLength(10)]);
            this.registerForm.get('password')?.updateValueAndValidity();
          }
        }
      },
      error: (err) => {
        console.error('Error al obtener datos del usuario:', err);
        this.showSnackBar('No se pudieron cargar los datos del usuario.', 'snack-red snack-bottom');
      }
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
  
  /**
   * Verifica si un campo está en modo de solo lectura
   */
  isFieldReadonly(field: string): boolean {
    switch (field) {
      case 'name':
        return this.isNamePrecargado;
      case 'lastname':
        return this.isLastnamePrecargado;
      default:
        return false;
    }
  }

  /**
   * Verifica si el usuario actual tiene un email de soyzenguest
   */
  hasGuestEmail(): boolean {
    return this.userData?.email?.includes('@soyzenguest.com') || false;
  }

  /**
   * Validador personalizado para evitar emails ficticios
   */
  private noGuestEmailValidator(control: any) {
    const email = control.value;
    if (email && email.includes('@soyzenguest.com')) {
      return { guestEmail: true };
    }
    return null;
  }
  
  allowOnlyLetters(event: KeyboardEvent): boolean {
    const inputChar = event.key;

    // Verificar si la tecla presionada no es una letra (mayúscula o minúscula)
    const isLetter = /^[a-zA-ZñÑáéíóúÁÉÍÓÚ\s]+$/.test(inputChar);

    if (!isLetter && event.key !== 'Backspace') { // Si no es letra y no es la tecla de retroceso
      event.preventDefault(); // Evitar que se escriba
      return false;
    }
    return true;
  }
  
  limitInputLength(event: any) {
    const maxLength = 40;
    const inputField = event.target;
    
    if (inputField.value.length > maxLength) {
      inputField.value = inputField.value.slice(0, maxLength);
    }
  }

  /**
   * Valida y limita el campo de nombre para que solo contenga letras y máximo 40 caracteres
   * Compatible con Android y otros dispositivos móviles
   */
  validateAndLimitName(event: any) {
    const input = event.target as HTMLInputElement;
    let value = input.value;
    
    // Remover caracteres que no sean letras, espacios o caracteres especiales del español
    const onlyLettersRegex = /[^a-zA-ZñÑáéíóúÁÉÍÓÚ\s]/g;
    const cleanedValue = value.replace(onlyLettersRegex, '');
    
    // Limitar a 40 caracteres
    const limitedValue = cleanedValue.slice(0, 40);
    
    // Actualizar el valor del input si fue modificado
    if (value !== limitedValue) {
      input.value = limitedValue;
      // Actualizar el FormControl
      this.registerForm.get('name')?.setValue(limitedValue);
    }
  }

  /**
   * Valida y limita el campo de apellido para que solo contenga letras y máximo 40 caracteres
   * Compatible con Android y otros dispositivos móviles
   */
  validateAndLimitLastname(event: any) {
    const input = event.target as HTMLInputElement;
    let value = input.value;
    
    // Remover caracteres que no sean letras, espacios o caracteres especiales del español
    const onlyLettersRegex = /[^a-zA-ZñÑáéíóúÁÉÍÓÚ\s]/g;
    const cleanedValue = value.replace(onlyLettersRegex, '');
    
    // Limitar a 40 caracteres
    const limitedValue = cleanedValue.slice(0, 40);
    
    // Actualizar el valor del input si fue modificado
    if (value !== limitedValue) {
      input.value = limitedValue;
      // Actualizar el FormControl
      this.registerForm.get('lastname')?.setValue(limitedValue);
    }
  }
  
  limitPasswordInput(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.value.length > 10) {
      input.value = input.value.substring(0, 10);
    }
  }
  
  validateEmailFormat(event: Event): void {
    const input = event.target as HTMLInputElement;
    const email = input.value;
    
    // Expresión regular completa para validar formato de email
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    
    // Validar el formato
    const isValidFormat = emailRegex.test(email);
    
    // Validar que no sea un email ficticio de soyzenguest
    const isGuestEmail = email && email.includes('@soyzenguest.com');
    
    // Obtener el control del formulario
    const emailControl = this.registerForm.get('email');
    
    if (email && !isValidFormat) {
      // Si hay texto pero el formato es inválido, establecer error personalizado
      emailControl?.setErrors({ 'invalidFormat': true });
    } else if (isGuestEmail) {
      // Si contiene el dominio ficticio, establecer error específico
      emailControl?.setErrors({ 'guestEmail': true });
    } else {
      // Mantener otros errores si existen, pero quitar los errores de formato y guest
      const currentErrors = emailControl?.errors || {};
      if (currentErrors['invalidFormat']) {
        delete currentErrors['invalidFormat'];
      }
      if (currentErrors['guestEmail']) {
        delete currentErrors['guestEmail'];
      }
      
      // Si no quedan errores, establecer a null, de lo contrario mantener los otros errores
      emailControl?.setErrors(Object.keys(currentErrors).length ? currentErrors : null);
    }
  }
  
  validateUserEmail() {
    const email = this.registerForm.get('email')?.value;
    if (email && this.registerForm.get('email')?.valid) {
      this.authService.validateEmail(email).subscribe({
        next: (response: EmailCheckResponse) => {
          console.log('Validación de email:', response);
          // Si el email es válido y existe, mostramos el enlace de recuperación
          this.emailExists = response.isExist;
        },
        error: (err: any) => {
          console.error('Error al verificar email:', err);
          this.emailExists = false;
        }
      });
    } else {
      this.emailExists = false;
    }
  }
  
  showSnackBar(message: string, panelClass: string) {
    // Configurar el snackbar con posicionamiento forzado en la parte inferior igual que en operator
    const config: MatSnackBarConfig = {
      duration: 5000,
      horizontalPosition: "center",
      verticalPosition: "bottom",
      panelClass: panelClass.split(' ') // Convertir la cadena con espacios en un array de clases
    };
    
    // Abrir el snackbar con la configuración especificada
    this._snackBar.open(message, '', config);
  }
  
  onSubmit() {
    console.log('🚀 onSubmit() iniciado');
    
    if (this.registerForm.invalid) {
      console.log('❌ Formulario inválido');
      this.registerForm.markAllAsTouched();
      return;
    }
    
    this.isLoading = true;
    console.log('⏳ Iniciando carga...');
    
    let subscriptionData: any;
    
    if (this.token) {
      // Si el usuario está logueado, incluir también el email del localStorage
      const email = localStorage.getItem('email');
      subscriptionData = {
        firstname: this.registerForm.get('name')?.value,
        lastname: this.registerForm.get('lastname')?.value,
        email: this.registerForm.get('email')?.value || '',  // Incluir el email del localStorage o string vacío si no existe
        productIdStripe: this.selectedPlan?.productIdStripe || this.selectedPlan?.id
      };
      // agregar password si el localStorage email es de soyzenguest
      if (email && email.includes('@soyzenguest.com')) {
        subscriptionData.password = this.registerForm.get('password')?.value;
      }
    } else {
      subscriptionData = {
        firstname: this.registerForm.get('name')?.value,
        lastname: this.registerForm.get('lastname')?.value,
        email: this.registerForm.get('email')?.value,
        password: this.registerForm.get('password')?.value,
        productIdStripe: this.selectedPlan?.productIdStripe || this.selectedPlan?.id
      };
    }
    
    console.log('📤 Enviando datos de suscripción a Stripe:', subscriptionData);
    console.log('📦 Plan seleccionado:', this.selectedPlan);
    
    this.authService.stripeSubscription(subscriptionData).subscribe({
      next: (response) => {
        console.log('✅ Respuesta de suscripción exitosa:', response);
        this.isLoading = false;
        
        // Verificar si la respuesta tiene responseStripe
        if (!response.responseStripe) {
          console.error('❌ No se recibió responseStripe en la respuesta');
          this.showSnackBar('Error: No se recibieron datos de pago.', 'snack-red snack-bottom');
          return;
        }
        
        console.log('💳 Datos de Stripe recibidos:', response.responseStripe);
        
        // Guardar datos del usuario en localStorage similar al operator.component.ts
        localStorage.setItem('name', response.firstname);
        localStorage.setItem('email', response.email);
        localStorage.setItem('role', response?.tier?.name);
        localStorage.setItem('userId', response.id.toString());
        if (!this.token) {
          localStorage.setItem('token', response.token);
        }
        
        // Guardar datos de Stripe para el checkout
        localStorage.setItem('stripeCheckoutData', JSON.stringify(response.responseStripe));
        console.log('💾 Datos guardados en localStorage');
        
        console.log('🔄 Iniciando redirección inmediata a /paywall-pay-stripe...');
        
        // Método de respaldo para redirección
        this.redirectToPayment();
      },
      error: (error) => {
        console.error('❌ Error en la suscripción:', error);
        this.isLoading = false;
        
        // Manejo de errores igual que en operator component
        // Verificar si es un error 401 y mostrar el mensaje específico
        if (error.status === 401 && error.error && error.error.message) {
          this.showSnackBar(error.error.message, 'snack-red snack-bottom');
          this.errMessage.set(error.error.message);
        } else {
          // Otro tipo de error
          const errorMessage = error?.error?.message || 'Error al procesar la suscripción. Intenta nuevamente.';
          this.showSnackBar(errorMessage, 'snack-red snack-bottom');
          this.errMessage.set(errorMessage);
        }
      }
    });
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

  private redirectToPayment() {
    console.log('🚀 Ejecutando redirectToPayment()');
    
    // Verificar que los datos estén guardados
    const stripeData = localStorage.getItem('stripeCheckoutData');
    if (!stripeData) {
      console.error('❌ No hay datos de Stripe en localStorage');
      this.showSnackBar('Error: No se encontraron datos de pago.', 'snack-red snack-bottom');
      return;
    }
    
    console.log('✅ Datos de Stripe confirmados en localStorage');
    
    // Intentar navegación
    this.router.navigate(['/paywall-pay-stripe']).then((navigationResult) => {
      console.log('✅ Resultado de navegación:', navigationResult);
      if (navigationResult) {
        console.log('🎉 Redirección exitosa a paywall-pay-stripe');
      } else {
        console.error('❌ Falló la redirección a paywall-pay-stripe');
        // Método de respaldo usando window.location
        console.log('🔄 Intentando redirección con window.location...');
        window.location.href = '/paywall-pay-stripe';
      }
    }).catch((error) => {
      console.error('❌ Error durante la navegación:', error);
      // Método de respaldo usando window.location
      console.log('🔄 Usando método de respaldo window.location...');
      window.location.href = '/paywall-pay-stripe';
    });
  }
} 