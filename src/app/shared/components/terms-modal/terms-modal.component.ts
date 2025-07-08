import { CommonModule } from '@angular/common';
import { Component, Input, inject, OnInit, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';
import { ConfigGlobalService } from '../../services/config-global.service';
import { TypeConfigGlobal, ConfigGlobalDto } from '../../interfaces/config-global.interface';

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
  @Input() type: TypeConfigGlobal = TypeConfigGlobal.TermsAndConditions;
  @Input() title: string = 'Términos y Condiciones';
  @Input() showCloseButton: boolean = false;
  @Input() customClass: string = '';

  private configGlobalService = inject(ConfigGlobalService);
  private cdr = inject(ChangeDetectorRef);
  private _bottomSheet = inject(MatBottomSheet);

  content: string = '';
  loading: boolean = true;
  error: boolean = false;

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
