import { CommonModule } from "@angular/common";
import { Component, inject } from "@angular/core";
import { MAT_DIALOG_DATA } from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { ModalService } from "@shared/services/modal.service";
import { ConfigGlobalDto } from "@shared/interfaces/config-global.interface";

interface PaywallHowItWorksModalData {
  tryAndBuy?: ConfigGlobalDto | null;
}

@Component({
  selector: "app-paywall-how-it-works-modal",
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: "./paywall-how-it-works-modal.component.html",
  styleUrls: ["./paywall-how-it-works-modal.component.scss"],
})
export class PaywallHowItWorksModalComponent {
  private readonly modalService = inject(ModalService);
  private readonly data = inject<PaywallHowItWorksModalData>(MAT_DIALOG_DATA, {
    optional: true,
  });

  get chargeDay(): number {
    return this.data?.tryAndBuy?.days ?? 5;
  }

  close(): void {
    this.modalService.closeAll();
  }
}
