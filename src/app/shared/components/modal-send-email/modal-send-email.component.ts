import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-modal-send-email',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule,
    RouterModule
  ],
  templateUrl: './modal-send-email.component.html',
  styleUrl: './modal-send-email.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModalSendEmailComponent {
  private dialog = inject(MatDialog);
  private router = inject(Router);
  
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
  
  constructor() {
    this.detectDevice();
  }

  detectDevice() {
    const userAgent = navigator.userAgent;
    this.isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
    this.isTablet = /iPad|Tablet/i.test(userAgent);
    this.isDesktop = !this.isMobile && !this.isTablet;
  }
  
  ngOnInit() {
    this.detectDevice();
  }
  
  close() {
    if (this.dialog.openDialogs.length > 0) {
      this.dialog.closeAll();
    }
    this.router.navigate(['/recursos']);
  }
} 