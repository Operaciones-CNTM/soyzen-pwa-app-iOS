import { CommonModule } from '@angular/common';
import { AfterViewInit, ChangeDetectionStrategy, Component, inject, signal, TemplateRef, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import {MatDividerModule} from '@angular/material/divider';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '@services/auth.service';
import { tap } from 'rxjs';
import {MatSnackBar, MatSnackBarModule} from '@angular/material/snack-bar';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { ClevertapService } from '@shared/services/clevertap.service';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    ReactiveFormsModule,
    MatDividerModule,
    RouterModule,
    MatSnackBarModule,
    MatBottomSheetModule
  ],
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.scss', './signup-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class SignupComponent implements AfterViewInit{
  @ViewChild('modalInfo') modalInfo!: TemplateRef<any>;
  private clevertapService = inject(ClevertapService);
  private formBuilder = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  public errMessage = signal<string | null>(null);
  private _snackBar = inject(MatSnackBar);
  errorEmail:any
  public authData = this.authService.authData;
  passwordVisible = false;
  public form = this.formBuilder.group({
    email: [null, [Validators.required, Validators.email]],
    firstname: [null,Validators.required],
    lastname: [null,Validators.required],
    password: [null, [Validators.required,  Validators.minLength(6)]],
    name: [''],
    // Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).+$'),
  });
  private  _bottomSheet = inject(MatBottomSheet);


  ngAfterViewInit(){
    this.form.valueChanges.pipe(
      tap(()=>{
        this.errMessage() && this.errMessage.set(null)
      })
    ).subscribe()
  }

  
  openBottomSheet(): void {
    this._bottomSheet.open(this.modalInfo, {
      panelClass: 'custom-terms-modal',
      hasBackdrop: true,
      disableClose: false,
      viewContainerRef: undefined
    });
  }

  closeSheet(): void {
    this._bottomSheet.dismiss();
  }

  signup(){
    if (
      this.form.invalid
    ) {
      this.form.markAllAsTouched();
      return;
    }
    this.form.controls['name'].setValue(this.form.controls['firstname'].value + ' ' + this.form.controls['lastname'].value)
    this.authService.signup(this.form.value).subscribe(
      {
        next:(value) => {
          // this._snackBar.open('Has sido registrado exitosamente.', '', {
          //   duration:5000,
          //   horizontalPosition: 'left',
          //   verticalPosition: 'bottom',
          // });

          localStorage.setItem('name', JSON.parse(JSON.stringify(value)).firstname);
          localStorage.setItem('token', JSON.parse(JSON.stringify(value)).token);
          localStorage.setItem('email', JSON.parse(JSON.stringify(value)).email);
          localStorage.setItem('role', JSON.parse(JSON.stringify(value))?.tier?.name);
          localStorage.setItem('userId', JSON.parse(JSON.stringify(value)).id.toString());
          const dataLogin: any = {
            "Name": value.name ?? `${value.firstname} ${value.lastname}`,
            "Identity": value.id,
            "Email": value.email,
          }
          
          if (value.phone) {
            dataLogin.Phone = `+${value.phone}`;
          }
          
          const dataClevertap = {
            signup_date: new Date(),
            id_name: value.firstname ?? '',
            id_lastname: value.lastname ?? '',
            email: value.email,
            user_subscription: value.tier.name,
          }
          this.sendEventClevertap(dataLogin,dataClevertap);
          this.router.navigate(['/auth/account-success']);
        },
        error:(err) => {
          //console.log('variable',err?.error)
          if(err?.error?.statusCode==406){
            this.errorEmail=err?.error?.message
          }
         
          err?.error?.message ? this.errMessage.set(err?.error?.message) : this.errMessage.set('ha ocurrido un error');
          this.authService.finalLoading()
        },
      }
    )

  }

  limitPasswordInput(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.value.length > 10) {
      input.value = input.value.substring(0, 10);
    }
  }
  togglePasswordVisibility() {
    this.passwordVisible = !this.passwordVisible;
  }

  getTypeError(field: any, type: any) {
    return this.form.get(field)?.invalid && this.form.get(field)?.touched && this.form.get(field)?.hasError(type)
  }
  getInputError(field: any){
    return this.form.get(field)?.invalid && this.form.get(field)?.touched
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
    
    console.log("Register clevertap",dataClevertap, dataLogin);
    this.clevertapService.sendEventLogin(dataLogin);
    this.clevertapService.sendEvent("Login", dataClevertap);
  }
}
