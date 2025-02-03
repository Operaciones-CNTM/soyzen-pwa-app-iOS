import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal, computed } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '@services/auth.service';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { tap } from 'rxjs';
import { ClevertapService } from '@shared/services/clevertap.service';

@Component({
  selector: 'app-sent-test-email',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    RouterModule,
    ReactiveFormsModule,
    MatSnackBarModule
  ],
  templateUrl: './sent_test_email.component.html',
  styleUrls: ['./sent_test_email.component.scss', './send_test_email-mobile.component.scss'],
  // changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class SentTestEmailComponent {

  passwordVisible = false;
  emailForm: FormGroup;
  private router = inject(Router);
  private authService = inject(AuthService);
  private _snackBar = inject(MatSnackBar);
  public errMessage = signal<string | null>(null);
  public resumenData = signal<any>(null);
  errorEmail:any
  userAct:any
  tokenUser:any
  public resumenData2 = signal<any>(null);  // Usamos una señal para almacenar el resumen
  public computedResumen = computed(() => this.resumenData());
public computedResumentitle = computed(() => this.resumenData2());
interest:string[] = []
clevertapService = inject(ClevertapService);
  constructor(private fb: FormBuilder) {
    this.emailForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: [null, [Validators.required, Validators.minLength(6)]],
      name: [localStorage.getItem('name'),[Validators.required, Validators.maxLength(40)]],
      lastname: ['',[Validators.required, Validators.maxLength(40)]],
      firstname: [localStorage.getItem('name'),[Validators.required, Validators.maxLength(40)]],
      uuidtoken: [localStorage.getItem('uuidToken'),Validators.required],
    });

    this.tokenUser=localStorage.getItem('token')
  }

  ngOnInit(){
    this.getuser()
    this.emailForm.valueChanges.pipe(
      tap(() => {
        if (this.errMessage()) {
          this.errMessage.set(null);
        }
      })
    ).subscribe();
    this.loadResume();  // Cargamos el resumen al inicializar
  }

  togglePasswordVisibility() {
    this.passwordVisible = !this.passwordVisible;
  }

  getuser(){
  
    this.authService.getUser()?.subscribe((response:any)=>{
     
      this.userAct=response
      this.updateFormValidators()
    })
  }

  updateFormValidators() {
    // Si hay token en el localStorage, quita la validación de email y contraseña
    if (this.tokenUser) {
      this.emailForm.get('email')?.clearValidators();
      this.emailForm.get('password')?.clearValidators();

      // Si además `userAct.name` no está vacío, quita el requerido de todos los campos
      if (this.userAct.name) {
        this.emailForm.get('name')?.clearValidators();
        this.emailForm.get('lastname')?.clearValidators();
        this.emailForm.get('firstname')?.clearValidators();
      } else {
        // Si `userAct.name` está vacío, habilita la validación para nombre y apellido
        this.emailForm.get('name')?.setValidators([Validators.required, Validators.maxLength(40)]);
        this.emailForm.get('lastname')?.setValidators([Validators.required, Validators.maxLength(40)]);
        this.emailForm.get('firstname')?.setValidators([Validators.required, Validators.maxLength(40)]);
      }
    } else {
      // Si no hay token, asegura las validaciones iniciales para todos los campos
      this.emailForm.get('email')?.setValidators([Validators.required, Validators.email]);
      this.emailForm.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
      this.emailForm.get('name')?.setValidators([Validators.required, Validators.maxLength(40)]);
      this.emailForm.get('lastname')?.setValidators([Validators.required, Validators.maxLength(40)]);
      this.emailForm.get('firstname')?.setValidators([Validators.required, Validators.maxLength(40)]);
    }

    // Actualiza el estado de validación de los controles
    this.emailForm.get('email')?.updateValueAndValidity();
    this.emailForm.get('password')?.updateValueAndValidity();
    this.emailForm.get('name')?.updateValueAndValidity();
    this.emailForm.get('lastname')?.updateValueAndValidity();
    this.emailForm.get('firstname')?.updateValueAndValidity();
  }

  loadResume() {
    const uuidToken = localStorage.getItem('uuidToken');
    if (uuidToken) {
      this.authService.getResumen(uuidToken).subscribe({
        next: (value) => {
          this.resumenData.set(value.content); 
          this.resumenData2.set(value.title);  // Actualizamos la señal con el resumen
          this.interest = value.interest;
        },
        error: (err) => {
          const errorMessage = err?.error?.message || 'Ha ocurrido un error';
          this.errMessage.set(errorMessage);
          this.authService.finalLoading();
        }
      });
    }
  }
  
  // get mapData() {

  //   const formValue = { ...this.emailForm.value };
  //   //console.log(formValue);
    
  //   return {
      
  //     name: formValue.name +' '+formValue.lastname,
  //     firstname: formValue.name,
  //     lastname: formValue.lastname,
  //     uuidtoken:formValue.uuidtoken,
  //     password:formValue.password,
  //     email:formValue.email
   
  //   };
  // }

  get mapData() {
    const formValue = this.emailForm.getRawValue(); 
    if(this.userAct?.email){
      formValue.email=this.userAct?.email
    }
     // Obtiene los valores actuales del formulario sin afectar los no requeridos
    const requiredData: any = {};
  
    // Agregar campos requeridos manualmente
    if (this.emailForm.get('name')?.hasValidator(Validators.required) && formValue.name) {
      requiredData.name = formValue.name;
    }
    if (this.emailForm.get('firstname')?.hasValidator(Validators.required) && formValue.name) {
      requiredData.firstname = formValue.name;
    }
    if (this.emailForm.get('lastname')?.hasValidator(Validators.required) && formValue.lastname) {
      requiredData.lastname = formValue.lastname;
    }
    if (formValue.email) {
      requiredData.email = formValue.email;
    }
    if (this.emailForm.get('password')?.hasValidator(Validators.required) && formValue.password) {
      requiredData.password = formValue.password;
    }
    if (formValue.uuidtoken) {
      requiredData.uuidtoken = formValue.uuidtoken;
    }
  
    return requiredData;
  }
  save() {

    // if (this.emailForm.invalid) {
    //   this.emailForm.markAllAsTouched();
      
    //   return;
    // }

    if (this.emailForm.valid) {

      const dataToSend = this.mapData;
      this.authService.signupOnboarding(dataToSend).subscribe({
        next: (response) => {
          this._snackBar.open('Has sido registrado exitosamente.', '', {
            duration: 5000,
            horizontalPosition: 'left',
            verticalPosition: 'bottom',
          });
     
          localStorage.setItem('name', JSON.parse(JSON.stringify(response)).name);
          localStorage.setItem('token', JSON.parse(JSON.stringify(response)).token);
          localStorage.setItem('email', JSON.parse(JSON.stringify(response)).email);
          localStorage.setItem('role', JSON.parse(JSON.stringify(response))?.tier?.name)
          localStorage.setItem('userId', JSON.parse(JSON.stringify(response)).id.toString())
          const objeto = this.interest.reduce<Record<string, string>>((acc, valor) => {
            acc[valor] = valor;
            return acc;
        }, {});
          const dataLogin: any = {
            "Name": response.name ?? `${response.firstname} ${response.lastname}`,
            "Identity": response.id,
            "Email": response.email,
          }
          
          if (response.phone) {
            dataLogin.Phone = `+${response.phone}`;
          }
          
          const dataClevertap = {
            signup_date: new Date(),
            id_name: response.firstname ?? '',
            id_lastname: response.lastname ?? '',
            email: response.email,
            interest:this.interest.join(", "),
            user_subscription: response.tier.name,
          }
          this.sendEventClevertap(dataLogin,dataClevertap);
          if(JSON.parse(JSON.stringify(response)).programId>0){
            localStorage.setItem('programSlug', JSON.parse(JSON.stringify(response)).programSlug);
            this.router.navigate(['/programa',JSON.parse(JSON.stringify(response)).programSlug]);
          }else{
            this.router.navigate(['/home'])
          }

        },
        error: (err) => {
          
          if(err?.error?.statusCode==406){
          
            this.errorEmail=err?.error?.message
          }
          const errorMessage = err?.error?.message || 'Ha ocurrido un error';
       
          this.errMessage.set(errorMessage);
          this.authService.finalLoading();
        }
      });
    } else {
      //console.log('Formulario no válido');
    }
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
  limitInputLength(event: any) {
    const maxLength = 40;
    const inputField = event.target;
    
    if (inputField.value.length > maxLength) {
      inputField.value = inputField.value.slice(0, maxLength);
    }
  }

  sendEventClevertap(dataLogin:any,dataClevertap:any){
    
    console.log("Post clevertap",dataClevertap, dataLogin);
    this.clevertapService.sendEventLogin(dataLogin);
    this.clevertapService.sendEvent(`Registro de usuario Onboarding`, dataClevertap);
  }
}
