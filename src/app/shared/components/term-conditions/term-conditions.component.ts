import { Component, effect, inject, input, signal } from "@angular/core";
import { TypeConfigGlobal } from "@shared/interfaces/config-global.interface";
import { TermConditionsService } from "@shared/services/terms-conditions.service";

@Component({
  selector: "app-term-conditions",
  standalone: true,
  imports: [],
  templateUrl: "./term-conditions.component.html",
  styleUrl: "./term-conditions.component.scss",
})
export class TermConditionsComponent {
  title = input<string>("Términos y Condiciones");
  type = input<TypeConfigGlobal>(TypeConfigGlobal.TermsAndConditions);

  termConditionsService = inject(TermConditionsService);

  content = signal<string>("");
  loading = signal<boolean>(true);
  error = signal<boolean>(false);

  constructor() {
    effect(() => {
      const type = this.type();
      void this.loadContent(type);
    });
  }

  private async loadContent(type: TypeConfigGlobal): Promise<void> {
    this.loading.set(true);
    this.error.set(false);
    try {
      const content = await this.termConditionsService.getContent(type);
      this.content.set(content);
      this.error.set(false);
    } catch {
      this.content.set("");
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }
}
