import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, Input, TemplateRef, ViewChild, booleanAttribute, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {MatDialog, MatDialogModule} from '@angular/material/dialog';
import { Router, RouterModule } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { CUSTOM_ELEMENTS_SCHEMA ,NO_ERRORS_SCHEMA} from '@angular/core';
@Component({
  selector: 'app-term-condictions',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule,
    RouterModule,
  
  ],
  templateUrl: './term-condictions.component.html',
  styleUrl: './term-condictions.component.scss',
  schemas: [NO_ERRORS_SCHEMA]
})
export class TermCondictionsComponent {
  @Input() operador:string = '';
  @Input() operadorData: any = {};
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
}
