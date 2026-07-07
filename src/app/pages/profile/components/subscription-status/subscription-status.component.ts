import { Component, Input, OnInit, input } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  StripePayment,
  StripeRecurring,
  UserAuth,
} from "@shared/interfaces/user-request.interface";
import { MatButtonModule } from "@angular/material/button";
import { RouterLink } from "@angular/router";
import { AuthService } from "@shared/services/auth.service";
import { TryAndBuyService } from "@shared/services/try-and-buy.service";
import { ConfigGlobalDto } from "@shared/interfaces/config-global.interface";
import {
  PAYMENT_MOVISTAR,
  PAYMENT_DIGITEL,
  PAYMENT_CARD,
  PAYMENT_BITEL,
} from "@shared/constants/paywall.const";
import { SubscriptionNavigationService } from "@shared/services/subscription-navigation.service";

@Component({
  selector: "app-subscription-status",
  standalone: true,
  imports: [CommonModule, MatButtonModule, RouterLink],
  templateUrl: "./subscription-status.component.html",
  styleUrl: "./subscription-status.component.scss",
})
export class SubscriptionStatusComponent implements OnInit {
  userData = input.required<{ user: UserAuth; stripePayment: StripePayment }>();

  tryAndBuy: ConfigGlobalDto | null = null;

  constructor(
    private readonly authService: AuthService,
    private readonly tryAndBuyService: TryAndBuyService,
    private readonly subscriptionNavigationService: SubscriptionNavigationService,
  ) {}

  ngOnInit(): void {
    this.tryAndBuyService.tryAndBuy$.subscribe((tryAndBuy) => {
      this.tryAndBuy = tryAndBuy;
    });
  }

  isDigitel() {
    return this.authService.isDigitel();
  }

  isMovistar() {
    return this.authService.isMovistar();
  }

  isBitel() {
    return this.authService.isBitel();
  }

  isTDC() {
    return this.userData().stripePayment?.isSubscribed;
  }

  isSubscribed() {
    return this.authService.isSubscribed();
  }

  isRegistered() {
    return this.authService.isRegistered();
  }

  isGuest() {
    return this.authService.isGuest();
  }

  recurringPlan(plan: StripeRecurring | undefined): string {
    switch (plan) {
      case StripeRecurring.DAY:
        return "diario";
      case StripeRecurring.WEEK:
        return "semanal";
      case StripeRecurring.MONTH:
        return "mensual";
      case StripeRecurring.YEAR:
        return "anual";
      default:
        return "";
    }
  }

  getPaymentMethodLogo(): string {
    if (this.isDigitel()) {
      return PAYMENT_DIGITEL.logo;
    } else if (this.isMovistar()) {
      return PAYMENT_MOVISTAR.logo;
    } else if (this.isBitel()) {
      return PAYMENT_BITEL.logo;
    } else if (this.isTDC()) {
      return PAYMENT_CARD.logo;
    }
    return "";
  }

  getPaymentMethodName(): string {
    if (this.isDigitel()) {
      return PAYMENT_DIGITEL.name;
    } else if (this.isMovistar()) {
      return PAYMENT_MOVISTAR.name;
    } else if (this.isBitel()) {
      return PAYMENT_BITEL.name;
    } else if (this.isTDC()) {
      return PAYMENT_CARD.name;
    }
    return "";
  }

  navigateToSubscription(): void {
    this.subscriptionNavigationService.navigateToSubscription();
  }
}
