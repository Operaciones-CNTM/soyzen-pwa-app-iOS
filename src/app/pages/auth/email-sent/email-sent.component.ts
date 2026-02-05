import { Component, inject, computed } from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { ActivatedRoute, Router, RouterModule } from "@angular/router";
import { Location } from "@angular/common";
import { toSignal } from "@angular/core/rxjs-interop";

@Component({
  selector: "app-email-sent",
  standalone: true,
  imports: [MatIconModule, RouterModule],
  templateUrl: "./email-sent.component.html",
  styleUrl: "./email-sent.component.scss",
})
export default class EmailSentComponent {
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly activatedRoute = inject(ActivatedRoute);

  private readonly queryParams = toSignal(this.activatedRoute.queryParamMap);

  readonly onboarding = computed(
    () => this.queryParams()?.get("onboarding") === "true"
  );

  readonly title = computed(() =>
    this.onboarding()
      ? "¡Tu contraseña ha sido creada con éxito!"
      : "Recuperación exitosa"
  );

  goBack() {
    this.location.back();
  }

  goToLogin() {
    this.router.navigate(["/auth/login"]);
  }

  goToHome() {
    this.router.navigate(["/home"]);
  }
}
