import { CommonModule } from "@angular/common";
import { Component, inject } from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { ModalService } from "@shared/services/modal.service";

@Component({
  selector: "app-paywall-how-it-works-modal",
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: "./paywall-how-it-works-modal.component.html",
  styleUrls: ["./paywall-how-it-works-modal.component.scss"],
})
export class PaywallHowItWorksModalComponent {
  private readonly modalService = inject(ModalService);

  close(): void {
    this.modalService.closeAll();
  }
}
