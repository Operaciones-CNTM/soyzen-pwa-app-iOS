import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, Input, TemplateRef, ViewChild, booleanAttribute, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {MatDialog, MatDialogModule} from '@angular/material/dialog';
import { Router, RouterModule } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { AppComponent } from '../../../app.component';
@Component({
  selector: 'app-modal-subscription',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule,
    RouterModule,
  
  ],
  templateUrl: './modal-subscription.component.html',
  styleUrl: './modal-subscription.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})

export class ModalSubscriptionComponent {
  tryandbuy:any
  responseTry:any
  private dialog = inject(MatDialog);
  private router = inject(Router);
  constructor(private appComponent: AppComponent){
    this.appComponent.tryAndBuy$.subscribe((tryAndBuy) => {
     
      this.responseTry=tryAndBuy
      this.tryandbuy = tryAndBuy ? tryAndBuy.active : localStorage.getItem('tryandbuy');
    });
  }

  close(){
    this.dialog.closeAll()
  }

}
