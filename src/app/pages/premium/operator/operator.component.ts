import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, TemplateRef, ViewChild, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { OperatorsComponent } from '@shared/components/operators/operators.component';
import { AuthService } from '@services/auth.service';
// Módulos de Angular Material
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { MatButtonModule } from '@angular/material/button';
import { TermCondictionsComponent } from '@shared/components/term-condictions/term-condictions.component';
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
    TermCondictionsComponent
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
  @ViewChild('modalTerm') modalInfo!: TemplateRef<any>;
  private  _bottomSheet = inject(MatBottomSheet);
  operador:any
  token:any
  constructor(private fb: FormBuilder,private route: ActivatedRoute) {
    this.token=localStorage.getItem('token');
    this.emailForm = this.fb.group({
      email: [null, [Validators.required, Validators.email]],
      password: [null, [Validators.required, Validators.minLength(6)]],
      name: [null,[Validators.required, Validators.maxLength(40)]],
      phone: [null,[Validators.required]],
      phoneCode: [[Validators.required]],
      lastname: ['',[Validators.required, Validators.maxLength(40)]],
    });
    this.route.paramMap.subscribe(params => {
      this.operador = params.get('operator');
    })

    // Si el token está presente, removemos las validaciones de 'email' y 'password'
    if (this.token) {
      this.emailForm.get('email')?.clearValidators();  // Quitamos todas las validaciones
      this.emailForm.get('password')?.clearValidators();

      // Debemos actualizar el estado del formulario después de remover validaciones
      this.emailForm.get('email')?.updateValueAndValidity();
      this.emailForm.get('password')?.updateValueAndValidity();
    }
  }
  togglePasswordVisibility() {
    this.passwordVisible = !this.passwordVisible;
  }
  openBottomSheet(): void {
    this._bottomSheet.open(this.modalInfo);
  }

  closeSheet(): void {
    this._bottomSheet.dismiss();
  }
  get mapData() {

    const formValue = { ...this.emailForm.value };
    //console.log(formValue);
    
    return {
      
      name: formValue.name +' '+formValue.lastname,
      lastname: formValue.lastname,
      password:formValue.password,
      email:formValue.email,
      phone:'58'+formValue.phoneCode+formValue.phone
   
    };
  }

  save() {

    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      
      return;
    }

    if (this.emailForm.valid) {

        if(this.token){
          const user=localStorage.getItem('userId')
          const formValues = {
            name: this.emailForm.get('name')?.value,
            lastname: this.emailForm.get('lastname')?.value,
            phone: '58'+this.emailForm.get('phoneCode')?.value +this.emailForm.get('phone')?.value,
          };

          this.authService.update(user,formValues).subscribe({
            next: (response) => {
              this._snackBar.open('Has sido registrado exitosamente.', '', {
                duration: 5000,
                horizontalPosition: 'left',
                verticalPosition: 'bottom',
              });
             
             
                this.router.navigate(['/home'])
              
    
            },
            error: (err) => {
              const errorMessage = err?.error?.message || 'Ha ocurrido un error';
              this.errMessage.set(errorMessage);
              this.authService.finalLoading();
            }
          });
        }else{

          this.authService.signup(this.mapData).subscribe({
            next: (response) => {
              this._snackBar.open('Has sido registrado exitosamente.', '', {
                duration: 5000,
                horizontalPosition: 'left',
                verticalPosition: 'bottom',
              });
              // //console.log('respuesta',response)
              localStorage.setItem('name', JSON.parse(JSON.stringify(response)).name);
              localStorage.setItem('token', JSON.parse(JSON.stringify(response)).token);
              localStorage.setItem('email', JSON.parse(JSON.stringify(response)).email);
              localStorage.setItem('role', JSON.parse(JSON.stringify(response))?.tier?.name)
              localStorage.setItem('userId', JSON.parse(JSON.stringify(response)).id.toString())
            
              if(this.operador==='movistar'){
                // window.location.href="https://wap.alamano.com/sbk/lwp.html?s=1166";
                window.open("https://wap.alamano.com/sbk/lwp.html?s=1166", "_blank");
                this.router.navigateByUrl('/home');
              }else{
                // window.location.href="https://gprs.digitel.com.ve/suscripcionesPreview.do?idSc=100390&ac=reg";
                window.open("https://gprs.digitel.com.ve/suscripcionesPreview.do?idSc=100390&ac=reg&s=null", "_blank");
                this.router.navigateByUrl('/home');
              }
                // this.router.navigate(['/home'])
           
    
            },
            error: (err) => {
              const errorMessage = err?.error?.message || 'Ha ocurrido un error';
              this.errMessage.set(errorMessage);
              this.authService.finalLoading();
            }
          });

        }
     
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

}
