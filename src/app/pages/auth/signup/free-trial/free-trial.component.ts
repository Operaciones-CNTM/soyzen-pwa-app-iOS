import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  ViewChild,
  inject,
  signal,
  ChangeDetectorRef,
  OnInit,
  HostListener,
} from "@angular/core";
import {
  MatBottomSheet,
  MatBottomSheetConfig,
  MatBottomSheetModule,
} from "@angular/material/bottom-sheet";
import { MatDialog } from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { Router, RouterModule } from "@angular/router";
import { OperatorsComponent } from "@shared/components/operators/operators.component";
import { ClevertapService } from "@shared/services/clevertap.service";
import { TryAndBuyService } from "@shared/services/try-and-buy.service";
import { UtilsService } from "@shared/utils/utils.service";

@Component({
  selector: "app-free-trial",
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    RouterModule,
    OperatorsComponent,
    MatBottomSheetModule,
  ],
  templateUrl: "./free-trial.component.html",
  styleUrls: [
    "./free-trial.component.scss",
    "free-trial-mobile.component.scss",
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class FreeTrialComponent implements OnInit {
  @ViewChild("modalOperator") modalInfo!: TemplateRef<any>;
  private bottomSheet = inject(MatBottomSheet);
  clevertapService = inject(ClevertapService);
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
  responseTry: any;
  public email = signal<string | null>("");
  public phone = signal<string | null>("");
  public role = signal<string | null>("");
  private dialog = inject(MatDialog);

  constructor(
    private readonly router: Router,
    private readonly cdr: ChangeDetectorRef,
    private readonly utilsService: UtilsService,
    private readonly tryAndBuyService: TryAndBuyService,
  ) {
    this.tryAndBuyService.tryAndBuy$.subscribe((tryAndBuy) => {
      this.responseTry = tryAndBuy;
      // Forzar la detección de cambios después de actualizar el estado
      this.cdr.markForCheck();
    });
    this.email.set(localStorage.getItem("email"));
    this.role.set(localStorage.getItem("role"));
    this.phone.set(localStorage.getItem("phone"));
  }

  @HostListener("window:resize", ["$event"])
  onResize(): void {
    this.detectDevice();
  }

  ngOnInit() {
    this.detectDevice();
  }

  openBottomSheet(): void {
    if (this.isMobile) {
      this.bottomSheet.open(this.modalInfo);
    } else {
      this.dialog.open(this.modalInfo, {
        width: "606px",
        panelClass: "full-screen-modal",
      });
    }
  }

  detectDevice() {
    const [isMobile, isTable, isDesktop] = this.utilsService.detectDevice();

    this.isMobile = isMobile;
    this.isTablet = isTable;
    this.isDesktop = isDesktop;
  }

  closeSheet(): void {
    this.bottomSheet.dismiss();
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
    console.log("isMobile", this.isMobile);
    if (this.isMobile) {
      const config: MatBottomSheetConfig = {
        panelClass: ["custom-bottom-sheet", "free-trial-bottom-sheet"],
        disableClose: false,
        hasBackdrop: true,
        backdropClass: "bottom-sheet-backdrop",
      };
      this.bottomSheet.open(OperatorsComponent, config);
    } else {
      this.dialog.open(OperatorsComponent, {
        width: "770px",
        maxWidth: "770px",
        panelClass: "operators-modal",
        height: "384px",
        maxHeight: "384px",
      });
    }
    this.sendEventClevertapTryAndBuy();
  }

  startFreeTrial(): void {
    /*if (this.isMobile) {
      this.router.navigate(['/paywall-payment-mobile'])
    } else {*/
      this.router.navigate(['/paywall'])
    //}
  }
}
