import {
  Component,
  ElementRef,
  ViewChild,
  ChangeDetectorRef,
  OnInit,
  inject,
  input,
  output,
  computed,
  effect,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { MatIconModule } from "@angular/material/icon";
import { RouterModule } from "@angular/router";
import { DomSanitizer } from "@angular/platform-browser";
import { MatSnackBar, MatSnackBarModule } from "@angular/material/snack-bar";
import { environment } from "../../../../../environments/environment";

@Component({
  selector: "app-profile-avatar",
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterModule, MatSnackBarModule],
  templateUrl: "./profile-avatar.component.html",
  styleUrl: "./profile-avatar.component.scss",
})
export class ProfileAvatarComponent implements OnInit {
  name = input<string>("");
  avatarUrl = input<string>("/assets/images/avatar-default.svg");
  avatarFileSelected = output<File | null>();

  @ViewChild("avatarFileInput") private _avatarFileInput!: ElementRef;
  private urlMedia = environment.urlMedia;
  avatarFile: any = null;
  currentAvatarUrl: string = "/assets/images/avatar-default.svg";

  private snackBar = inject(MatSnackBar);

  constructor(
    private sanitizer: DomSanitizer,
    private cdr: ChangeDetectorRef,
  ) {
    effect(() => {
      // Registrar la dependencia del signal
      const url = this.avatarUrl();
      if (!this.avatarFile) {
        this.updateCurrentAvatarUrl();
      }
    });
  }

  ngOnInit() {
    this.updateCurrentAvatarUrl();
  }

  // Método helper para determinar la URL correcta del avatar
  private updateCurrentAvatarUrl(): void {
    // Si hay archivo cargado por el usuario, usar ese
    if (this.avatarFile && this.avatarFile.render) {
      this.currentAvatarUrl = this.avatarFile.render;
      return;
    }

    const currentUrl = this.avatarUrl();

    // Si no hay archivo cargado, verificar la URL del usuario
    if (this.isValidImageUrl(currentUrl)) {
      // Si es un asset local, no concatenar URL del servidor
      if (this.isLocalAsset(currentUrl)) {
        this.currentAvatarUrl = currentUrl;
      } else {
        this.currentAvatarUrl = this.getImg2(currentUrl);
      }
    } else {
      // Usar imagen por defecto si no hay imagen válida
      this.currentAvatarUrl = "/assets/images/avatar-default.svg";
    }
  }

  // Método para verificar si es un asset local
  private isLocalAsset(url: string | null | undefined): boolean {
    if (!url) return false;
    return url.startsWith("/assets/") || url.startsWith("assets/");
  }

  // Método para validar si la URL de imagen es válida
  private isValidImageUrl(url: string | null | undefined): boolean {
    if (!url) return false;
    if (url.trim() === "") return false;
    if (url === "null" || url === "undefined") return false;
    // Verificar que no sea solo espacios en blanco
    if (url.trim().length === 0) return false;
    return true;
  }

  getAvatarUrl(): string {
    return this.currentAvatarUrl;
  }

  // Método para obtener la URL de imagen que se muestra en el template
  getDisplayAvatarUrl(): string {
    // Si hay archivo temporal (preview), usarlo directamente
    if (this.avatarFile && this.avatarFile.render) {
      return this.avatarFile.render;
    }

    const currentUrl = this.avatarUrl();

    // Si hay URL válida del usuario
    if (this.isValidImageUrl(currentUrl)) {
      // Si es un asset local, no concatenar URL del servidor
      if (this.isLocalAsset(currentUrl)) {
        return currentUrl;
      } else {
        return this.getImg2(currentUrl);
      }
    }

    // Si no hay imagen válida, usar imagen por defecto
    return "/assets/images/avatar-default.svg";
  }

  uploadAvatar(fileList: FileList | null): void {
    // Return if canceled or null
    if (!fileList || !fileList.length) {
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    const file = fileList[0];

    // Return if the file is not allowed
    if (!allowedTypes.includes(file.type)) {
      console.warn(
        "Tipo de archivo no permitido. Solo se permiten JPEG, PNG y WEBP.",
      );
      this.snackBar.open(
        "Solo se permiten archivos JPEG, PNG y WEBP",
        "Cerrar",
        {
          duration: 3000,
          horizontalPosition: "center",
          verticalPosition: "bottom",
          panelClass: "bottom-snackbar",
        },
      );
      return;
    }

    // Upload the avatar para preview
    const reader = new FileReader();

    reader.onload = (e: any) => {
      // Actualizar directamente la URL actual para preview
      this.currentAvatarUrl = e.target.result;

      // Guardar la información del archivo
      this.avatarFile = {
        file,
        render: e.target.result,
        url: this.sanitizer.bypassSecurityTrustUrl(
          window.URL.createObjectURL(file),
        ),
      };

      // Forzar detección de cambios
      this.cdr.detectChanges();

      // Emitir el archivo al componente padre para que lo maneje cuando se guarde
      this.avatarFileSelected.emit(file);
    };

    reader.readAsDataURL(file);
  }

  // Método para resetear el avatar (por si se cancela o hay error)
  resetAvatar(): void {
    this.avatarFile = null;
    this.avatarFileSelected.emit(null);
    this.updateCurrentAvatarUrl();
    this.cdr.detectChanges();
  }

  // Método para obtener el archivo actual (si lo necesita el padre)
  getCurrentFile(): File | null {
    return this.avatarFile?.file || null;
  }

  getImg2(url: string) {
    // Si la URL ya es completa (contiene http o https), devolverla tal como está
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }
    // Si no es una URL completa, concatenar con urlMedia
    return `${this.urlMedia}${url}`;
  }
}
