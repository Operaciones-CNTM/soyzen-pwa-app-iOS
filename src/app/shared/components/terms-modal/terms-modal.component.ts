import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectionStrategy, Inject, signal } from '@angular/core';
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
  content = signal<string>('');
  loading = signal<boolean>(true);
  error = signal<boolean>(false);

  constructor(
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: TermsModalData,
    private _bottomSheet: MatBottomSheet,
    private configGlobalService: ConfigGlobalService,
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
    this.configGlobalService.getByType(this.type).subscribe({
      next: (config: ConfigGlobalDto) => {
        const content = config?.value;
        if (this.isValidContent(content)) {
          this.content.set(content);
          this.error.set(false);
        } else {
          this.content.set(this.getDefaultMessage());
          this.error.set(false);
        }
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error loading terms content:', error);
        this.content.set(this.getDefaultMessage());
        this.loading.set(false);
        this.error.set(true);
      }
    });
  }

  private isValidContent(content: string | null | undefined): boolean {
    return typeof content === 'string' && content.trim() !== '';
  }

  private getDefaultMessage(): string {
    return '<p>El contenido no está disponible en este momento.</p><p>Por favor, inténtelo de nuevo más tarde.</p>';
  }

  closeSheet(): void {
    this._bottomSheet.dismiss();
  }
}
