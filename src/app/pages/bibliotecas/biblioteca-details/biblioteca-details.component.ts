import { Component, effect, HostListener, inject, signal } from "@angular/core";
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from "@angular/forms";
import { ActivatedRoute, RouterModule } from "@angular/router";
import { Post } from "@shared/interfaces/post";
import { PostService } from "../../../shared/services/posts.service";
import { MatIconModule } from "@angular/material/icon";
import { CommonModule } from "@angular/common";
import { environment } from "../../../../environments/environment";
import { AuthService } from "@shared/services/auth.service";
import { MatDialog } from "@angular/material/dialog";
import { UtilsService } from "../../../shared/utils/utils.service";
import { ModalSendEmailComponent } from "@shared/components/modal-send-email/modal-send-email.component";

@Component({
  selector: "app-biblioteca-details",
  imports: [MatIconModule, CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: "./biblioteca-details.component.html",
  styleUrl: "./biblioteca-details.component.scss",
  standalone: true,
})
export default class BibliotecaDetailsComponent {
  private dialog = inject(MatDialog);
  deviceInfo: any = null;
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;

  slug: string = "";
  slugcomplete: string = "";
  public resource = signal<Post | null>(null);
  loading = signal(true);
  private formBuilder = inject(FormBuilder);
  public form = this.formBuilder.group({
    firstname: [
      "",
      [
        Validators.required,
        Validators.maxLength(25),
        Validators.pattern("^[a-zA-ZñÑáéíóúÁÉÍÓÚ ]*$"),
      ],
    ],
    lastname: [
      "",
      [
        Validators.required,
        Validators.maxLength(25),
        Validators.pattern("^[a-zA-ZñÑáéíóúÁÉÍÓÚ ]*$"),
      ],
    ],
    email: ["", [Validators.required, this.strictEmailValidator()]],
  });
  public urlMedia = environment.urlMedia;

  constructor(
    private route: ActivatedRoute,
    private postService: PostService,
    private authService: AuthService,
    private _utilsService: UtilsService,
  ) {
    this.route.paramMap.subscribe((params) => {
      this.slug = params.get("slug") ?? ""; // Aquí capturamos el slug de la URL
      const category = params.get("category") ?? "";
      const subCategory = params.get("subCategory") ?? "";
      const slug = params.get("slug") ?? "";

      this.slugcomplete = category + "/" + subCategory + "/" + slug;
      this.loadPost(this.slugcomplete);
    });

    this.loadUserData();
    effect(() => {
      if (this.authService.userData()) {
        const dataUser = this.authService.userData();

        if (dataUser?.email && dataUser?.email.includes("@soyzenguest.com")) {
          this.form.get("email")?.setValue("");
        } else {
          this.form.get("email")?.setValue(dataUser?.email || "");
        }

        this.form.get("firstname")?.setValue(dataUser?.firstname || "");
        this.form.get("lastname")?.setValue(dataUser?.lastname || "");
      }
    });
  }

  ngOnInit(): void {
    this.detectDevice();
  }
  @HostListener("window:resize")
  listenResize(): void {
    this.detectDevice();
  }

  detectDevice(): void {
    [this.isMobile, this.isTablet, this.isDesktop] =
      this._utilsService.detectDevice();
  }

  private async loadUserData() {
    try {
      this.authService.getProfile();
    } catch (error) {
      console.error("Error al cargar sección:", error);
      // Aquí se podría mostrar un error si es necesario
    } finally {
      this.loading.set(false);
    }
  }

  receiveMail() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.authService
      .receiveMAil(
        this.form.value,
        this.resource()?.id || 0,
        this.authService.userData()?.id || 0,
      )
      .subscribe({
        next: (value) => {
          // Resetear estado visual del formulario después del envío exitoso
          this.form.markAsUntouched();
          this.form.markAsPristine();

          // Mostrar modal de éxito
          this.dialog.open(ModalSendEmailComponent, {
            width: this.isMobile ? "343px" : "600px",
            height: "auto",
            panelClass: "full-screen-modal",
            disableClose: false,
          });
        },
        error: (err) => {
          console.error("Error al enviar correo:", err);
          // Aquí podrías agregar otra modal de error si es necesario
        },
      });
  }

  strictEmailValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;

      if (!value) return null;

      // Expresión regular más estricta
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

      return emailRegex.test(value) ? null : { strictEmail: true };
    };
  }

  getBackgroundStyle(thumbnail: string | undefined | null): {
    [key: string]: string;
  } {
    return {
      "background-image": thumbnail
        ? `url(${this.urlMedia}${thumbnail})`
        : "url(default-thumbnail.jpg)",
      "background-repeat": "no-repeat",
      "background-size": "cover",
      "background-position": "center center", // Opcional para centrar la imagen
    };
  }

  loadPost(slug: string) {
    this.loading.set(true);

    this.postService.getPostBySlug(slug).subscribe({
      next: (res) => {
        this.resource.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        console.error("Error al cargar el post:", err);
        this.loading.set(false);
      },
    });
  }

  getTypeError(field: any, type: any) {
    return (
      this.form.get(field)?.invalid &&
      this.form.get(field)?.touched &&
      this.form.get(field)?.hasError(type)
    );
  }

  getInputError(field: any) {
    return this.form.get(field)?.invalid && this.form.get(field)?.touched;
  }

  getErrorMessage(controlName: string): string | null {
    const control = this.form.get(controlName);
    if (control && (control.dirty || control.touched)) {
      if (control.hasError("required")) {
        return "Campo requerido.";
      }
      if (control.hasError("pattern") && controlName !== "password") {
        return "Solo se permiten letras y espacios.";
      }
      if (controlName === "email" && control.hasError("email")) {
        return "Formato inválido. Intenta nuevamente.";
      }
      if (controlName === "email" && control?.hasError("strictEmail")) {
        return "Formato inválido. Intenta nuevamente.";
      }
      if (controlName === "password") {
        if (control.hasError("pattern")) {
          return "La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número. Y solo se permiten estos caracteres especiales *-._";
        }
        if (control.hasError("maxlength")) {
          return "La contraseña debe ser máximo 10 caracteres.";
        }
        if (control.hasError("minlength")) {
          return "La contraseña debe ser mínimo 8 caracteres.";
        }
      }
    }
    return null;
  }
}
