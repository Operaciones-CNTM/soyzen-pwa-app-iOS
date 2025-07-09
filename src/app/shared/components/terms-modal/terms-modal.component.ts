import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectorRef, ChangeDetectionStrategy, Inject } from '@angular/core';
import { MatBottomSheet, MatBottomSheetModule, MAT_BOTTOM_SHEET_DATA } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';
import { ConfigGlobalService } from '../../services/config-global.service';
import { TypeConfigGlobal, ConfigGlobalDto } from '../../interfaces/config-global.interface';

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
  content: string = '';
  loading: boolean = true;
  error: boolean = false;

  constructor(
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: TermsModalData,
    private _bottomSheet: MatBottomSheet,
    private cdr: ChangeDetectorRef,
    private configGlobalService: ConfigGlobalService,
  ) {}

  // Getters para acceder a los datos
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
    this.loading = true;
    this.configGlobalService.getByType(this.type).subscribe({
      next: (config: ConfigGlobalDto) => {
        this.content = config.value;
        this.loading = false;
        this.error = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error loading terms content:', error);
        this.content = '';
        this.loading = false;
        this.error = true;
        this.cdr.markForCheck();
      }
    });
  }

  closeSheet(): void {
    this._bottomSheet.dismiss();
  }
}
