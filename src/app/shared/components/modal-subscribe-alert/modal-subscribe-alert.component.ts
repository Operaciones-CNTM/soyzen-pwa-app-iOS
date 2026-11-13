import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Injectable, computed, inject } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterModule } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { SectionService, SectionServiceData } from '@services/section.service';
import { AuthService, AuthServiceData, LinkServiceData, Roles } from '@services/auth.service';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RoleService } from '../../../services/role.service';
import { clearLocalStorageKeepingLanguage } from '@shared/utils/clear-storage-keeping-language';
@Injectable({
  providedIn: 'root'
})
@Component({
  selector: 'app-modal-subscribe-alert',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule,
    RouterModule
  ],
  templateUrl: './modal-subscribe-alert.component.html',
  styleUrl: './modal-subscribe-alert.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModalSubscribeAlertComponent {
  deviceInfo:any = null;
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
  loading: boolean = false

  private router = inject(Router);
  private authService = inject(AuthService);
  private _snackBar = inject(MatSnackBar);
  private readonly roleService = inject(RoleService);
  public linkData = computed<LinkServiceData>(()=> this.authService.linkData());
  constructor(private http: HttpClient){}

  detectDevice() {
    const userAgent = navigator.userAgent;

    this.isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
    this.isTablet = /iPad|Tablet/i.test(userAgent);
    this.isDesktop = !this.isMobile && !this.isTablet;
  }
  ngOnInit(): void {
    this.detectDevice()
  }

  // linkData().link?.link 
  exitSubscribe(){
    const phone = localStorage.getItem('phone');
    const role = localStorage.getItem('role');
    
    // Verificar si es un número peruano (empieza con 519)
    const isPeruvianNumber = phone && phone.startsWith('519');
    
    // Verificar si está suscrito (no es guest)
    const isSubscribed = role && role !== 'guest';
    
    // Si es Perú y está suscrito por operador, ir a /baja
    if (isPeruvianNumber && isSubscribed) {
      this.router.navigate(['/baja']);
    } else {
      // Para Venezuela o suscripciones directas, ir a /baja-suscripcion
      this.router.navigate(['/baja-suscripcion']);
    }
  }
  exitSubscribe2(link:any){
    
    this.http.get<any>(`${link}`)
    .subscribe((data)=>{
      if(data.respenvio==='ok'){

        this._snackBar.open(data.msj, '', {
          duration:5000,
          horizontalPosition: 'left',
          verticalPosition: 'bottom',
        });
        clearLocalStorageKeepingLanguage();
        // window.open(`${link}`, "_blank");
        this.router.navigate(['/'])
        this.roleService.role = Roles.GUEST;
      }else{
        this._snackBar.open(data.msj, '', {
          duration:5000,
          horizontalPosition: 'left',
          verticalPosition: 'bottom',
        });
      }
  

    },(error)=>{
      console.error('error',error);
      
    })
  }

  openOperator(){
    let phone:string = localStorage.getItem('phone')!;

    if(phone.includes('58412')){
      window.open(`https://gprs.digitel.com.ve/suscripcionesPreview.do?idSc=100390&ac=eli&s=${phone}`, "_blank");
    }else{
      window.open(`https://wap.alamano.com/sbk/servicios/cancelarSuscripcionwpecpt.jsp?s=1166&o=27&tlf=${phone}`, "_blank");
    }
  }
 }
