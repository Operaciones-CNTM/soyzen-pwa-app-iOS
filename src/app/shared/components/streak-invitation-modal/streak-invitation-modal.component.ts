import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { GamificationService } from '@services/gamification.service';
import { LocationService } from '@services/location.service';

@Component({
  selector: 'app-streak-invitation-modal',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatIconModule],
  templateUrl: './streak-invitation-modal.component.html',
  styleUrls: ['./streak-invitation-modal.component.scss']
})
export class StreakInvitationModalComponent {
  private readonly dialogRef = inject(MatDialogRef<StreakInvitationModalComponent>);
  private readonly gamificationService = inject(GamificationService);
  private readonly locationService = inject(LocationService);

  onStartStreak(): void {
    // Logic to start streak could be navigating to profile or just closing
    // For now, let's assume it just closes as they "accepted" the challenge visually
    this.dialogRef.close('started');
  }

  onDismiss(): void {
    const countryCode = this.locationService.countryCodeValue || 'VE';
    this.gamificationService.dismissInvitation(countryCode);
    this.dialogRef.close('dismissed');
  }

  onClose(): void {
    this.onDismiss();
  }
}
