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
      const currentType = this.type();
      this.loadContent(currentType);
    });
  }

  private loadContent(currentType: TypeConfigGlobal) {
    this.termConditionsService.getContent(currentType).then((content: string) => {
      this.loading.set(false);
      this.error.set(false);
      this.content.set(content);
    }).catch(() => {
      this.loading.set(false);
      this.error.set(true);
      this.content.set('');
    });
  }

}
