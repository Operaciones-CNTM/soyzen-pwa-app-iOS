import {
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { BpResolveResponse } from '@shared/interfaces/bp.interface';
import { BpService } from '@shared/services/bp.service';
import { PaywallOperatorSelectComponent } from '../paywall-operator-select/paywall-operator-select.component';
import { PaywallHeaderBpComponent } from './paywall-header-bp.component';

export type BpOperatorId = 'movistar' | 'digitel';

@Component({
  selector: 'app-paywall-bp-landing',
  standalone: true,
  imports: [
    CommonModule,
    PaywallOperatorSelectComponent,
    PaywallHeaderBpComponent,
  ],
  templateUrl: './paywall-bp-landing.component.html',
  styleUrl: './paywall-bp-landing.component.scss',
})
export class PaywallBpLandingComponent {
  private readonly bpService = inject(BpService);

  readonly bpData = input.required<BpResolveResponse>();
  readonly continueClick = output<BpOperatorId>();
  readonly termsClick = output<void>();
  readonly goToStandardPaywall = output<void>();

  readonly selectedOperator = signal<BpOperatorId | null>('movistar');

  readonly landing = computed(() => this.bpData().landing ?? null);

  readonly textoPrincipal = computed(
    () =>
      this.landing()?.content?.textoPrincipal ||
      'Estás en el lugar correcto para empezar a sentirte mejor',
  );

  readonly textoSecundario1 = computed(
    () => this.landing()?.content?.textoSecundario1 || '',
  );

  readonly textoSecundario2 = computed(
    () => this.landing()?.content?.textoSecundario2 || '',
  );

  readonly coverDesktopUrl = computed(() => this.resolveCover('desktop', 0));

  readonly coverMobileUrl = computed(() => this.resolveCover('mobile', 1));

  readonly canContinue = computed(() => !!this.selectedOperator());

  public onOperatorSelect(operator: BpOperatorId): void {
    this.selectedOperator.set(operator);
  }

  public continue(): void {
    const operator = this.selectedOperator();
    if (!operator) {
      return;
    }
    this.continueClick.emit(operator);
  }

  private resolveCover(altMatch: string, fallbackPosition: number): string {
    const assets = this.landing()?.assets ?? [];
    const byAlt = assets.find(
      (asset) => asset.alt?.toLowerCase() === altMatch.toLowerCase(),
    );
    if (byAlt?.path || byAlt?.url) {
      return this.bpService.assetUrl(byAlt.url || byAlt.path);
    }
    const byPosition = assets.find(
      (asset) => asset.position === fallbackPosition,
    );
    if (byPosition?.path || byPosition?.url) {
      return this.bpService.assetUrl(byPosition.url || byPosition.path);
    }
    const first = [...assets].sort((a, b) => a.position - b.position)[0];
    if (first?.path || first?.url) {
      return this.bpService.assetUrl(first.url || first.path);
    }
    return '/assets/images/welcome-banner/bg-hero-complete-onboarding.webp';
  }
}
