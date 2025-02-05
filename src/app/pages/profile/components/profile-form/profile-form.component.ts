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
      // Extraer el prefijo y número del teléfono
      let phonePrefix = '';
      let phoneNumber = '';
      
      if (this.userData.phone) {
        // Asumiendo que el teléfono viene en formato: 58XXXXXXXXXX
        const fullPhone = this.userData.phone;
        if (fullPhone.length >= 4) {
          phonePrefix = fullPhone.substring(2, 6); // Obtener 0412, 0414, etc
          phoneNumber = fullPhone.substring(6); // Obtener el resto del número
        }
      }

      this.profileForm.patchValue({
        firstname: this.userData.firstname || '',
        lastname: this.userData.lastname || '',
        email: this.userData.email || '',
        phonePrefix: phonePrefix || '0412',
        phone: phoneNumber || '',
        birthdate: this.userData.birthdate || '',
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

  onSubmit() {
    if (this.profileForm.valid) {
      // Construir el objeto de actualización
      const updateData = {
        ...this.profileForm.value,
        // Combinar prefijo y número de teléfono si ambos existen
        phone: this.profileForm.value.phonePrefix && this.profileForm.value.phone ? 
          `58${this.profileForm.value.phonePrefix}${this.profileForm.value.phone}` : 
          this.userData.phone
      };

      console.log('Datos a actualizar:', updateData);
      // TODO: Implementar llamada al servicio de actualización
    }
  }
}
