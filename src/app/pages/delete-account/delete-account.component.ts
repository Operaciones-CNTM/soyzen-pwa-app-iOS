import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { Router, RouterLink } from "@angular/router";
import { MatIconModule } from "@angular/material/icon";
import { MatRadioModule } from "@angular/material/radio";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { AccountDeletionService } from "@shared/services/account-deletion.service";
import { AccountDeletionReason } from "@shared/interfaces/account-deletion.interface";
import { AuthService } from "@shared/services/auth.service";
import { SnackbarService } from "@shared/services/snackbar.service";

@Component({
  selector: "app-delete-account",
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatIconModule,
    MatRadioModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: "./delete-account.component.html",
  styleUrl: "./delete-account.component.scss",
})
export class DeleteAccountComponent implements OnInit {
  private readonly accountDeletionService = inject(AccountDeletionService);
  private readonly authService = inject(AuthService);
  private readonly snackbarService = inject(SnackbarService);
  private readonly router = inject(Router);

  reasons = signal<AccountDeletionReason[]>([]);
  selectedReasonId = signal<number | null>(null);
  isLoadingReasons = signal(true);
  isDeleting = signal(false);

  canSubmit = computed(() => !!this.selectedReasonId());

  ngOnInit(): void {
    this.loadReasons();
  }

  onReasonChange(reasonId: number): void {
    this.selectedReasonId.set(reasonId);
    (document.activeElement as HTMLElement | null)?.blur();
  }

  onDeleteAccount(): void {
    const reasonId = this.selectedReasonId();
    if (!reasonId || !this.canSubmit() || this.isDeleting()) {
      return;
    }
    this.isDeleting.set(true);
    console.log("[DeleteAccount] POST /account/deletion — reasonId:", reasonId);
    this.accountDeletionService.deleteAccount({ reasonId }).subscribe({
      next: (response) => {
        console.log("[DeleteAccount] respuesta API status:", response.status);
        if (response.status === 200) {
          console.log("[DeleteAccount] cuenta eliminada — iniciando logout + snackbar");
          this.completeAccountDeletion();
          return;
        }
        this.handleDeletionFailure("status-" + response.status);
      },
      error: (error) => {
        console.error("[DeleteAccount] error API:", error);
        this.handleDeletionFailure("request-error");
      },
    });
  }

  private completeAccountDeletion(): void {
    console.log("[DeleteAccount] logoutAfterAccountDeletion()");
    this.authService.logoutAfterAccountDeletion();
  }

  private handleDeletionFailure(reason: string): void {
    console.warn("[DeleteAccount] falló eliminación —", reason);
    this.isDeleting.set(false);
    this.snackbarService.error(
      "No se pudo eliminar la cuenta. Intenta nuevamente.",
    );
  }

  private loadReasons(): void {
    this.isLoadingReasons.set(true);
    this.accountDeletionService.getReasons().subscribe({
      next: (reasons) => {
        this.reasons.set(reasons);
        this.isLoadingReasons.set(false);
      },
      error: () => {
        this.isLoadingReasons.set(false);
        this.snackbarService.error(
          "No se pudieron cargar los motivos de eliminación.",
        );
        this.router.navigate(["/profile"]);
      },
    });
  }
}
