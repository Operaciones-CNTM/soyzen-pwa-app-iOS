import { Component, OnInit, OnDestroy, Inject, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { MatIconModule } from "@angular/material/icon";
import { MatSnackBar } from "@angular/material/snack-bar";
import { MatSnackBarModule } from "@angular/material/snack-bar";
import { MatDialogRef, MAT_DIALOG_DATA } from "@angular/material/dialog";
import {
  ImageGeneratorService,
  ImageData,
} from "../../../../services/image-generator.service";
import { SLOGAN } from "@shared/constants/general.const";
import { DEFAULT_BACKGROUND } from "../banner.component";

export interface PreviewMobileData {
  quote: string;
  backgroundImage: string;
  background: string;
}

@Component({
  selector: "app-preview-mobile",
  standalone: true,
  imports: [CommonModule, MatIconModule, MatSnackBarModule],
  templateUrl: "./preview-mobile.component.html",
  styleUrls: ["./preview-mobile.component.scss"],
})
export class PreviewMobileComponent implements OnInit, OnDestroy {
  slogan = signal<string>(SLOGAN);
  quote = signal<string>("");
  background = signal<string | undefined>("");
  // backgroundImage = signal<string>('');

  constructor(
    private snackBar: MatSnackBar,
    private imageGenerator: ImageGeneratorService,
    public dialogRef: MatDialogRef<PreviewMobileComponent>,
    @Inject(MAT_DIALOG_DATA) public data: PreviewMobileData
  ) {}

  ngOnInit(): void {
    this.quote.set(this.data.quote);
    this.background.set(this.data.background);
    // this.backgroundImage.set(this.data.backgroundImage);

    this.disableBodyScroll();
  }

  ngOnDestroy(): void {
    this.enableBodyScroll();
  }

  get backgroundOrBackgroundImage() {
    if (this.background()) {
      return { background: this.background() };
    }

    /*if (this.backgroundImage()) {
      return {'background-image': ' url(' + this.backgroundImage() + ')'}
    }*/

    return { background: DEFAULT_BACKGROUND };
  }

  /**
   * Deshabilita el scroll en el body
   */
  private disableBodyScroll(): void {
    const scrollY = window.scrollY;
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";
    document.body.setAttribute("data-scroll-position", scrollY.toString());
  }

  /**
   * Habilita el scroll en el body
   */
  private enableBodyScroll(): void {
    const scrollY = parseInt(
      document.body.getAttribute("data-scroll-position") || "0",
      10
    );

    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.width = "";
    document.body.style.overflow = "";
    window.scrollTo(0, scrollY);
  }

  onClose() {
    this.dialogRef.close();
  }

  /**
   * Crea y comparte una imagen para Instagram
   */
  async createAndDownload() {
    try {
      if (!this.quote) {
        throw new Error("No hay datos suficientes para generar la imagen");
      }

      this.snackBar.open("Preparando imagen", "", {
        duration: 2000,
        verticalPosition: "bottom",
        horizontalPosition: "center",
        panelClass: ["mobile-snackbar", "bottom-snackbar"],
      });

      let dataUrl = '';

      if(this.background()) {
        const imageData: ImageData = {
          quote: this.quote(),
          background: this.background(), 
        };

        dataUrl = await this.imageGenerator.generateImageWithBackground(imageData);
      } /*else if (this.backgroundImage()) {
        // Generar la imagen sin awaits adicionales entre el clic y la función share
        const imageData: ImageData = {
          quote: this.quote(),
          backgroundImage:
            this.backgroundImage() || "assets/images/backgrounds/default-bg.jpg",
        };
        
        // Generación y compartir en secuencia directa para mantener el contexto del evento de usuario
        dataUrl = await this.imageGenerator.generateImage(imageData);
      }*/
      else {
        const imageData: ImageData = {
          quote: this.quote(),
          background: DEFAULT_BACKGROUND,
        };

        dataUrl = await this.imageGenerator.generateImageWithBackground(imageData);
      }

      await this.imageGenerator.shareImage(
        dataUrl,
        `soyzen-${Date.now()}.jpg`,
        "¡He creado esta imagen inspiradora con SoyZen!"
      );
    } catch (error) {
      console.error("Error al crear o compartir imagen:", error);

      // Mostrar mensaje de error específico según el tipo de error
      let errorMessage = "No se pudo crear la imagen para compartir";

      if (error instanceof Error) {
        if (
          error.message.includes("no soporta") ||
          error.message.includes("no permite")
        ) {
          errorMessage = error.message;
        } else if (error.name === "NotAllowedError") {
          errorMessage =
            "Para compartir, debes hacer clic directamente en el botón de compartir";
        }
      }

      this.snackBar.open(errorMessage, "OK", {
        duration: 3000,
        verticalPosition: "bottom",
        horizontalPosition: "center",
        panelClass: ["mobile-snackbar", "bottom-snackbar"],
        viewContainerRef: undefined, // Forzar que se muestre en el contenedor raíz
      });
    }
  }

  onCopyLink() {
    // Obtener la URL base y construir la URL específica
    const baseUrl = window.location.origin;
    const shareUrl = `${baseUrl}/motivacion-diaria`;

    // Intentar copiar al portapapeles
    navigator.clipboard
      .writeText(shareUrl)
      .then(() => {
        // Mostrar mensaje de éxito con posición en la parte inferior
        this.snackBar.open("Enlace copiado", "OK", {
          duration: 3000,
          verticalPosition: "bottom",
          horizontalPosition: "center",
          panelClass: ["mobile-snackbar", "bottom-snackbar"],
          viewContainerRef: undefined, // Forzar que se muestre en el contenedor raíz
        });
      })
      .catch((err) => {
        console.error("Error al copiar el enlace:", err);
        this.snackBar.open("No se pudo copiar el enlace", "OK", {
          duration: 3000,
          verticalPosition: "bottom",
          horizontalPosition: "center",
          panelClass: ["mobile-snackbar", "bottom-snackbar"],
          viewContainerRef: undefined, // Forzar que se muestre en el contenedor raíz
        });
      });
  }
}
