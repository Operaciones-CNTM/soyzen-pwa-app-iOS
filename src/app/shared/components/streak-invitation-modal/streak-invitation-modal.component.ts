import { Component, OnDestroy, OnInit, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { MatDialogModule, MatDialogRef } from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { GamificationService } from "@services/gamification.service";
import { LocationService } from "@services/location.service";
import { Router } from "@angular/router";

@Component({
  selector: "app-streak-invitation-modal",
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatIconModule],
  templateUrl: "./streak-invitation-modal.component.html",
  styleUrls: ["./streak-invitation-modal.component.scss"],
})
export class StreakInvitationModalComponent implements OnInit, OnDestroy {
  private readonly dialogRef = inject(
    MatDialogRef<StreakInvitationModalComponent>,
  );
  private readonly gamificationService = inject(GamificationService);
  private readonly locationService = inject(LocationService);
  private readonly router = inject(Router);
  private readonly mascotFrames = [
    "assets/images/gamification/sereno-modal-1.svg",
    "assets/images/gamification/sereno-modal-2.svg",
    "assets/images/gamification/sereno-modal-3.svg",
  ];
  private readonly frameDurations = [600, 300, 300];
  private mascotFrameIndex = 0;
  private animationTimeoutId: number | null = null;
  currentMascotFrame = this.mascotFrames[0];

  ngOnInit(): void {
    this.scheduleNextFrame();
  }

  ngOnDestroy(): void {
    if (this.animationTimeoutId !== null) {
      clearTimeout(this.animationTimeoutId);
    }
  }

  private scheduleNextFrame(): void {
    const nextFrameIndex = (this.mascotFrameIndex + 1) % this.mascotFrames.length;
    const frameDuration = this.frameDurations[this.mascotFrameIndex];

    this.animationTimeoutId = window.setTimeout(() => {
      this.mascotFrameIndex = nextFrameIndex;
      this.currentMascotFrame = this.mascotFrames[this.mascotFrameIndex];
      this.scheduleNextFrame();
    }, frameDuration);
  }

  onStartStreak(): void {
    this.router.navigate(["/profile"], { queryParams: { tab: "progreso" } });
    this.dialogRef.close("started");
  }

  onDismiss(): void {
    const countryCode = this.locationService.countryCodeValue || "VE";
    this.gamificationService.dismissInvitation(countryCode);
    this.dialogRef.close("dismissed");
  }

  onClose(): void {
    this.onDismiss();
  }
}
