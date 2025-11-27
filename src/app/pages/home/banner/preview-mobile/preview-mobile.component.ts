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
import { DEFAULT_BACKGROUND, DEFAULT_QUOTE } from "../banner.component";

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
     * Crea y comparte una imagen
     */
    async createAndDownload() {
      const imageData: ImageData = {
        quote: this.quote() || DEFAULT_QUOTE,
        background: this.background(),
        // backgroundImage: this.backgroundImage()
      };
  
      await this.imageGenerator.createAndDownload(imageData);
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
