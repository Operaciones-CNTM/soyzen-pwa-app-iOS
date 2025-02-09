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
    OnlyNumberDirective
  ],
  templateUrl: './profile-form.component.html',
  styleUrl: './profile-form.component.scss'
})
export class ProfileFormComponent implements OnInit, OnChanges {
  @Input() userData!: UserAuth;
  @Output() loadProfile = new EventEmitter<void>();
  private formBuilder = inject(FormBuilder);
  private phonePrefix: string = '';
  private phoneNumber: string = '';
  private userService = inject(UserServiceService);
  private snackBar = inject(MatSnackBar);

  profileForm = this.formBuilder.group({
    firstname: ['', [Validators.maxLength(40), Validators.required]],
    lastname: ['', [Validators.maxLength(40), Validators.required]],
    email: ['', [Validators.required, Validators.email, Validators.pattern('^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$')]],
    phonePrefix: ['', [Validators.required]],
    phone: ['', [Validators.required]],
    birthdate: ['', [Validators.required]],
    gender: ['', [Validators.required]]
  });

  isGuestEmail = false;

  public codePhoneList = signal<any[]>([
    {code:'0412',value:'412'},
    {code:'0414',value:'414'},
    {code:'0424',value:'424'}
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
  }

  private loadProfileData() {
    if (!this.userData) return;

    // Extraemos los datos del teléfono
    this.extractPhoneData();

    // Formateamos la fecha
    let formattedDate = '';
    if (this.userData.birthdate) {
      // Extraemos solo la parte de la fecha (YYYY-MM-DD)
      const dateOnly = this.userData.birthdate.split('T')[0];
      const parts = dateOnly.split('-');
      if (parts.length === 3) {
        formattedDate = `${parts[2]}/${parts[1]}/${parts[0]}`;
      }
    }

    // Actualizamos el formulario con todos los valores
    this.profileForm.patchValue({
      firstname: this.validateMaxLength(this.userData.firstname, 40) || '',
      lastname: this.validateMaxLength(this.userData.lastname, 40) || '',
      email: this.userData.email || '',
      phonePrefix: this.phonePrefix || '412',
      phone: this.phoneNumber || '',
      birthdate: formattedDate,
      gender: this.userData.gender || ''
    }, { emitEvent: false });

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
    this.isGuestEmail = email?.includes('@soyzenguest.com') || false;
    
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
  }

  allowOnlyLetters(event: KeyboardEvent, maxLength: number = 40) {
    const input = event.target as HTMLInputElement;
    const pattern = /[a-zA-Z\s]/;
    const inputChar = String.fromCharCode(event.charCode);

    if (!pattern.test(inputChar) || input.value.length >= maxLength) {
      event.preventDefault();
    }
  }

  formatDate(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value.replace(/\D/g, '');
    
    if (value.length > 0) {
      if (value.length >= 2) {
        const day = parseInt(value.substring(0, 2));
        if (day > 31) value = '31' + value.substring(2);
        value = value.substring(0, 2) + '/' + value.substring(2);
      }
      
      if (value.length >= 5) {
        const month = parseInt(value.substring(3, 5));
        if (month > 12) value = value.substring(0, 3) + '12' + value.substring(5);
        value = value.substring(0, 5) + '/' + value.substring(5);
      }
      
      if (value.length >= 8) {
        const year = parseInt(value.substring(6));
        const currentYear = new Date().getFullYear();
        if (year > currentYear) {
          value = value.substring(0, 6) + currentYear.toString();
        }
      }
    }

    this.profileForm.patchValue({
      birthdate: value
    }, { emitEvent: false });
  }

  async onSubmit() {
    if (this.profileForm.valid) {
      try {
        let birthdate = this.profileForm.value.birthdate ?? '';
        if (birthdate) {
          const [day, month, year] = birthdate.split('/');
          birthdate = `${year}-${month}-${day}`;
        }

        const updateData: Partial<UserAuth> = {
          ...this.userData,
          firstname: this.profileForm.value.firstname || '',
          lastname: this.profileForm.value.lastname || '',
          email: this.profileForm.value.email || this.userData.email,
          birthdate: birthdate,
          gender: this.profileForm.value.gender || '',
          phone: this.profileForm.value.phonePrefix && this.profileForm.value.phone ? 
            `58${this.profileForm.value.phonePrefix}${this.profileForm.value.phone}` : 
            this.userData.phone
        };

        const response = await this.userService.updateUser(this.userData.id, updateData).toPromise();
        
        if (response) {
          this.snackBar.open('Perfil actualizado exitosamente', 'Cerrar', {
            duration: 3000,
            horizontalPosition: 'center',
            verticalPosition: 'top',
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
          verticalPosition: 'top',
        });
      }
    }
  }

  private extractPhoneData() {
    if (this.userData?.phone) {
      const fullPhone = this.userData.phone;
      // Eliminamos el prefijo del país (58) si existe
      const phoneWithoutCountry = fullPhone.startsWith('58') ? fullPhone.substring(2) : fullPhone;
      
      if (phoneWithoutCountry.length >= 4) {
        // Extraemos los primeros 3 dígitos para el prefijo
        this.phonePrefix = phoneWithoutCountry.substring(0, 3);
        // El resto es el número de teléfono
        this.phoneNumber = phoneWithoutCountry.substring(3);
        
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
      birthdate: this.userData.birthdate ? this.formatDateToDisplay(this.userData.birthdate) : '',
      gender: this.userData.gender || ''
    };

    const hasChanges = Object.keys(currentValues).some(key => {
      return currentValues[key as keyof typeof currentValues] !== originalValues[key as keyof typeof originalValues];
    });

    this.hasFormChanges.set(hasChanges);
  }

  private formatDateToDisplay(date: string): string {
    if (!date) return '';
    // Extraemos solo la parte de la fecha (YYYY-MM-DD)
    const dateOnly = date.split('T')[0];
    const parts = dateOnly.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return date;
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
}
