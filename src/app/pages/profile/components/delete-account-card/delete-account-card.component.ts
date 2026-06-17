import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";

@Component({
  selector: "app-delete-account-card",
  standalone: true,
  imports: [RouterLink],
  templateUrl: "./delete-account-card.component.html",
  styleUrl: "./delete-account-card.component.scss",
})
export class DeleteAccountCardComponent {}
