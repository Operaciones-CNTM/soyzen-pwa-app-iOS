import { Component, computed, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { PushNotificationService } from "../../../services/push-notification.service";

/**
 * Custom in-app modal shown to web users to control the push-notification
 * permission flow. Two states (driven by PushNotificationService.promptState):
 *  - "pre-prompt"    → explains why we want push and asks the user to opt in.
 *  - "instructions"  → permission is "denied" at browser level; explains how
 *                      to re-enable from the URL bar lock icon.
 * Hidden in any other state. Style mirrors <app-pwa-notification>.
 */
@Component({
  selector: "app-push-permission-prompt",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./push-permission-prompt.component.html",
  styleUrl: "./push-permission-prompt.component.scss",
})
export class PushPermissionPromptComponent {
  private pushService = inject(PushNotificationService);

  state = this.pushService.promptState;

  showInstructions = computed(() => this.state() === "instructions");

  dismiss(): void {
    this.pushService.dismissPushPrompt();
  }
}
