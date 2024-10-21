import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, TemplateRef, ViewChild, inject } from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { OperatorsComponent } from '@shared/components/operators/operators.component';

@Component({
  selector: 'app-free-trial',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    RouterModule,
    OperatorsComponent
  ],
  templateUrl: './free-trial.component.html',
  styleUrls: ['./free-trial.component.scss', 'free-trial-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class FreeTrialComponent {
  @ViewChild('modalOperator') modalInfo!: TemplateRef<any>;
  private  _bottomSheet = inject(MatBottomSheet);
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
  private dialog = inject(MatDialog);
  constructor(){
    this.detectDevice()
    }
  openBottomSheet(): void {
    if(this.isMobile){

      this._bottomSheet.open(this.modalInfo);
    }else{
      this.dialog.open(this.modalInfo, {
        width: '606px',
        panelClass: 'full-screen-modal'
      });
    }


  }

  closeSheet(): void {
    this._bottomSheet.dismiss();
  }

  detectDevice() {
    const userAgent = navigator.userAgent;
  
    this.isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
    this.isTablet = /iPad|Tablet/i.test(userAgent);
    this.isDesktop = !this.isMobile && !this.isTablet;
  }
}
