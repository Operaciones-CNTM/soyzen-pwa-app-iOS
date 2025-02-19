import { Component, Inject, EventEmitter, Output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { DailyMotivationService } from '@services/daily-motivation.service';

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
export class FullscreenDialogComponent implements OnInit {
  @Output() onShare = new EventEmitter<void>();
  quote: string = '';
  backgroundImage: string = '';

  constructor(
    public dialogRef: MatDialogRef<FullscreenDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { quote: string, backgroundImage: string },
    private router: Router,
    private dailyMotivationService: DailyMotivationService
  ) {
    // Prevenir scroll del body
    document.body.style.overflow = 'hidden';
    
    // Restaurar scroll cuando se cierre el diálogo
    this.dialogRef.afterClosed().subscribe(() => {
      document.body.style.overflow = 'auto';
    });
  }

  ngOnInit() {
    this.quote = this.data.quote;
    this.backgroundImage = this.data.backgroundImage;
    this.loadDailyMotivation();
  }

  loadDailyMotivation() {
    this.dailyMotivationService.getDailyMotivation().subscribe({
      next: (response) => {
        this.quote = response.phrase.content;
        this.backgroundImage = response.image.imageUrl;
      },
      error: (error) => {
        console.error('Error loading daily motivation:', error);
      }
    });
  }

  closeAndNavigate() {
    this.dialogRef.close();
    this.router.navigate(['/home']);
  }
} 