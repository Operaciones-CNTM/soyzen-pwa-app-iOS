import { Component, inject } from "@angular/core";
import { Router } from "@angular/router";

@Component({
  selector: "app-not-found",
  standalone: true,
  imports: [],
  templateUrl: "./not-found.component.html",
  styleUrls: [
    "./not-found.component.scss",
    "./not-found-mobile.component.scss",
  ],
})
export class NotFoundComponent {
  private readonly router = inject(Router);

  goHome(): void {
    this.router.navigate(["/home"]);
  }
}
