import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, TemplateRef, ViewChild, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarConfig, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { OperatorsComponent } from '@shared/components/operators/operators.component';
import { AuthService } from '@services/auth.service';
// Módulos de Angular Material
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { MatButtonModule } from '@angular/material/button';
import { AppComponent } from '../../../app.component';
import { ClevertapService } from '@shared/services/clevertap.service';
import { OperatorEnum } from '@shared/enums/operators.enums';
import { TermConditionsOperatorComponent } from '@shared/components/term-conditions-operator/term-conditions-operator.component';
import { PAYMENT_CARD, PAYMENT_DIGITEL, PAYMENT_METHODS_ALL, PAYMENT_MOVISTAR } from '@shared/constants/paywall.const';
import { RoleService } from '../../../services/role.service';
@Component({
  selector: 'app-operator',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    RouterModule,
    ReactiveFormsModule,
    MatSnackBarModule,
    OperatorsComponent,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    TermConditionsOperatorComponent,
  ],
  templateUrl: './operator.component.html',
  styleUrls: ['./operator.component.scss', 'operator-mobile.component.scss'],
})
export default class OperatorComponent {
  passwordVisible = false;
  emailForm: FormGroup;
  public errMessage = signal<string | null>(null);
  private _snackBar = inject(MatSnackBar);
  private router = inject(Router);
  private authService = inject(AuthService);
  clevertapService = inject(ClevertapService);
  private readonly roleService = inject(RoleService);
  @ViewChild('modalTerm') modalInfo!: TemplateRef<any>;
  private  _bottomSheet = inject(MatBottomSheet);
  operador:any
  token:any
  operadorData:any = {
    fechamarcaje: 'Cargando...',
    precio: 'Cargando...',
    total_precio: 'Cargando...'
  };
  isLoadingOperator = signal<boolean>(true);
  emailExists: boolean = false;
  isLoading = signal<boolean>(false);
  responseTry:any
  tryandbuy:boolean = false;
  fechaMarcaje = new Date();
  userData: any = null;
  public email = signal<string | null>('');
  public phone = signal<string | null>('');
  public role = signal<string | null>('');
  orpetorsEnum = OperatorEnum
  paymentMethods = PAYMENT_METHODS_ALL;
  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute, 
    private appComponent: AppComponent, 
    private cdr: ChangeDetectorRef) {
      
    this.token=localStorage.getItem('token');
    this.emailForm = this.fb.group({
      email: [null, [Validators.required, Validators.email]],
      password: [null, [Validators.required, Validators.minLength(6)]],
      name: [null,[Validators.required, Validators.maxLength(40)]],
      phone: [null,[Validators.required]],
      phoneCode: [this.operador == 'digitel' ? '412' : '414', [Validators.required]],
      lastname: ['',[Validators.required, Validators.maxLength(40)]],
    });
    this.route.paramMap.subscribe(params => {
      this.operador = params.get('operator');
      if (this.operador) {
        this.loadOperatorDetail();
        // Actualizar el código de teléfono según el operador
        this.emailForm.get('phoneCode')?.setValue(this.operador == 'digitel' ? '412' : '414');
      }
    });

    // Si el token está presente, consultamos la información del usuario
    if (this.token) {
      const userId = localStorage.getItem('userId');
      
      if (userId) {
        this.loadUserData(userId);
        this.email.set(localStorage.getItem('email'));
        this.role.set( localStorage.getItem('role'));
        this.phone.set(localStorage.getItem('phone'));
      }
      
      // Quitar validaciones de email y password
      this.emailForm.get('email')?.clearValidators();
      this.emailForm.get('password')?.clearValidators();

      // Actualizar el estado del formulario después de remover validaciones
      this.emailForm.get('email')?.updateValueAndValidity();
      this.emailForm.get('password')?.updateValueAndValidity();
    }
    this.appComponent.tryAndBuy$.subscribe((tryAndBuy) => {
      this.responseTry = tryAndBuy;
      this.tryandbuy = tryAndBuy ? tryAndBuy.active : false;
      this.cdr.markForCheck();
    });
  }

  loadUserData(userId: string) {
    this.authService.getUser()?.subscribe({
      next: (userData) => {
        this.userData = userData;
        
        // Cargar datos en el formulario
        if (userData) {
          // Cargar nombre y apellido
          this.emailForm.get('name')?.setValue(userData.firstname || '');
          this.emailForm.get('lastname')?.setValue(userData.lastname || '');
          
          // Cargar email aunque esté oculto
          this.emailForm.get('email')?.setValue(userData.email || '');
        }
      },
      error: (err) => {
        console.error('Error al obtener datos del usuario:', err);
        this.showSnackBar('No se pudieron cargar los datos del usuario.', 'snack-red snack-bottom');
      }
    });
  }

  loadOperatorDetail() {
    this.isLoadingOperator.set(true);
    this.authService.getOperatorDetail(this.operador).subscribe({
      next: (response) => {
        this.operadorData = response;
        this.isLoadingOperator.set(false);
      },
      error: (err) => {
        console.error('Error al obtener detalles del operador:', err);
        this.operadorData = {
          fechamarcaje: 'No disponible',
          precio: 'No disponible',
          total_precio: 'No disponible'
        };
        this.isLoadingOperator.set(false);
        // this.showSnackBar('Error al cargar los datos del operador. Por favor, intente nuevamente.', 'snack-red snack-bottom');
      }
    });
  }

  togglePasswordVisibility() {
    this.passwordVisible = !this.passwordVisible;
  }
  openBottomSheet(): void {
    this._bottomSheet.open(this.modalInfo, {
      panelClass: 'custom-bottom-sheet',
      hasBackdrop: true,
      disableClose: false
    });
  }

  closeSheet(): void {
    this._bottomSheet.dismiss();
  }
  get mapData() {
    const formValue = { ...this.emailForm.value };
    
    return {
      firstname: formValue.name +' '+formValue.lastname,
      lastname: formValue.lastname,
      password: formValue.password,
      email: formValue.email,
      phone: '58' + formValue.phoneCode + formValue.phone
    };
  }

  save() {
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }

    // Activar el estado de carga
    this.isLoading.set(true);

    // Preparar los datos para la suscripción según si el usuario está logueado o no
    let subscriptionData: any;
    const phoneCode = this.emailForm.get('phoneCode')?.value;
    const phone = this.emailForm.get('phone')?.value;
    
    if (this.token) {
      // Si el usuario está logueado, incluir también el email del localStorage
      const email = localStorage.getItem('email');
      subscriptionData = {
        firstname: this.emailForm.get('name')?.value,
        lastname: this.emailForm.get('lastname')?.value,
        phone: '58' + phoneCode + phone,
        email: email || ''  // Incluir el email del localStorage o string vacío si no existe
      };
    } else {
      subscriptionData = {
        firstname: this.emailForm.get('name')?.value,
        lastname: this.emailForm.get('lastname')?.value,
        password: this.emailForm.get('password')?.value,
        email: this.emailForm.get('email')?.value,
        phone: '58' + phoneCode + phone
      };
    }

    // Llamar al endpoint de suscripción
    this.authService.userSubscription(this.operador, subscriptionData).subscribe({
      next: (response) => {
        // Desactivar el estado de carga
        this.isLoading.set(false);
        
        // Si el usuario no está logueado, guardar los datos de sesión
    
          localStorage.setItem('name', JSON.parse(JSON.stringify(response)).firstname);
     
          localStorage.setItem('email', JSON.parse(JSON.stringify(response)).email);
          this.roleService.role = JSON.parse(JSON.stringify(response))?.tier?.name;
          localStorage.setItem('userId', JSON.parse(JSON.stringify(response)).id.toString());
          if (!this.token) {
            localStorage.setItem('token', JSON.parse(JSON.stringify(response)).token);
          }
          const userId= JSON.parse(JSON.stringify(response)).phone ?? JSON.parse(JSON.stringify(response)).email
          const dataClevertap = {
            timestamp: new Date(),
            user_id: userId ?? '',
            device_type: this.clevertapService.detectDevice(),
            carrier:this.operador,
            subscription_status: this.operador === 'digitel' ? 'completed' : 'pending',
            user_subscription: JSON.parse(JSON.stringify(response))?.tier?.name ?? 'guest'
          }
          this.sendEventClevertapOperator(dataClevertap);
        
        // Abrir la página de pago según el operador
    
        this.router.navigate(['/premium/subscription-success']);
        
      },
      error: (err) => {
        // Desactivar el estado de carga
        this.isLoading.set(false);
        this.authService.finalLoading();
        const phoneCode = this.emailForm.get('phoneCode')?.value;
        const phone = this.emailForm.get('phone')?.value;
        const userId= '58' + phoneCode + phone
        const dataClevertap = {
          timestamp: new Date(),
          user_id: userId ?? '',
          device_type: this.clevertapService.detectDevice(),
          carrier: this.operador,
          subscription_status: 'failed',
          user_subscription: this.role() ?? 'guest'
        }
        this.sendEventClevertapOperator(dataClevertap);
        // Verificar si es un error 401 y mostrar el mensaje específico
        if (err.status === 401 && err.error && err.error.message) {
          this.showSnackBar(err.error.message, 'snack-red snack-bottom');
          this.errMessage.set(err.error.message);
        } else {
          // Otro tipo de error
          const errorMessage = err?.error?.message || 'Ha ocurrido un error';
          this.showSnackBar(errorMessage, 'snack-red snack-bottom');
          this.errMessage.set(errorMessage);
        }
        
      }
    });
  }

  // Método personalizado para mostrar SnackBar
  showSnackBar(message: string, panelClass: string) {
    // Configurar el snackbar con posicionamiento forzado en la parte inferior
    const config:MatSnackBarConfig = {
      duration: 5000,
      horizontalPosition: "center",
      verticalPosition: "bottom",
      panelClass: panelClass.split(' ') // Convertir la cadena con espacios en un array de clases
    };
    
    // Abrir el snackbar con la configuración especificada
    this._snackBar.open(message, '', config);
  }

  limitPasswordInput(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.value.length > 10) {
      input.value = input.value.substring(0, 10);
    }
  }

  getTypeError(field: any, type: any) {
    return this.emailForm.get(field)?.invalid && this.emailForm.get(field)?.touched && this.emailForm.get(field)?.hasError(type);
  }

  getInputError(field: any) {
    return this.emailForm.get(field)?.invalid && this.emailForm.get(field)?.touched;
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

  allowOnlyNumbers(event: KeyboardEvent): boolean {
    const inputChar = event.key;
    
    // Permitir teclas de navegación y control
    const allowedKeys = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Home', 'End'];
    if (allowedKeys.includes(inputChar)) {
      return true;
    }

    // Permitir números del 0 al 9
    const isNumber = /^[0-9]$/.test(inputChar);
    
    if (!isNumber) {
      event.preventDefault();
      return false;
    }

    // Obtener el input actual
    const input = event.target as HTMLInputElement;
    const currentValue = input.value;
    const selectionStart = input.selectionStart;
    const selectionEnd = input.selectionEnd;

    // Verificar si excede el máximo de 7 caracteres
    if (currentValue.length >= 7 && selectionStart === selectionEnd) {
      event.preventDefault();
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

  limitPhoneLength(event: any) {
    const maxLength = 7;
    const inputField = event.target;
    
    // Elimina cualquier carácter que no sea número
    inputField.value = inputField.value.replace(/\D/g, '');
    
    // Limita la longitud a 7 caracteres
    if (inputField.value.length > maxLength) {
      inputField.value = inputField.value.slice(0, maxLength);
    }
    
    // Actualiza el valor en el formulario
    this.emailForm.get('phone')?.setValue(inputField.value);
  }

  validateUserEmail() {
    const email = this.emailForm.get('email')?.value;
    if (email && this.emailForm.get('email')?.valid) {
      this.authService.validateEmail(email).subscribe({
        next: (response) => {
          // Si el email es válido y existe, mostramos el enlace de recuperación
          this.emailExists = response.isExist;
        },
        error: (err) => {
          console.error('Error al validar email:', err);
          this.emailExists = false;
        }
      });
    } else {
      this.emailExists = false;
    }
  }

  validateEmailFormat(event: Event): void {
    const input = event.target as HTMLInputElement;
    const email = input.value;
    
    // Expresión regular completa para validar formato de email
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    
    // Validar el formato
    const isValidFormat = emailRegex.test(email);
    
    // Obtener el control del formulario
    const emailControl = this.emailForm.get('email');
    
    if (email && !isValidFormat) {
      // Si hay texto pero el formato es inválido, establecer error personalizado
      emailControl?.setErrors({ 'invalidFormat': true });
    } else {
      // Mantener otros errores si existen, pero quitar el error de formato
      const currentErrors = emailControl?.errors || {};
      if (currentErrors['invalidFormat']) {
        delete currentErrors['invalidFormat'];
        
        // Si no quedan errores, establecer a null, de lo contrario mantener los otros errores
        emailControl?.setErrors(Object.keys(currentErrors).length ? currentErrors : null);
      }
    }
  }

  sendEventClevertapOperator(dataClevertap:any){
    this.clevertapService.sendEvent("direct_subscription_started", dataClevertap);
  }

  getLogoOperator(){
    return this.paymentMethods.find(method => method.id === this.operador)?.logoOperator;
  }
}
