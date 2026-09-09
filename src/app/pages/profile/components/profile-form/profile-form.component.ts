import {
  Component,
  OnInit,
  effect,
  inject,
  signal,
  input,
  output,
} from "@angular/core";
import { AsyncPipe, CommonModule } from "@angular/common";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatIconModule } from "@angular/material/icon";
import { MatRadioModule } from "@angular/material/radio";
import { MatSelectModule } from "@angular/material/select";
import { UserAuth } from "@shared/interfaces/user-request.interface";
import { OnlyNumberDirective } from "@shared/directives/only-number.directive";
import { UserServiceService } from "@shared/services/userService.service";
import { CountriesService, Country } from "@shared/services/countries.service";
import { LocationService } from "@shared/services/location.service";
import { SnackbarService } from "@shared/services/snackbar.service";
import { Observable, firstValueFrom } from "rxjs";
import {
  DateAdapter,
  MAT_DATE_FORMATS,
  MAT_DATE_LOCALE,
  MatNativeDateModule,
} from "@angular/material/core";
import { MatDatepickerModule } from "@angular/material/datepicker";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import utc from "dayjs/plugin/utc";
import {
  CustomDateAdapter,
  MY_DATE_FORMATS,
} from "@shared/customs/custom-date.adapter";
import { PERU, VENEZUELA } from "@shared/constants/countries.const";
import { AuthService } from "@shared/services/auth.service";
import { HttpErrorResponse } from "@angular/common/http";
import { DeleteAccountCardComponent } from "../delete-account-card/delete-account-card.component";

// Inicializar los plugins de dayjs
dayjs.extend(customParseFormat);
dayjs.extend(utc);

@Component({
  selector: "app-profile-form",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatRadioModule,
    MatSelectModule,
    OnlyNumberDirective,
    MatDatepickerModule,
    MatNativeDateModule,
    AsyncPipe,
    DeleteAccountCardComponent,
  ],
  providers: [
    {
      provide: DateAdapter,
      useClass: CustomDateAdapter,
      deps: [MAT_DATE_LOCALE],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_DATE_FORMATS },
    { provide: MAT_DATE_LOCALE, useValue: "es-ES" },
  ],
  templateUrl: "./profile-form.component.html",
  styleUrl: "./profile-form.component.scss",
})
export class ProfileFormComponent implements OnInit {
  userData = input.required<{ user: UserAuth; stripePayment: unknown }>();
  avatarFile = input<File | null>(null);
  loadProfile = output<void>();
  private formBuilder = inject(FormBuilder);

  constructor() {
    effect(
      () => {
        const user = this.userData();
        if (user) {
          this.loadProfileData();
        }
      },
      { allowSignalWrites: true },
    );

    effect(
      () => {
        this.avatarFile();
        this.checkFormChanges();
      },
      { allowSignalWrites: true },
    );
  }
  private phonePrefix = "";
  private phoneNumber = "";
  private userService = inject(UserServiceService);
  private authService = inject(AuthService);
  private countriesService = inject(CountriesService);
  private locationService = inject(LocationService);
  private snackbarService = inject(SnackbarService);

  // Propiedades para el selector de país
  public countries$!: Observable<Country[]>;
  public selectedCountry = signal<string>("VE"); // Using ISO2 codes now
  public selectedCountryData = signal<Country | null>(null);
  public codePhoneList = signal<{ code: string; value: string }[]>([]);
  isSaving = signal<boolean>(false);

  // Fecha máxima seleccionable (hoy)
  maxDate: Date = new Date();

  profileForm = this.formBuilder.group({
    firstname: [
      "",
      [Validators.required, Validators.minLength(2), Validators.maxLength(40)],
    ],
    lastname: [
      "",
      [Validators.required, Validators.minLength(2), Validators.maxLength(40)],
    ],
    email: [
      "",
      [
        Validators.email,
        Validators.pattern("^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$"),
      ],
    ],
    country: [VENEZUELA.code],
    phonePrefix: [""],
    phone: [""],
    birthdate: [new Date()],
    gender: [""],
  });

  isGuestEmail = false;
  public hasFormChanges = signal<boolean>(false);

  ngOnInit() {
    this.profileForm.valueChanges.subscribe(() => {
      this.checkFormChanges();
    });

    // Cargar países desde el servicio
    this.countries$ = this.countriesService.getCountriesSorted();

    // Inicializar país por defecto
    this.loadDefaultCountry();

    // Inicializar códigos de teléfono
    this.updatePhoneCodes();
  }

  private loadProfileData() {
    if (!this.userData()) return;

    // Detectar país basado en el número de teléfono
    this.detectCountryFromPhone();

    // Extraemos los datos del teléfono
    this.extractPhoneData();

    // Formatear la fecha usando dayjs
    let birthdate = null;
    if (this.userData().user.birthdate) {
      // Convertir la fecha a un objeto Date para el datepicker
      // Usar la fecha sin modificar la zona horaria
      const parts = this.userData().user.birthdate.split("T")[0].split("-");
      const date = new Date(
        parseInt(parts[0]),
        parseInt(parts[1]) - 1,
        parseInt(parts[2]),
      );
      birthdate = date;
    }

    // Actualizamos el formulario con todos los valores
    this.profileForm.patchValue(
      {
        firstname:
          this.validateMaxLength(this.userData().user.firstname, 40) || "",
        lastname:
          this.validateMaxLength(this.userData().user.lastname, 40) || "",
        email: this.userData().user.email || "",
        country: this.selectedCountry(),
        phonePrefix: this.phonePrefix || "412",
        phone: this.phoneNumber || "",
        birthdate: birthdate,
        gender: this.userData().user.gender || "",
      },
      { emitEvent: false },
    );
    // Aplicamos las restricciones después de cargar los datos
    this.checkEmailRestrictions();

    // Reseteamos el estado del formulario
    this.profileForm.markAsPristine();
    this.hasFormChanges.set(false);
  }

  private checkEmailRestrictions() {
    const email = this.profileForm.get("email")?.value;
    this.isGuestEmail = email?.includes("@soyzenguest.") || false;

    if (email && !this.isGuestEmail) {
      this.profileForm.get("email")?.disable();
    } else {
      this.profileForm.get("email")?.enable();
    }

    if (this.userData().user.phone && this.authService.isSubscribed()) {
      this.profileForm.get("country")?.disable();
      this.profileForm.get("phonePrefix")?.disable();
      this.profileForm.get("phone")?.disable();
    }
  }

  clearField(fieldName: string) {
    if (
      (fieldName === "email" && !this.isGuestEmail) ||
      (fieldName.includes("phone") && this.userData().user.phone) ||
      (fieldName === "country" && this.userData().user.phone)
    ) {
      return;
    }
    this.profileForm.get(fieldName)?.setValue("");

    // Si es el campo de fecha, actualizar el estado del formulario
    if (fieldName === "birthdate") {
      this.hasFormChanges.set(true);
    }
  }

  onLogout(): void {
    this.authService.logout();
  }

  allowOnlyLetters(event: KeyboardEvent, maxLength = 40) {
    const input = event.target as HTMLInputElement;
    const pattern = /[a-zA-Z\s]/;
    const inputChar = String.fromCharCode(event.charCode);

    if (!pattern.test(inputChar) || input.value.length >= maxLength) {
      event.preventDefault();
    }
  }

  async onSubmit() {
    if (this.isSaving()) return;

    if (this.profileForm.valid) {
      this.isSaving.set(true);
      try {
        const birthDateStr = this.profileForm.get("birthdate")?.value;
        let birthdate = "";

        if (birthDateStr) {
          // Convertir de DD/MM/YYYY a YYYY-MM-DD usando dayjs
          birthdate = dayjs(birthDateStr).format("YYYY-MM-DD");
        }

        const updateData: Partial<UserAuth> = {
          firstname:
            this.profileForm.value.firstname || this.userData().user.firstname,
          lastname:
            this.profileForm.value.lastname || this.userData().user.lastname,
          birthdate: birthdate || this.userData().user.birthdate,
          gender: this.profileForm.value.gender || this.userData().user.gender,
        };

        if (this.profileForm.get("email")?.enabled) {
          updateData.email =
            this.profileForm.value.email || this.userData().user.email;
        }

        if (this.profileForm.get("phone")?.enabled) {
          updateData.phone = this.buildPhoneNumber();
        }

        // Crear array de promesas para ejecutar en paralelo
        const promises: Promise<unknown>[] = [];

        // Agregar promesa de actualización de datos si hay cambios
        if (this.hasFormChanges()) {
          promises.push(
            firstValueFrom(
              this.userService.updateUser(this.userData().user.id, updateData),
            )
              .then((response) => {
                if (response) {
                  this.userData().user = response;
                  this.authService.syncUserProfileState(response);
                  this.snackbarService.success(
                    "Perfil actualizado exitosamente.",
                  );
                }
              })
              .catch((error) => {
                console.error("Error al actualizar los datos:", error);
                this.handleError(error);
              }),
          );
        }

        // Agregar promesa de actualización de imagen si hay archivo
        const currentAvatar = this.avatarFile();
        if (this.hasFormChanges() && currentAvatar) {
          promises.push(
            firstValueFrom(
              this.userService.updateUserWithImage(
                this.userData().user.id,
                {}, // Enviar objeto vacío ya que solo actualizamos la imagen
                currentAvatar,
              ),
            )
              .then((response) => {
                if (response) {
                  this.userData().user = response;
                  this.authService.syncUserProfileState(response);
                  this.snackbarService.success(
                    "Imagen actualizada correctamente",
                  );
                }
              })
              .catch((error) => {
                console.error("Error al actualizar la imagen:", error);
                this.handleError(error);
              }),
          );
        }

        // Ejecutar todas las promesas en paralelo
        if (promises.length > 0) {
          await Promise.all(promises);
          this.loadProfile.emit();
          // Resetear el estado del formulario
          this.hasFormChanges.set(false);
        }
      } catch (error) {
        console.error("Error inesperado al actualizar el perfil:", error);
        this.snackbarService.error("Error inesperado al actualizar el perfil");
      } finally {
        this.isSaving.set(false);
      }
    }
  }

  private buildPhoneNumber(): string | undefined {
    const phonePrefix = this.profileForm.value.phonePrefix;
    const phone = this.profileForm.value.phone;
    const defaultPhone = this.userData().user.phone;

    if (!phone) {
      return defaultPhone;
    }

    const countryValue = this.selectedCountry();

    if (countryValue === VENEZUELA.code) {
      // Venezuela: prefijo del país + código + número
      return phonePrefix
        ? `${this.getCountryPrefix()}${phonePrefix}${phone}`
        : defaultPhone;
    } else if (countryValue === PERU.code) {
      // Perú: prefijo del país + número (sin código)
      return `${this.getCountryPrefix()}${phone}`;
    }

    return defaultPhone;
  }

  private extractPhoneData() {
    if (this.userData()?.user.phone) {
      const fullPhone = this.userData().user.phone;

      if (fullPhone.startsWith(VENEZUELA.prefixNumber)) {
        // Venezuela: 58 + código (3 dígitos) + número (7 dígitos)
        const phoneWithoutCountry = fullPhone.substring(2);
        if (phoneWithoutCountry.length >= 4) {
          this.phonePrefix = phoneWithoutCountry.substring(0, 3);
          this.phoneNumber = phoneWithoutCountry.substring(3);
        }
      } else if (fullPhone.startsWith(PERU.prefixNumber)) {
        // Perú: 51 + número (9 dígitos)
        this.phonePrefix = "";
        this.phoneNumber = fullPhone.substring(2);
      } else {
        // Si no se puede detectar el país, intentar extraer como Venezuela
        const phoneWithoutCountry = fullPhone.startsWith("0")
          ? fullPhone.substring(1)
          : fullPhone;
        if (phoneWithoutCountry.length >= 4) {
          this.phonePrefix = phoneWithoutCountry.substring(0, 3);
          this.phoneNumber = phoneWithoutCountry.substring(3);
        }
      }
    }
  }

  private checkFormChanges() {
    if (!this.userData()) return;

    const currentValues = this.profileForm.value;
    const originalValues = {
      firstname: this.userData().user.firstname || "",
      lastname: this.userData().user.lastname || "",
      email: this.userData().user.email || "",
      country: this.selectedCountry(),
      phonePrefix: this.phonePrefix || "412",
      phone: this.phoneNumber || "",
      birthdate: this.userData().user.birthdate
        ? dayjs(this.userData().user.birthdate).format("DD/MM/YYYY")
        : "",
      gender: this.userData().user.gender || "",
    };

    const hasFormChanges = Object.keys(currentValues).some((key) => {
      return (
        currentValues[key as keyof typeof currentValues] !==
        originalValues[key as keyof typeof originalValues]
      );
    });

    // También considerar si hay un archivo de avatar seleccionado
    const hasAvatarChange = this.avatarFile() !== null;

    this.hasFormChanges.set(hasFormChanges || hasAvatarChange);
  }

  private validateMaxLength(
    value: string | null | undefined,
    maxLength: number,
  ): string {
    if (!value) return "";
    return value.slice(0, maxLength);
  }

  // Agregar getter para facilitar la validación en el template
  get emailControl() {
    return this.profileForm.get("email");
  }

  // Agregar método para obtener mensaje de error
  getEmailErrorMessage(): string {
    if (this.emailControl?.hasError("required")) {
      return "El correo electrónico es requerido";
    }
    if (
      this.emailControl?.hasError("email") ||
      this.emailControl?.hasError("pattern")
    ) {
      return "Formato de correo electrónico inválido";
    }
    return "";
  }

  // Reemplazar el método onDateChange por onDateSelected
  onDateSelected() {
    const dateValue = this.profileForm.get("birthdate")?.value;
    if (dateValue) {
      // Si es un objeto Date, formatearlo como string
      if (Object.prototype.toString.call(dateValue) === "[object Date]") {
        const formattedDate = dayjs(dateValue).toDate();
        this.profileForm.patchValue(
          {
            birthdate: formattedDate,
          },
          { emitEvent: false },
        );
      }

      this.hasFormChanges.set(true);
    }
  }

  // Métodos para manejar el país y códigos de teléfono
  onCountryChange(countryIso2: string) {
    this.selectedCountry.set(countryIso2);
    this.loadCountryData(countryIso2);
    this.updatePhoneCodes();
    this.updateFormValidations();
    this.hasFormChanges.set(true);
  }

  private loadDefaultCountry() {
    if (!this.userData()?.user.phone) {
      this.detectUserCountry();
    } else {
      this.detectCountryFromPhone();
    }
  }

  private detectUserCountry() {
    if (this.locationService.isGeoLocationEnabled) {
      this.locationService.checkLocation().subscribe({
        next: (locationData) => {
          // Buscar el país detectado en nuestro servicio
          this.countriesService
            .getCountryByIso2(locationData.countryCode)
            .subscribe((country) => {
              if (country) {
                this.selectedCountry.set(country.iso2);
                this.selectedCountryData.set(country);
                this.updatePhoneCodes();
                this.updateFormValidations();

                // Actualizar el form con el país detectado
                this.profileForm.patchValue(
                  {
                    country: country.iso2,
                  },
                  { emitEvent: false },
                );
              } else {
                this.setDefaultCountry();
              }
            });
        },
        error: () => {
          this.setDefaultCountry();
        },
      });
    } else {
      this.setDefaultCountry();
    }
  }

  private setDefaultCountry() {
    // Usar Venezuela como país por defecto
    this.countriesService
      .getCountryByIso2(VENEZUELA.code)
      .subscribe((country) => {
        if (country) {
          this.selectedCountry.set(country.iso2);
          this.selectedCountryData.set(country);
          this.updatePhoneCodes();
          this.updateFormValidations();
        }
      });
  }

  private detectCountryFromPhone() {
    const fullPhone = this.userData()?.user?.phone;
    const phonePrefix = fullPhone?.slice(0, 2);
    switch (phonePrefix) {
      case PERU.prefixNumber:
        this.selectedCountry.set(PERU.code);
        this.loadCountryData(PERU.code);
        break;
      /*case VENEZUELA.prefixNumber:
        this.selectedCountry.set(VENEZUELA.code);
        this.loadCountryData(VENEZUELA.code);
        break;*/
      default:
        this.selectedCountry.set(VENEZUELA.code);
        this.loadCountryData(VENEZUELA.code);
        break;
    }
  }

  private loadCountryData(iso2: string) {
    this.countriesService.getCountryByIso2(iso2).subscribe((country) => {
      if (country) {
        this.selectedCountryData.set(country);
      }
    });
  }

  private updatePhoneCodes() {
    const countryIso2 = this.selectedCountry();

    if (countryIso2 === VENEZUELA.code) {
      this.codePhoneList.set([
        { code: "0412", value: "412" },
        { code: "0422", value: "422" },
        { code: "0414", value: "414" },
        { code: "0424", value: "424" },
      ]);
    } else if (countryIso2 === PERU.code) {
      // Perú no necesita códigos adicionales
      this.codePhoneList.set([]);
    } else {
      // Otros países no necesitan códigos adicionales por ahora
      this.codePhoneList.set([]);
    }
  }

  private updateFormValidations() {
    const countryIso2 = this.selectedCountry();
    const phoneControl = this.profileForm.get("phone");
    const codeControl = this.profileForm.get("phonePrefix");

    if (countryIso2 === VENEZUELA.code) {
      // Venezuela: requiere código y teléfono de 7 dígitos
      codeControl?.setValidators([Validators.required]);
      phoneControl?.setValidators([
        Validators.required,
        Validators.minLength(7),
      ]);
    } else if (countryIso2 === PERU.code) {
      // Perú: solo teléfono de 9 dígitos, sin código
      codeControl?.clearValidators();
      phoneControl?.setValidators([
        Validators.required,
        Validators.minLength(9),
      ]);
    } else {
      // Otros países: validación genérica
      codeControl?.clearValidators();
      phoneControl?.setValidators([
        Validators.required,
        Validators.minLength(8),
      ]);
    }

    codeControl?.updateValueAndValidity();
    phoneControl?.updateValueAndValidity();
  }

  getSelectedCountryFlag(): string {
    const country = this.selectedCountryData();
    return (
      country?.flag || this.countriesService.getFlagUrlByIso2(VENEZUELA.code)
    );
  }

  getSelectedCountryName(): string {
    const country = this.selectedCountryData();
    return country?.name || VENEZUELA.name;
  }

  getSelectedCountryPrefix(): string {
    const country = this.selectedCountryData();
    return country?.phoneCode || VENEZUELA.prefix;
  }

  getCountryPrefix(): string {
    const country = this.selectedCountryData();
    if (country) {
      return country.phoneCode.replace("+", "");
    }
    return this.selectedCountry() === VENEZUELA.code
      ? VENEZUELA.prefixNumber
      : PERU.prefixNumber;
  }

  /**
   * Maneja los errores ocurridos durante la actualización de una opción de menú.
   * @param error Error ocurrido
   * @param menu Datos de la opción de menú que causó el error
   */
  private handleError(error: HttpErrorResponse): void {
    const fullName = [
      this.userData()?.user?.firstname,
      this.userData()?.user?.lastname,
    ]
      .filter(Boolean)
      .join(" ");
    let message = `Error actualizando el perfil del usuario ${fullName}`;

    if (error?.error?.statusCode === 409) {
      message = error?.error.message;
    }

    this.snackbarService.error(message);
  }
}
