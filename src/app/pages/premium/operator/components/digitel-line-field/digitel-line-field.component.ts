import { CommonModule } from "@angular/common";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { DigitelNetworkState } from "@shared/services/digitel-network.service";

@Component({
  selector: "app-digitel-line-field",
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: "./digitel-line-field.component.html",
  styleUrl: "./digitel-line-field.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DigitelLineFieldComponent {
  readonly networkState = input.required<DigitelNetworkState>();
  readonly phoneCodeDisplay = input<string>("--");
  readonly phoneNumberDisplay = input<string>("--");

  get statusLabel(): string {
    if (this.networkState() === "detected") {
      return "Línea detectada:";
    }
    if (this.networkState() === "undetected") {
      return "No pudimos detectar tu línea";
    }
    return "Conectándonos a tu red móvil...";
  }

  get isDetected(): boolean {
    return this.networkState() === "detected";
  }

  get isPending(): boolean {
    return !this.isDetected;
  }

  get isConnecting(): boolean {
    return this.networkState() === "connecting";
  }

  get showLoadingIcon(): boolean {
    return this.isConnecting;
  }
}
