import { inject, Injectable } from "@angular/core";
import { ConfigGlobalService } from "./config-global.service";
import { ConfigGlobalDto, TypeConfigGlobal } from "@shared/interfaces/config-global.interface";
import { lastValueFrom } from "rxjs";


@Injectable({
  providedIn: "root",
})
export class TermConditionsService {
  configGlobalService = inject(ConfigGlobalService);

  getContent(type: TypeConfigGlobal) {
    return lastValueFrom(this.configGlobalService.getByType(type)).then(
      (config: ConfigGlobalDto) => {
        const content = config?.value;
        if (this.isValidContent(content)) {
          return content;
        }
        return this.getDefaultMessage();
      }
    ).catch((error) => {
      console.error('Error fetching content for type', type, error);
      return this.getDefaultMessage();
    });
  }

  isValidContent(content: string | null | undefined): boolean {
    return typeof content === "string" && content.trim() !== "";
  }

  getDefaultMessage(): string {
    return "<p>El contenido no está disponible en este momento.</p><p>Por favor, inténtelo de nuevo más tarde.</p>";
  }
}
