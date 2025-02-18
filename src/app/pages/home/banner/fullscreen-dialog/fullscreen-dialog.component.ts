import { Component, Inject, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { ShareMobileSheetComponent } from '../share-mobile-sheet/share-mobile-sheet.component';

@Component({
  selector: 'app-fullscreen-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatButtonModule
  ],
  templateUrl: './fullscreen-dialog.component.html',
  styleUrls: ['./fullscreen-dialog.component.scss']
})
export class FullscreenDialogComponent {
  @Output() onShare = new EventEmitter<void>();

  constructor(
    public dialogRef: MatDialogRef<FullscreenDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { quote: string },
    private router: Router
  ) {
    // Prevenir scroll del body
    document.body.style.overflow = 'hidden';
    
    // Restaurar scroll cuando se cierre el diálogo
    this.dialogRef.afterClosed().subscribe(() => {
      document.body.style.overflow = 'auto';
    });
  }

  closeAndNavigate() {
    this.dialogRef.close();
    this.router.navigate(['/home']);
  }
} 