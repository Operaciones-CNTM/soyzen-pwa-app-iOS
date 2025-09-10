import { Component, Input, OnInit } from "@angular/core";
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

@Component({
  selector: "app-subscription-status",
  standalone: true,
  imports: [CommonModule, MatButtonModule, RouterLink],
  templateUrl: "./subscription-status.component.html",
  styleUrl: "./subscription-status.component.scss",
})
export class SubscriptionStatusComponent implements OnInit {
  @Input() userData!: { user: UserAuth; stripePayment: StripePayment };

  tryAndBuy: ConfigGlobalDto | null = null;

  constructor(
    private readonly authService: AuthService,
    private readonly tryAndBuyService: TryAndBuyService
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
    return this.userData.stripePayment?.isSubscribed;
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
}
