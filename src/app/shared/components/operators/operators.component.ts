import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, Input, TemplateRef, ViewChild, booleanAttribute, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {MatDialog, MatDialogModule} from '@angular/material/dialog';
import { Router, RouterModule } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { TermCondictionsComponent } from '../term-condictions/term-condictions.component';

@Component({
  selector: 'app-operators',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule,
    RouterModule,
    TermCondictionsComponent
  
  ],
  templateUrl: './operators.component.html',
  styleUrl: './operators.component.scss'
})
export class OperatorsComponent {
  private dialog = inject(MatDialog);
  private router = inject(Router);
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
constructor(){
this.detectDevice()
}
detectDevice() {
  const userAgent = navigator.userAgent;

  this.isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
  this.isTablet = /iPad|Tablet/i.test(userAgent);
  this.isDesktop = !this.isMobile && !this.isTablet;
}
  close(){
    this.dialog.closeAll()
  }
  redirect(operador:any){
    if(this.isMobile){
      this.router.navigate(['/premium/operator',operador]);
    }else{
      if(operador=='digitel'){
        window.open("https://gprs.digitel.com.ve/suscripcionesPreview.do?idSc=100390&ac=reg&s=null", "_blank");
        this.router.navigateByUrl('auth/login');

      }else{
        window.open("https://wap.alamano.com/sbk/lwp.html?s=1166", "_blank");
        this.router.navigateByUrl('auth/login');
      }
    }
  }
}
