import { Component, input } from "@angular/core";
import { CommonModule } from "@angular/common";

@Component({
  selector: "app-motivation-card",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./motivation-card.component.html",
  styleUrl: "./motivation-card.component.scss",
})
export class MotivationCardComponent {
  completionMessage = input.required<string>();
}
