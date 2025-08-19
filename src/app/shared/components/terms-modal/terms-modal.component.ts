import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectionStrategy, Inject, signal } from '@angular/core';
import { MatBottomSheet, MatBottomSheetModule, MAT_BOTTOM_SHEET_DATA } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';
import { TypeConfigGlobal } from '../../interfaces/config-global.interface';
import { TermConditionsService } from '@shared/services/terms-conditions.service';

export interface TermsModalData {
  type: TypeConfigGlobal;
  title: string;
  showCloseButton: boolean;
  customClass: string;
}

@Component({
  selector: 'app-terms-modal',
  standalone: true,
  imports: [
    CommonModule,
    MatBottomSheetModule,
    MatIconModule
  ],
  templateUrl: './terms-modal.component.html',
  styleUrls: ['./terms-modal.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})

export class TermsModalComponent implements OnInit {
  content = signal<string>('');
  loading = signal<boolean>(true);
  error = signal<boolean>(false);

  constructor(
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: TermsModalData,
    private _bottomSheet: MatBottomSheet,
    private termConditionsService: TermConditionsService,
  ) {}

  get type(): TypeConfigGlobal {
    return this.data.type;
  }

  get title(): string {
    return this.data.title;
  }

  get showCloseButton(): boolean {
    return this.data.showCloseButton;
  }

  get customClass(): string {
    return this.data.customClass;
  }

  ngOnInit() {
    this.loadContent();
  }

  private loadContent() {
    this.loading.set(true);

    this.termConditionsService.getContent(this.type).then((content: string) => {
      this.loading.set(false);
      this.error.set(false);
      this.content.set(content);
    }).catch(() => {
      this.loading.set(false);
      this.error.set(true);
      this.content.set('');
    });
  }

  closeSheet(): void {
    this._bottomSheet.dismiss();
  }
}
