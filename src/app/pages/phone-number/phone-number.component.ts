import { Component, inject, OnInit, ViewEncapsulation } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { AuthService } from "../../shared/services/auth.service";
import { MatSnackBar } from "@angular/material/snack-bar";
import { RoleService } from "../../services/role.service";
import { clearLocalStorageKeepingLanguage } from "@shared/utils/clear-storage-keeping-language";

@Component({
  selector: "app-phone-number",
  templateUrl: "./phone-number.component.html",
  styleUrls: ["./phone-number.component.scss"],
  encapsulation: ViewEncapsulation.None,
})
export class PhoneNumberComponent implements OnInit {
  private authService = inject(AuthService);
  private readonly roleService = inject(RoleService);

  phoneNumber: string | null = null;
  private _snackBar = inject(MatSnackBar);

  public width = 0;

  constructor(
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.width = window.screen.width;
    this.route.paramMap.subscribe((params) => {
      const encodedPhoneNumber = params.get("encodedPhoneNumber");

      if (encodedPhoneNumber) {
        this.phoneNumber = this.decodePhoneNumber(encodedPhoneNumber);
        if (this.isValidPhoneNumber(this.phoneNumber)) {
          this.addPhoneNumber(this.phoneNumber);
        } else {
          this._snackBar.open("Número de teléfono no válido.", "", {
            duration: 6000,
            panelClass: ["phone-number-snack", "snack-red"],
          });
          console.error("Número de teléfono no válido");
          this.router.navigate(["/home"]);
        }
      }
    });
  }

  isValidPhoneNumber(phoneNumber: string | null): boolean {
    if (!phoneNumber) {
      return false;
    }

    // Regex para números de Venezuela: 58 + (412|414|424) + 7 dígitos
    const venezuelaRegex = /^58(412|414|424)\d{7}$/;
    // Regex para números de Perú: 51 + 9 + 8 dígitos
    const peruRegex = /^519\d{8}$/;

    return venezuelaRegex.test(phoneNumber) || peruRegex.test(phoneNumber);
  }

  decodePhoneNumber(encoded: string): string | null {
    try {
      return parseInt(encoded, 36).toString();
    } catch (error) {
      this._snackBar.open("Error al decodificar el número de teléfono", "", {
        duration: 6000,
        panelClass: ["phone-number-snack", "snack-red"],
      });
      console.error("Error al decodificar el número de teléfono", error);
      return null;
    }
  }

  logout() {
    this.authService.logout();
  }

  addPhoneNumber(phoneNumber: string | null): void {
    this.authService.loginWithPhoneNumber(phoneNumber).subscribe({
        next: async (response) => {
          if (response) {
            if (response.status && response.data && response.data.token) {
              this.roleService.role = response.data?.tier?.name;
              this.router.navigate(["/home"]); // Redirigir al usuario a una página después de agregar el número
            }
            if (!response.status && response.message) {
              clearLocalStorageKeepingLanguage();
              this.router.navigate(["/auth/login"]);
            }
          } else {
            clearLocalStorageKeepingLanguage();
            this.router.navigate(["/auth/login"]);
            this._snackBar.open("Número de teléfono no agregado", "", {
              duration: 6000,
              panelClass: ["phone-number-snack", "snack-red"],
            });
          }
        },
        error: (error) => {
          this._snackBar.open("Error al agregar el número de teléfono", "", {
            duration: 6000,
            panelClass: ["phone-number-snack", "snack-red"],
          });
          console.error("Error al agregar el número de teléfono:", error);
          clearLocalStorageKeepingLanguage();
          this.router.navigate(["/auth/login"]);
        },
      });
  }
}
