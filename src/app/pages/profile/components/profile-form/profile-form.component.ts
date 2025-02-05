import { Component, Input, OnChanges, OnInit, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { UserAuth } from '@shared/interfaces/user-request.interface';
import { OnlyNumberDirective } from '@shared/directives/only-number.directive';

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
  
  private formBuilder = inject(FormBuilder);
  private phonePrefix: string = '';
  private phoneNumber: string = '';

  profileForm = this.formBuilder.group({
    firstname: ['', [Validators.maxLength(40)]],
    lastname: ['', [Validators.maxLength(40)]],
    email: ['', [Validators.email]],
    phonePrefix: [''],
    phone: [''],
    birthdate: [''],
    gender: ['']
  });

  isGuestEmail = false;

  public codePhoneList = signal<any[]>([
    {code:'0412',value:'412'},
    {code:'0414',value:'414'},
    {code:'0424',value:'424'}
  ]);

  ngOnInit() {
    this.extractPhoneData();
    this.loadProfileData();
    this.checkEmailRestrictions();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['userData'] && this.userData) {
      this.loadProfileData();
      this.checkEmailRestrictions();
    }
  }

  private loadProfileData() {
    if (this.userData) {
      // Modificar el formato de la fecha si existe
      let formattedDate = this.userData.birthdate;
      if (formattedDate) {
        // Asumiendo que la fecha viene en formato YYYY-MM-DD
        const parts = formattedDate.split('-');
        if (parts.length === 3) {
          formattedDate = `${parts[2]}/${parts[1]}/${parts[0]}`;
        }
      }

      this.profileForm.patchValue({
        firstname: this.userData.firstname || '',
        lastname: this.userData.lastname || '',
        email: this.userData.email || '',
        phonePrefix: this.phonePrefix || '412',
        phone: this.phoneNumber || '',
        birthdate: formattedDate || '',
        gender: this.userData.gender || ''
      });
    }
  }

  private checkEmailRestrictions() {
    const email = this.profileForm.get('email')?.value;
    this.isGuestEmail = email?.includes('@soyzenguest.com') || false;
    
    if (email && !this.isGuestEmail) {
      this.profileForm.get('email')?.disable();
    }

    // Si hay teléfono registrado, deshabilitar los campos de teléfono
    if (this.userData.phone) {
      this.profileForm.get('phonePrefix')?.disable();
      this.profileForm.get('phone')?.disable();
    }
  }

  clearField(fieldName: string) {
    // No permitir limpiar campos bloqueados
    if ((fieldName === 'email' && !this.isGuestEmail) || 
        (fieldName.includes('phone') && this.userData.phone)) {
      return;
    }
    this.profileForm.get(fieldName)?.setValue('');
  }

  allowOnlyLetters(event: KeyboardEvent) {
    const pattern = /[a-zA-Z\s]/;
    const inputChar = String.fromCharCode(event.charCode);

    if (!pattern.test(inputChar)) {
      event.preventDefault();
    }
  }

  formatDate(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value.replace(/\D/g, ''); // Elimina todo excepto números
    
    if (value.length > 0) {
      // Formatea DD
      if (value.length >= 2) {
        const day = parseInt(value.substring(0, 2));
        if (day > 31) value = '31' + value.substring(2);
        value = value.substring(0, 2) + '/' + value.substring(2);
      }
      
      // Formatea MM
      if (value.length >= 5) {
        const month = parseInt(value.substring(3, 5));
        if (month > 12) value = value.substring(0, 3) + '12' + value.substring(5);
        value = value.substring(0, 5) + '/' + value.substring(5);
      }
      
      // Limita el año
      if (value.length >= 8) {
        const year = parseInt(value.substring(6));
        const currentYear = new Date().getFullYear();
        if (year > currentYear) {
          value = value.substring(0, 6) + currentYear.toString();
        }
      }
    }

    // Actualiza el valor en el formulario
    this.profileForm.patchValue({
      birthdate: value
    }, { emitEvent: false });
  }

  onSubmit() {
    if (this.profileForm.valid) {
      // Convertir la fecha al formato YYYY-MM-DD antes de enviar
      let birthdate = this.profileForm.value.birthdate;
      if (birthdate) {
        const [day, month, year] = birthdate.split('/');
        birthdate = `${year}-${month}-${day}`;
      }

      const updateData = {
        ...this.profileForm.value,
        birthdate,
        phone: this.profileForm.value.phonePrefix && this.profileForm.value.phone ? 
          `58${this.profileForm.value.phonePrefix}${this.profileForm.value.phone}` : 
          this.userData.phone
      };

      console.log('Datos a actualizar:', updateData);
      // TODO: Implementar llamada al servicio de actualización
    }
  }

  private extractPhoneData() {
    if (this.userData?.phone) {
      const fullPhone = this.userData.phone;
      if (fullPhone.length >= 4) {
        this.phonePrefix = fullPhone.substring(2, 6);
        this.phoneNumber = fullPhone.substring(6);
      }
    }
  }
}
