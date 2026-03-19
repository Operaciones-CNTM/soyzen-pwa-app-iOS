import { Component, input } from "@angular/core";
import { CommonModule } from "@angular/common";

@Component({
  selector: "app-progress-empty",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./progress-empty.component.html",
  styleUrl: "./progress-empty.component.scss",
})
export class ProgressEmptyComponent {
  emptyState = input.required<{ title: string; description: string; ctaLabel: string }>();
  error = input.required<string | null>();
  onRetry = input.required<() => void>();
}
