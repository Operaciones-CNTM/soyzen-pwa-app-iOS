import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { FirebaseAuthService } from "@shared/services/firebase-auth.service";
import {
  NATIVE_GOOGLE_AUTH_CALLBACK_URL,
} from "@shared/utils/native-google-auth.constants";
import { UserAuth } from "@interfaces/user-request.interface";

/**
 * Hosted in the public web app (Safari / SFSafariViewController).
 * Completes Firebase Google popup there, then deep-links back into Capacitor.
 */
@Component({
  selector: "app-native-google",
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: "./native-google.component.html",
  styleUrls: ["./native-google.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class NativeGoogleComponent implements OnInit {
  private readonly firebaseAuthService = inject(FirebaseAuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  statusMessage = "Conectando con Google...";
  hasError = false;

  ngOnInit(): void {
    void this.executeGoogleBridge();
  }

  async executeGoogleBridge(): Promise<void> {
    try {
      const userAuth =
        await this.firebaseAuthService.authenticateWithGoogleForBridge();
      this.redirectToApp(userAuth);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "GOOGLE_AUTH_FAILED";
      if (message === "USER_CANCELLED") {
        this.redirectWithError("cancelled");
        return;
      }
      this.hasError = true;
      this.statusMessage =
        "No se pudo completar el inicio de sesión con Google.";
      this.cdr.markForCheck();
      this.redirectWithError("failed");
    }
  }

  retry(): void {
    this.hasError = false;
    this.statusMessage = "Conectando con Google...";
    this.cdr.markForCheck();
    void this.executeGoogleBridge();
  }

  private redirectToApp(userAuth: UserAuth): void {
    const payload = encodeURIComponent(
      btoa(unescape(encodeURIComponent(JSON.stringify(userAuth)))),
    );
    window.location.href = `${NATIVE_GOOGLE_AUTH_CALLBACK_URL}?data=${payload}`;
  }

  private redirectWithError(reason: "cancelled" | "failed"): void {
    window.location.href = `${NATIVE_GOOGLE_AUTH_CALLBACK_URL}?error=${reason}`;
  }
}
