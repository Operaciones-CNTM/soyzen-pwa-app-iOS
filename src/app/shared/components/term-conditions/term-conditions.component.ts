import { Component, inject, input, OnInit, signal } from "@angular/core";
import { TypeConfigGlobal } from "@shared/interfaces/config-global.interface";
import { TermConditionsService } from "@shared/services/terms-conditions.service";

@Component({
  selector: "app-term-conditions",
  standalone: true,
  imports: [],
  templateUrl: "./term-conditions.component.html",
  styleUrl: "./term-conditions.component.scss",
})
export class TermConditionsComponent implements OnInit {
  title = input<string>("Términos y Condiciones");
  type = input<TypeConfigGlobal>(TypeConfigGlobal.TermsAndConditions);

  termConditionsService = inject(TermConditionsService);

  content = signal<string>("");
  loading = signal<boolean>(true);
  error = signal<boolean>(false);
  
  ngOnInit(): void {
    this.loadContent();
  }

  private loadContent() {
    this.termConditionsService.getContent(this.type()).then((content: string) => {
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
