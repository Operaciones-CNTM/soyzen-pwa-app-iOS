import { Component } from "@angular/core";
import { CommonModule } from "@angular/common";
import { MatProgressSpinner } from "@angular/material/progress-spinner";

@Component({
  selector: "app-progress-loading",
  standalone: true,
  imports: [CommonModule, MatProgressSpinner],
  templateUrl: "./progress-loading.component.html",
  styleUrl: "./progress-loading.component.scss",
})
export class ProgressLoadingComponent {}
