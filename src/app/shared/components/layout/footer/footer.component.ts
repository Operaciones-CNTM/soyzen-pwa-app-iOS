import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, TemplateRef, ViewChild } from '@angular/core';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';
import { AppComponent } from '../../../../app.component';
@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatBottomSheetModule
  ],
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss', 'footer-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {
  @ViewChild('modalInfo') modalInfo!: TemplateRef<any>;
  @ViewChild('modalInfoTerm') modalInfoTerm!: TemplateRef<any>;
  private  _bottomSheet = inject(MatBottomSheet);
  tryandbuy:any
 constructor(private appComponent: AppComponent){
  this.appComponent.tryAndBuy$.subscribe((tryAndBuy) => {
    this.tryandbuy = tryAndBuy ? tryAndBuy.active : localStorage.getItem('tryandbuy');
  });
 }
  openBottomSheet(): void {
    this._bottomSheet.open(this.modalInfo);
  }

  openBottomSheet2(): void {
    this._bottomSheet.open(this.modalInfoTerm);
  }

  closeSheet(): void {
    this._bottomSheet.dismiss();
  }

  irweb(link:any){
    if(link=='facebook'){
      window.open("https://m.facebook.com/100092244648405/", "_blank");
    }else if(link=='instagram'){
      window.open("https://www.instagram.com/_soyzen?igsh=aTFjbmQ0OWM0MXZu", "_blank");
    }else{
      window.open("https://www.tiktok.com/@_soyzen?_t=8esHCIZpyDO&_r=1", "_blank");
    }
  }
 }

