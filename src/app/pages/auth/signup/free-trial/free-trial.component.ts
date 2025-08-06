import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
  OnInit,
  HostListener,
} from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { ActivatedRoute, Router, RouterModule } from "@angular/router";
import { UtilsService } from "@shared/utils/utils.service";
import { ConfigGlobalDto } from "@shared/interfaces/config-global.interface";
import { PaywallResolverData } from "../../../paywall/resolvers/paywall.resolver";
import { PaywallPlansSheetComponent } from "../../../paywall-payment-mobile/paywall-plans-sheet/paywall-plans-sheet.component";
import { PAYMENT_CARD } from "@shared/constants/paywall.const";
import { ModalService } from "@shared/services/modal.service";

@Component({
  selector: "app-free-trial",
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    RouterModule,
  ],
  templateUrl: "./free-trial.component.html",
  styleUrls: [
    "./free-trial.component.scss",
    "free-trial-mobile.component.scss",
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class FreeTrialComponent implements OnInit {

  isMobile = signal<boolean>(false);
  isTablet = signal<boolean>(false);
  isDesktop = signal<boolean>(false);
  responseTry = signal<any>(null);
  email = signal<string | null>(localStorage.getItem("email"));
  phone = signal<string | null>(localStorage.getItem("phone"));
  role = signal<string | null>(localStorage.getItem("role"));
  tryAndBuy = signal<ConfigGlobalDto | null | undefined>(null);
  plans = signal<any[]>([]);
  isVenezuela = signal(true);

  private readonly utilsService = inject(UtilsService);
  private modalService = inject(ModalService);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);

  ngOnInit() {
    const resolverData: PaywallResolverData = this.activatedRoute.snapshot.data["data"];
    console.log('resolverData', resolverData);
    this.tryAndBuy.set(resolverData.tryAndBuy);
    this.isVenezuela.set(resolverData.isVenezuela);
    this.plans.set(resolverData.stripeProducts);

    this.detectDevice();
  }

  @HostListener("window:resize", ["$event"])
  onResize(): void {
    this.detectDevice();
  }

  detectDevice() {
    const [isMobile, isTable, isDesktop] = this.utilsService.detectDevice();

    this.isMobile.set(isMobile);
    this.isTablet.set(isTable);
    this.isDesktop.set(isDesktop);
  }

  /*closeSheet(): void {
    this.modalService.closeBottomSheets();
  }

  sendEventClevertapTryAndBuy() {
    const userId = this.phone() ?? this.email();
    const dataClevertap = {
      timestamp: new Date(),
      user_id: userId ?? "",
      device_type: this.clevertapService.detectDevice(),
      user_subscription: this.role() ?? "guest",
    };
    console.log("Try and buy", dataClevertap);

    this.clevertapService.sendEvent("Try And Buy", dataClevertap);
  }

  openOperatorsModal() {
    console.log("isMobile", this.isMobile());
    if (this.isMobile()) {
      const config = {
        panelClass: ["custom-bottom-sheet", "free-trial-bottom-sheet"],
        disableClose: false,
        hasBackdrop: true,
      };
      this.modalService.openBottomSheet(OperatorsComponent, config);
    } else {
      this.modalService.openCustomModal(OperatorsComponent, {
        width: "770px",
        maxWidth: "770px",
        panelClass: "operators-modal",
        height: "384px",
        maxHeight: "384px",
      });
    }
    this.sendEventClevertapTryAndBuy();
  }*/

    openPlansSheet(): void {
        const bottomSheetRef = this.modalService.openBottomSheet(PaywallPlansSheetComponent, {
          data: { 
            paymentMethod: PAYMENT_CARD,
            resolverData: {
              stripeProducts: this.plans(),
              tryAndBuy: this.tryAndBuy(),
              selectedPlan: this.plans()[1] || null,
            }
          },
          panelClass: 'custom-bottom-sheet',
          hasBackdrop: true,
          disableClose: false
        });
        
        bottomSheetRef.afterDismissed().subscribe((result: any) => {
          if (result) {
            this.router.navigate(['/paywall-payment-international']);
          }
        });
      }

  startFreeTrial(): void {
    console.log('startFreeTrial');
    console.log(this.isMobile());
    console.log(this.tryAndBuy()?.active);
     console.log(this.isVenezuela());

    if (!this.isMobile() || !this.tryAndBuy()?.active) {
      this.router.navigate(['/paywall']);
      return;
    }

    if (this.isVenezuela()) {
      this.router.navigate(["/paywall-payment-mobile"]);
      return;
    }

    this.openPlansSheet();
  }
}
