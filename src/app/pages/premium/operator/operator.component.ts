import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  HostListener,
  OnDestroy,
  TemplateRef,
  ViewChild,
  computed,
  inject,
  signal,
} from "@angular/core";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatBottomSheet } from "@angular/material/bottom-sheet";
import { MatIconModule } from "@angular/material/icon";
import {
  MatSnackBar,
  MatSnackBarConfig,
  MatSnackBarModule,
} from "@angular/material/snack-bar";
import { ActivatedRoute, Router, RouterModule } from "@angular/router";
import { AuthService } from "@services/auth.service";
// Módulos de Angular Material
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";

import { MatButtonModule } from "@angular/material/button";
import { AppComponent } from "../../../app.component";
import { OperatorEnum } from "@shared/enums/operators.enums";
import { TermConditionsOperatorComponent } from "@shared/components/term-conditions-operator/term-conditions-operator.component";
import { PAYMENT_METHODS_ALL } from "@shared/constants/paywall.const";
import { RoleService } from "../../../services/role.service";
import { MatMenuContent } from "@angular/material/menu";
import { MatProgressSpinner } from "@angular/material/progress-spinner";
import { UtilsService } from "@shared/utils/utils.service";
import {
  DigitelNetworkService,
  DigitelNetworkState,
} from "@shared/services/digitel-network.service";
import { DigitelLineFieldComponent } from "./components/digitel-line-field/digitel-line-field.component";
import { Capacitor } from "@capacitor/core";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";
import {
  OperatorMessageKey,
  getOperatorMessage,
} from "./operator-messages";
import {
  getSubscriberPhoneLengthMessage,
  shouldShowPhoneLengthError,
  subscriberPhoneLengthValidator,
} from "./subscriber-phone-length.validator";

@Component({
  selector: "app-operator",
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    RouterModule,
    ReactiveFormsModule,
    MatSnackBarModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    TermConditionsOperatorComponent,
    MatMenuContent,
    MatProgressSpinner,
    DigitelLineFieldComponent,
  ],
  templateUrl: "./operator.component.html",
  styleUrls: ["./operator.component.scss", "operator-mobile.component.scss"],
})
export default class OperatorComponent implements OnDestroy {
  emailForm: FormGroup;
  public errMessage = signal<string | null>(null);
  private _snackBar = inject(MatSnackBar);
  private router = inject(Router);
  private authService = inject(AuthService);
  private readonly roleService = inject(RoleService);
  private readonly utilsService = inject(UtilsService);
  private readonly digitelNetworkService = inject(DigitelNetworkService);
  @ViewChild("modalTerm") modalInfo!: TemplateRef<any>;
  private _bottomSheet = inject(MatBottomSheet);
  operador: any;
  token: any;
  operadorData: any = {
    fechamarcaje: "Cargando...",
    precio: "Cargando...",
    total_precio: "Cargando...",
  };
  isLoadingOperator = signal<boolean>(true);
  isLoading = signal<boolean>(false);
  isMobile = signal<boolean>(false);
  networkState = signal<DigitelNetworkState>("connecting");
  /** One-click Digitel activo solo cuando hay MSISDN detectado por HE. */
  private readonly useDigitelOneClick = signal(false);
  responseTry: any;
  tryandbuy: boolean = false;
  fechaMarcaje = new Date();
  userData: any = null;
  public phone = signal<string | null>("");
  public role = signal<string | null>("");
  orpetorsEnum = OperatorEnum;
  private readonly weglotLanguage = inject(WeglotLanguageService);
  readonly phoneLengthMessage = computed(() =>
    getSubscriberPhoneLengthMessage(this.weglotLanguage.contentLanguage())
  );
  paymentMethods = PAYMENT_METHODS_ALL;
  private detectionTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private digitelFlowInitialized = false;
  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private appComponent: AppComponent,
    private cdr: ChangeDetectorRef
  ) {
    this.token = localStorage.getItem("token");
    this.emailForm = this.fb.group({
      firstname: [null, [Validators.required, Validators.maxLength(40)]],
      phone: [null, [Validators.required, subscriberPhoneLengthValidator]],
      phoneCode: [
        this.operador == "digitel" ? "412" : "414",
        [Validators.required],
      ],
      lastname: ["", [Validators.required, Validators.maxLength(40)]],
    });
    this.route.paramMap.subscribe((params) => {
      this.operador = params.get("operator");
      if (this.operador) {
        this.loadOperatorDetail();
        this.emailForm
          .get("phoneCode")
          ?.setValue(this.operador == "digitel" ? "412" : "414");
        this.tryInitDigitelMobileFlow();
        if (!this.isDigitelMobileFlow()) {
          this.prefillPhoneFromUserData(this.userData?.phone || this.phone());
        }
      }
    });

    // Si el token está presente, consultamos la información del usuario
    if (this.token) {
      const userId = localStorage.getItem("userId");

      if (userId) {
        this.loadUserData();
        this.role.set(localStorage.getItem("role"));
        this.phone.set(localStorage.getItem("phone"));
      }
    }
    this.appComponent.tryAndBuy$.subscribe((tryAndBuy) => {
      this.responseTry = tryAndBuy;
      this.tryandbuy = tryAndBuy ? tryAndBuy.active : false;
      this.cdr.markForCheck();
    });
    this.onResize();
  }

  ngOnDestroy(): void {
    if (this.detectionTimeoutId) {
      clearTimeout(this.detectionTimeoutId);
    }
  }

  @HostListener("window:resize")
  onResize(): void {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
    this.tryInitDigitelMobileFlow();
    this.cdr.markForCheck();
  }

  private tryInitDigitelMobileFlow(): void {
    if (this.operador !== OperatorEnum.DIGITEL) {
      return;
    }
    if (this.digitelFlowInitialized) {
      return;
    }
    // Esperar a que onResize marque isMobile antes de decidir el flujo.
    if (!this.isMobile()) {
      return;
    }
    this.digitelFlowInitialized = true;

    if (!this.canUseDigitelOneClickEnvironment()) {
      this.enableNormalDigitelForm();
      return;
    }

    const msisdn = this.digitelNetworkService.resolveHeMsisdn(
      this.route.snapshot
    );
    if (msisdn) {
      this.activateDigitelOneClick(msisdn);
      return;
    }

    // Sin HE / captura fallida → formulario normal (no “1 clic” bloqueado)
    this.enableNormalDigitelForm();
  }

  /**
   * One-click Digitel: móvil + Digitel + navegador web + datos Digitel (no WiFi)
   * y con línea ya detectada por HE.
   */
  isDigitelMobileFlow(): boolean {
    return this.useDigitelOneClick();
  }

  private canUseDigitelOneClickEnvironment(): boolean {
    if (!this.isMobile() || this.operador !== OperatorEnum.DIGITEL) {
      return false;
    }
    if (typeof window === "undefined") {
      return false;
    }
    if (Capacitor.getPlatform() !== "web") {
      return false;
    }
    if (this.digitelNetworkService.isLikelyOnWifi()) {
      return false;
    }
    return true;
  }

  private activateDigitelOneClick(msisdn: string): void {
    this.useDigitelOneClick.set(true);
    this.emailForm.get("firstname")?.clearValidators();
    this.emailForm.get("lastname")?.clearValidators();
    this.emailForm.get("firstname")?.updateValueAndValidity();
    this.emailForm.get("lastname")?.updateValueAndValidity();
    this.applyDetectedLine(msisdn);
  }

  private enableNormalDigitelForm(): void {
    this.useDigitelOneClick.set(false);
    this.networkState.set("undetected");
    if (this.detectionTimeoutId) {
      clearTimeout(this.detectionTimeoutId);
      this.detectionTimeoutId = null;
    }
    this.emailForm
      .get("firstname")
      ?.setValidators([Validators.required, Validators.maxLength(40)]);
    this.emailForm
      .get("lastname")
      ?.setValidators([Validators.required, Validators.maxLength(40)]);
    this.emailForm.get("firstname")?.updateValueAndValidity();
    this.emailForm.get("lastname")?.updateValueAndValidity();
    if (!this.emailForm.get("phoneCode")?.value) {
      this.emailForm.patchValue({ phoneCode: "412" });
    }
    this.cdr.markForCheck();
  }

  get isSubscribeDisabled(): boolean {
    if (this.isLoading()) {
      return true;
    }
    if (this.isDigitelMobileFlow()) {
      return (
        this.networkState() !== "detected" ||
        !!this.emailForm.get("phone")?.invalid
      );
    }
    return this.emailForm.invalid;
  }

  get subscribeButtonLabel(): string {
    if (this.isDigitelMobileFlow()) {
      return "Suscríbete en 1 Clic";
    }
    return "Aceptar";
  }

  get displayPhoneCode(): string {
    const code = this.emailForm.get("phoneCode")?.value;
    return code ? `0${code}` : "--";
  }

  get displayPhoneNumber(): string {
    const phone = this.emailForm.get("phone")?.value;
    return phone || "--";
  }

  private applyDetectedLine(msisdn: string): void {
    const parsed = this.digitelNetworkService.parseVenezuelaPhone(msisdn);
    if (!parsed) {
      this.enableNormalDigitelForm();
      return;
    }
    if (this.detectionTimeoutId) {
      clearTimeout(this.detectionTimeoutId);
      this.detectionTimeoutId = null;
    }
    this.emailForm.patchValue({
      phoneCode: parsed.phoneCode,
      phone: parsed.phoneNumber,
    });
    localStorage.setItem("phone", parsed.fullPhone);
    this.phone.set(parsed.fullPhone);
    this.networkState.set("detected");
    this.cdr.markForCheck();
  }

  loadUserData() {
    this.authService.getUser()?.subscribe({
      next: (userData) => {
        this.userData = userData;

        // Cargar datos en el formulario
        if (userData) {
          // Cargar nombre y apellido
          this.emailForm.get("firstname")?.setValue(userData.firstname || "");
          this.emailForm.get("lastname")?.setValue(userData.lastname || "");
          if (this.isDigitelMobileFlow()) {
            const msisdn =
              this.digitelNetworkService.resolveHeMsisdn(this.route.snapshot) ||
              userData.phone;
            if (msisdn) {
              this.applyDetectedLine(
                this.digitelNetworkService.normalizeMsisdn(msisdn) ?? msisdn
              );
            }
          } else {
            this.prefillPhoneFromUserData(userData.phone);
          }
        }
      },
      error: (err) => {
        console.error("Error al obtener datos del usuario:", err);
        this.showSnackBar(
          this.ownMessage("userDataLoadError"),
          "snack-red snack-bottom notranslate"
        );
      },
    });
  }

  private prefillPhoneFromUserData(phoneRaw: string | null | undefined): void {
    if (!phoneRaw) return;
    const onlyDigits = String(phoneRaw).replace(/\D/g, "");
    if (!onlyDigits) return;

    let nationalNumber = onlyDigits;
    if (onlyDigits.startsWith("58") && onlyDigits.length >= 12) {
      nationalNumber = onlyDigits.slice(2);
    } else if (onlyDigits.startsWith("0") && onlyDigits.length >= 11) {
      nationalNumber = onlyDigits.slice(1);
    } else if (onlyDigits.length > 10) {
      nationalNumber = onlyDigits.slice(-10);
    }

    if (nationalNumber.length < 10) return;

    const phoneCode = nationalNumber.slice(0, 3);
    const phoneNumber = nationalNumber.slice(3, 10);

    const validCodes = this.getValidPhoneCodesByOperator();
    if (!validCodes.includes(phoneCode)) return;

    this.emailForm.patchValue({
      phoneCode,
      phone: phoneNumber,
    });

    const fullPhone = `58${phoneCode}${phoneNumber}`;
    localStorage.setItem("phone", fullPhone);
    this.phone.set(fullPhone);
  }

  private getValidPhoneCodesByOperator(): string[] {
    if (this.operador === OperatorEnum.DIGITEL) {
      return ["412", "422"];
    }

    if (this.operador === OperatorEnum.MOVISTAR) {
      return ["414", "424"];
    }

    return ["412", "422", "414", "424"];
  }

  loadOperatorDetail() {
    this.isLoadingOperator.set(true);
    this.authService.getOperatorDetail(this.operador).subscribe({
      next: (response) => {
        this.operadorData = response;
        this.isLoadingOperator.set(false);
      },
      error: (err) => {
        console.error("Error al obtener detalles del operador:", err);
        this.operadorData = {
          fechamarcaje: "No disponible",
          precio: "No disponible",
          total_precio: "No disponible",
        };
        this.isLoadingOperator.set(false);
        // this.showSnackBar('Error al cargar los datos del operador. Por favor, intente nuevamente.', 'snack-red snack-bottom');
      },
    });
  }

  openBottomSheet(): void {
    this._bottomSheet.open(this.modalInfo, {
      panelClass: "custom-bottom-sheet",
      hasBackdrop: true,
      disableClose: false,
    });
  }

  closeSheet(): void {
    this._bottomSheet.dismiss();
  }

  save() {
    if (this.isSubscribeDisabled) {
      if (!this.isDigitelMobileFlow()) {
        this.emailForm.markAllAsTouched();
      }
      return;
    }

    // Activar el estado de carga
    this.isLoading.set(true);

    const phoneCode = this.emailForm.get("phoneCode")?.value;
    const phone = this.emailForm.get("phone")?.value;

    const subscriptionData = {
      firstname: this.emailForm.get("firstname")?.value || "",
      lastname: this.emailForm.get("lastname")?.value || "",
      phone: "58" + phoneCode + phone,
    };

    // Llamar al endpoint de suscripción
    this.authService
      .userSubscription(this.operador, subscriptionData)
      .subscribe({
        next: (response: any) => {
          // Desactivar el estado de carga
          this.isLoading.set(false);
          const isDigitelFlow = this.operador === OperatorEnum.DIGITEL;

          // Digitel ahora responde con { success: true, message: ... }.
          // No se debe hacer auto login ni guardar token/usuario.
          if (isDigitelFlow) {
            if (response?.success === true) {
              sessionStorage.setItem(
                "subscriptionSuccessOperator",
                this.operador
              );
              this.router.navigate(["/premium/subscription-success"], {
                queryParams: { operator: this.operador },
              });
              return;
            }

            const providerMessage = response?.message;
            const message = providerMessage || this.ownMessage("smsNotSent");
            this.showSnackBar(
              message,
              providerMessage
                ? "snack-red snack-bottom"
                : "snack-red snack-bottom notranslate"
            );
            this.errMessage.set(message);
            return;
          }

          // Flujo actual (Movistar): guardar datos de sesión y continuar.
          localStorage.setItem("name", response?.firstname || "");
          localStorage.setItem("email", response?.email || "");
          this.roleService.role = response?.tier?.name;

          if (response?.id) {
            localStorage.setItem("userId", response.id.toString());
          }

          if (!this.token && response?.token) {
            localStorage.setItem("token", response.token);
          }

          sessionStorage.setItem("subscriptionSuccessOperator", this.operador);
          this.router.navigate(["/premium/subscription-success"], {
            queryParams: { operator: this.operador },
          });
        },
        error: (err) => {
          // Desactivar el estado de carga
          this.isLoading.set(false);
          this.authService.finalLoading();
          // Verificar si es un error 401 y mostrar el mensaje específico
          if (err.status === 401 && err.error && err.error.message) {
            this.showSnackBar(err.error.message, "snack-red snack-bottom");
            this.errMessage.set(err.error.message);
          } else {
            // Otro tipo de error
            const apiMessage = err?.error?.message;
            const errorMessage = apiMessage || this.ownMessage("genericError");
            this.showSnackBar(
              errorMessage,
              apiMessage
                ? "snack-red snack-bottom"
                : "snack-red snack-bottom notranslate"
            );
            this.errMessage.set(errorMessage);
          }
        },
      });
  }

  /** Own error text in the page language; it does not go through Weglot. */
  private ownMessage(key: OperatorMessageKey): string {
    return getOperatorMessage(key, this.weglotLanguage.contentLanguage());
  }

  // Método personalizado para mostrar SnackBar
  showSnackBar(message: string, panelClass: string) {
    // Configurar el snackbar con posicionamiento forzado en la parte inferior
    const config: MatSnackBarConfig = {
      duration: 5000,
      horizontalPosition: "center",
      verticalPosition: "bottom",
      panelClass: panelClass.split(" "), // Convertir la cadena con espacios en un array de clases
    };

    // Abrir el snackbar con la configuración especificada
    this._snackBar.open(message, "", config);
  }

  getTypeError(field: any, type: any) {
    return (
      this.emailForm.get(field)?.invalid &&
      this.emailForm.get(field)?.touched &&
      this.emailForm.get(field)?.hasError(type)
    );
  }

  isPhoneLengthErrorVisible(): boolean {
    return shouldShowPhoneLengthError(this.emailForm.get("phone"));
  }

  getInputError(field: any) {
    return (
      this.emailForm.get(field)?.invalid && this.emailForm.get(field)?.touched
    );
  }

  allowOnlyLetters(event: KeyboardEvent): boolean {
    const inputChar = event.key;

    // Verificar si la tecla presionada no es una letra (mayúscula o minúscula)
    const isLetter = /^[a-zA-ZñÑáéíóúÁÉÍÓÚ\s]+$/.test(inputChar);

    if (!isLetter && event.key !== "Backspace") {
      // Si no es letra y no es la tecla de retroceso
      event.preventDefault(); // Evitar que se escriba
      return false;
    }
    return true;
  }

  allowOnlyNumbers(event: KeyboardEvent): boolean {
    const inputChar = event.key;

    // Permitir teclas de navegación y control
    const allowedKeys = [
      "Backspace",
      "Delete",
      "ArrowLeft",
      "ArrowRight",
      "Tab",
      "Home",
      "End",
    ];
    if (allowedKeys.includes(inputChar)) {
      return true;
    }

    // Permitir números del 0 al 9
    const isNumber = /^[0-9]$/.test(inputChar);

    if (!isNumber) {
      event.preventDefault();
      return false;
    }

    // Obtener el input actual
    const input = event.target as HTMLInputElement;
    const currentValue = input.value;
    const selectionStart = input.selectionStart;
    const selectionEnd = input.selectionEnd;

    // Verificar si excede el máximo de 7 caracteres
    if (currentValue.length >= 7 && selectionStart === selectionEnd) {
      event.preventDefault();
      return false;
    }

    return true;
  }

  limitInputLength(event: any) {
    const maxLength = 40;
    const inputField = event.target;

    if (inputField.value.length > maxLength) {
      inputField.value = inputField.value.slice(0, maxLength);
    }
  }

  limitPhoneLength(event: any) {
    const maxLength = 7;
    const inputField = event.target;

    // Elimina cualquier carácter que no sea número
    inputField.value = inputField.value.replace(/\D/g, "");

    // Limita la longitud a 7 caracteres
    if (inputField.value.length > maxLength) {
      inputField.value = inputField.value.slice(0, maxLength);
    }

    // Actualiza el valor en el formulario
    this.emailForm.get("phone")?.setValue(inputField.value);
  }

  getLogoOperator() {
    return this.paymentMethods.find((method) => method.id === this.operador)
      ?.logoOperator;
  }
}
