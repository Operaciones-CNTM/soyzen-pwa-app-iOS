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
  private readonly overlapDurations = [220, 190, 240];
  private mascotFrameIndex = 0;
  private holdTimeoutId: number | null = null;
  private commitTimeoutId: number | null = null;
  currentMascotFrame = this.mascotFrames[0];
  nextMascotFrame = this.mascotFrames[0];
  baseOpacity = 1;
  overlayOpacity = 0;
  baseScale = 1;
  overlayScale = 1;
  private rafId: number | null = null;
  private transitionStartTime = 0;
  private transitionFromScale = 1;
  private transitionToScale = 1;
  private transitionTargetFrameIndex = 0;
  private currentOverlapDuration = this.overlapDurations[0];

  ngOnInit(): void {
    this.baseScale = this.getFrameScale(this.mascotFrameIndex);
    this.scheduleNextFrame();
  }
  private getFrameScale(frameIndex: number): number {
    if (frameIndex === 0) return 1;
    if (frameIndex === 1) return 0.97;
    return 0.94;
  }

  ngOnDestroy(): void {
    const countryCode = this.locationService.countryCodeValue || "VE";
    this.gamificationService.dismissInvitation(countryCode);

    if (this.holdTimeoutId !== null) {
      clearTimeout(this.holdTimeoutId);
    }

    if (this.commitTimeoutId !== null) {
      clearTimeout(this.commitTimeoutId);
    }

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
  }

  private scheduleNextFrame(): void {
    const nextFrameIndex = (this.mascotFrameIndex + 1) % this.mascotFrames.length;
    const frameDuration = this.frameDurations[this.mascotFrameIndex];
    this.currentOverlapDuration = this.overlapDurations[this.mascotFrameIndex];
    const holdDuration = Math.max(0, frameDuration - this.currentOverlapDuration);

    this.holdTimeoutId = window.setTimeout(() => {
      this.startTransition(nextFrameIndex);
    }, holdDuration);
  }

  private startTransition(nextFrameIndex: number): void {
    this.nextMascotFrame = this.mascotFrames[nextFrameIndex];
    this.transitionTargetFrameIndex = nextFrameIndex;
    this.transitionStartTime = performance.now();
    this.transitionFromScale = this.getFrameScale(this.mascotFrameIndex);
    this.transitionToScale = this.getFrameScale(nextFrameIndex);

    this.baseOpacity = 0.98;
    this.overlayOpacity = 0.02;
    this.baseScale = this.transitionFromScale;
    this.overlayScale = this.transitionToScale + 0.015;

    this.animateTransitionFrame();

    this.commitTimeoutId = window.setTimeout(() => {
      this.finishTransition();
    }, this.currentOverlapDuration);
  }

  private animateTransitionFrame(): void {
    const now = performance.now();
    const elapsed = now - this.transitionStartTime;
    const rawProgress = Math.min(1, elapsed / this.currentOverlapDuration);
    const progress = this.easeOutCubic(rawProgress);

    this.baseOpacity = 0.98 - (0.98 * progress);
    this.overlayOpacity = 0.02 + (0.98 * progress);

    this.baseScale = this.lerp(
      this.transitionFromScale,
      this.transitionToScale,
      progress,
    );
    this.overlayScale = this.lerp(
      this.transitionToScale + 0.01,
      this.transitionToScale,
      progress,
    );

    if (rawProgress < 1) {
      this.rafId = requestAnimationFrame(() => this.animateTransitionFrame());
    }
  }

  private finishTransition(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.mascotFrameIndex = this.transitionTargetFrameIndex;
    this.currentMascotFrame = this.mascotFrames[this.mascotFrameIndex];
    this.baseScale = this.getFrameScale(this.mascotFrameIndex);
    this.overlayScale = this.baseScale;
    this.baseOpacity = 1;
    this.overlayOpacity = 0;

    this.scheduleNextFrame();
  }

  private lerp(start: number, end: number, progress: number): number {
    return start + (end - start) * progress;
  }

  private easeOutCubic(t: number): number {
    return 1 - Math.pow(1 - t, 3);
  }

  onStartStreak(): void {
    this.router.navigate(["/profile"], { queryParams: { tab: "progreso" } });
    this.dialogRef.close("started");
  }

  onDismiss(): void {
    this.dialogRef.close("dismissed");
  }

  onClose(): void {
    this.onDismiss();
  }
}
