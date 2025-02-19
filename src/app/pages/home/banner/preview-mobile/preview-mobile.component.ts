import { Component, EventEmitter, Output, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-preview-mobile',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './preview-mobile.component.html',
  styleUrls: ['./preview-mobile.component.scss']
})
export class PreviewMobileComponent {
  @Input() quote: string = '';
  @Input() backgroundImage: string = '';
  @Output() close = new EventEmitter<void>();
  @Output() share = new EventEmitter<void>();

  onClose() {
    this.close.emit();
  }

  onShare() {
    this.share.emit();
  }
} 