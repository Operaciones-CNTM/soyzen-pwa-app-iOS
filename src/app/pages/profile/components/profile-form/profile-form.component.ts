import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { UserAuth } from '@shared/interfaces/user-request.interface';
import { OnlyNumberDirective } from '@shared/directives/only-number.directive';
import { UserServiceService } from '@shared/services/userService.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE, MatNativeDateModule, NativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import utc from 'dayjs/plugin/utc';
import { CustomDateAdapter, MY_DATE_FORMATS } from '@shared/customs/custom-date.adapter';

// Inicializar los plugins de dayjs
dayjs.extend(customParseFormat);
dayjs.extend(utc);

@Component({
  selector: 'app-profile-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatRadioModule,
    MatSelectModule,
    OnlyNumberDirective,
    MatDatepickerModule,
    MatNativeDateModule
  ],
  providers: [
    { provide: DateAdapter, useClass: CustomDateAdapter, deps: [MAT_DATE_LOCALE] },
    { provide: MAT_DATE_FORMATS, useValue: MY_DATE_FORMATS },
    { provide: MAT_DATE_LOCALE, useValue: 'es-ES' }
  ],
  templateUrl: './profile-form.component.html',
  styleUrl: './profile-form.component.scss'
})
export class ProfileFormComponent implements OnInit, OnChanges {
  @Input() userData!: UserAuth;
  @Input() avatarFile: File | null = null;
  @Output() loadProfile = new EventEmitter<void>();
  private formBuilder = inject(FormBuilder);
  private phonePrefix: string = '';
  private phoneNumber: string = '';
  private userService = inject(UserServiceService);
  private snackBar = inject(MatSnackBar);
  
  // Fecha máxima seleccionable (hoy)
  maxDate: Date = new Date();

  profileForm = this.formBuilder.group({
    firstname: ['', [Validators.maxLength(40)]],
    lastname: ['', [Validators.maxLength(40)]],
    email: ['', [Validators.email, Validators.pattern('^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$')]],
    phonePrefix: [''],
    phone: [''],
    birthdate: [new Date()],
    gender: ['']
  });

  isGuestEmail = false;

  public codePhoneList = signal<any[]>([
    {code:'0412',value:'412'},
    {code:'0422',value:'422'},
    {code:'0414',value:'414'},
    {code:'0424',value:'424'},
    {code:'0422',value:'422'}
  ]);

  public hasFormChanges = signal<boolean>(false);

  ngOnInit() {
    this.profileForm.valueChanges.subscribe(() => {
      this.checkFormChanges();
    });
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['userData']?.currentValue) {
      console.log('userData changed:', this.userData);
      this.loadProfileData();
    }
    
    // Detectar cambios en avatarFile
    if (changes['avatarFile']) {
      console.log('avatarFile changed:', this.avatarFile);
      this.checkFormChanges();
    }
  }

  private loadProfileData() {
    if (!this.userData) return;

    // Extraemos los datos del teléfono
    this.extractPhoneData();

    // Formatear la fecha usando dayjs
    let birthdate: any = null;
    if (this.userData.birthdate) {
      console.log('this.userData.birthdate', this.userData.birthdate);
      // Convertir la fecha a un objeto Date para el datepicker
      // Usar la fecha sin modificar la zona horaria
      const parts = this.userData.birthdate.split('T')[0].split('-');
      const date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
      birthdate = date;
      console.log('birthdate', birthdate);
    }

    // Actualizamos el formulario con todos los valores
    this.profileForm.patchValue({
      firstname: this.validateMaxLength(this.userData.firstname, 40) || '',
      lastname: this.validateMaxLength(this.userData.lastname, 40) || '',
      email: this.userData.email || '',
      phonePrefix: this.phonePrefix || '412',
      phone: this.phoneNumber || '',
      birthdate: birthdate,
      gender: this.userData.gender || ''
    }, { emitEvent: false });
    console.log('profileForm', this.profileForm.value);
    // Aplicamos las restricciones después de cargar los datos
    this.checkEmailRestrictions();
    
    // Reseteamos el estado del formulario
    this.profileForm.markAsPristine();
    this.hasFormChanges.set(false);

    // Forzamos la detección de cambios
    setTimeout(() => {
      this.checkFormChanges();
    });
  }

  private checkEmailRestrictions() {
    const email = this.profileForm.get('email')?.value;
    this.isGuestEmail = email?.includes('@soyzenguest.') || false;
    
    if (email && !this.isGuestEmail) {
      this.profileForm.get('email')?.disable();
    } else {
      this.profileForm.get('email')?.enable();
    }

    if (this.userData.phone) {
      this.profileForm.get('phonePrefix')?.disable();
      this.profileForm.get('phone')?.disable();
    }
  }

  clearField(fieldName: string) {
    if ((fieldName === 'email' && !this.isGuestEmail) || 
        (fieldName.includes('phone') && this.userData.phone)) {
      return;
    }
    this.profileForm.get(fieldName)?.setValue('');
    
    // Si es el campo de fecha, actualizar el estado del formulario
    if (fieldName === 'birthdate') {
      this.hasFormChanges.set(true);
    }
  }

  allowOnlyLetters(event: KeyboardEvent, maxLength: number = 40) {
    const input = event.target as HTMLInputElement;
    const pattern = /[a-zA-Z\s]/;
    const inputChar = String.fromCharCode(event.charCode);

    if (!pattern.test(inputChar) || input.value.length >= maxLength) {
      event.preventDefault();
    }
  }

  async onSubmit() {
    if (this.profileForm.valid) {
      try {
        const birthDateStr = this.profileForm.get('birthdate')?.value;
        let birthdate = '';
        
        if (birthDateStr) {
          console.log('birthDateStr', birthDateStr);
          // Convertir de DD/MM/YYYY a YYYY-MM-DD usando dayjs
          birthdate = dayjs(birthDateStr).format('YYYY-MM-DD');
        }

        const updateData: Partial<UserAuth> = {
          firstname: this.profileForm.value.firstname || '',
          lastname: this.profileForm.value.lastname || '',
          email: this.profileForm.value.email || this.userData.email,
          birthdate: birthdate,
          gender: this.profileForm.value.gender || '',
          phone: this.profileForm.value.phonePrefix && this.profileForm.value.phone ? 
            `58${this.profileForm.value.phonePrefix}${this.profileForm.value.phone}` : 
            this.userData.phone
        };

        let response;
        
        // Si hay archivo de avatar, usar el método con imagen
        if (this.avatarFile) {
          console.log('Actualizando perfil con nueva imagen...');
          response = await this.userService.updateUserWithImage(
            this.userData.id, 
            updateData,
            this.avatarFile
          ).toPromise();
        } else {
          // Si no hay archivo, usar el método normal
          console.log('Actualizando perfil sin imagen...');
          response = await this.userService.updateUser(this.userData.id, updateData).toPromise();
        }
        
        if (response) {
          this.snackBar.open('Perfil actualizado exitosamente', 'Cerrar', {
            duration: 3000,
            horizontalPosition: 'center',
            verticalPosition: 'bottom',
            panelClass: ['bottom-snackbar']
          });
          
          // Actualizar el formulario con los nuevos datos
          this.userData = response;
          this.loadProfile.emit();
          this.hasFormChanges.set(false);
        }
      } catch (error) {
        console.error('Error al actualizar el perfil:', error);
        this.snackBar.open('Error al actualizar el perfil', 'Cerrar', {
          duration: 3000,
          horizontalPosition: 'center',
          verticalPosition: 'bottom',
          panelClass: ['bottom-snackbar']
        });
      }
    }
  }

  private extractPhoneData() {
    if (this.userData?.phone) {
      const fullPhone = this.userData.phone;
      // Eliminamos el prefijo del país (58) si existe
      const phoneWithoutCountry = fullPhone.startsWith('58') ? fullPhone.substring(2) : fullPhone;
      console.log('phoneWithoutCountry', phoneWithoutCountry);
      if (phoneWithoutCountry.length >= 4) {
        const phoneWithoutCountryAndPrefix = fullPhone.startsWith('0') ? fullPhone.substring(1) : phoneWithoutCountry;
        // Extraemos los primeros 3 dígitos para el prefijo
        this.phonePrefix = phoneWithoutCountryAndPrefix.substring(0, 3);
        // El resto es el número de teléfono
        this.phoneNumber = phoneWithoutCountryAndPrefix.substring(3);
        
        console.log('Phone data extracted:', {
          original: fullPhone,
          prefix: this.phonePrefix,
          number: this.phoneNumber
        });
      }
    }
  }

  private checkFormChanges() {
    if (!this.userData) return;

    const currentValues = this.profileForm.value;
    const originalValues = {
      firstname: this.userData.firstname || '',
      lastname: this.userData.lastname || '',
      email: this.userData.email || '',
      phonePrefix: this.phonePrefix || '412',
      phone: this.phoneNumber || '',
      birthdate: this.userData.birthdate ? dayjs(this.userData.birthdate).format('DD/MM/YYYY') : '',
      gender: this.userData.gender || ''
    };

    const hasFormChanges = Object.keys(currentValues).some(key => {
      return currentValues[key as keyof typeof currentValues] !== originalValues[key as keyof typeof originalValues];
    });

    // También considerar si hay un archivo de avatar seleccionado
    const hasAvatarChange = this.avatarFile !== null;

    this.hasFormChanges.set(hasFormChanges || hasAvatarChange);
  }

  private validateMaxLength(value: string | null | undefined, maxLength: number): string {
    if (!value) return '';
    return value.slice(0, maxLength);
  }

  // Agregar getter para facilitar la validación en el template
  get emailControl() {
    return this.profileForm.get('email');
  }

  // Agregar método para obtener mensaje de error
  getEmailErrorMessage(): string {
    if (this.emailControl?.hasError('required')) {
      return 'El correo electrónico es requerido';
    }
    if (this.emailControl?.hasError('email') || this.emailControl?.hasError('pattern')) {
      return 'Formato de correo electrónico inválido';
    }
    return '';
  }

  // Reemplazar el método onDateChange por onDateSelected
  onDateSelected() {
    const dateValue = this.profileForm.get('birthdate')?.value;
    console.log('dateValue', dateValue);
    if (dateValue) {
      // Si es un objeto Date, formatearlo como string
      if (Object.prototype.toString.call(dateValue) === '[object Date]') {
        console.log('dateValue es un objeto Date');
        const formattedDate = dayjs(dateValue).toDate();
        console.log('formattedDate', formattedDate);
        this.profileForm.patchValue({
          birthdate: formattedDate
        }, { emitEvent: false });
      }
      
      this.hasFormChanges.set(true);
    }
  }
}
