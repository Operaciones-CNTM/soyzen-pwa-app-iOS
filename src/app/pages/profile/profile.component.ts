import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  inject,
  OnInit,
  ViewChild,
} from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { ProfileAvatarComponent } from "./components/profile-avatar/profile-avatar.component";
import { UserServiceService } from "@shared/services/userService.service";
import { CountriesService, Country } from "@shared/services/countries.service";
import {
  StripePayment,
  UserAuth,
} from "@shared/interfaces/user-request.interface";
import { ProfileFormComponent } from "./components/profile-form/profile-form.component";
import { Observable } from "rxjs";
import { AsyncPipe, CommonModule } from "@angular/common";
import {
  MatChipSelectionChange,
  MatChipsModule,
} from "@angular/material/chips";
import { SubscriptionStatusComponent } from "./components/subscription-status/subscription-status.component";
import { MatProgressSpinner } from "@angular/material/progress-spinner";
import { ProfileProgressComponent } from "./components/profile-progress/profile-progress.component";

@Component({
  selector: "app-profile",
  standalone: true,
  imports: [
    CommonModule,
    ProfileAvatarComponent,
    ProfileFormComponent,
    SubscriptionStatusComponent,
    ProfileProgressComponent,
    AsyncPipe,
    MatChipsModule,
    MatProgressSpinner,
  ],
  templateUrl: "./profile.component.html",
  styleUrl: "./profile.component.scss",
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export default class ProfileComponent implements OnInit {
  @ViewChild(ProfileAvatarComponent) profileAvatar!: ProfileAvatarComponent;

  private userService = inject(UserServiceService);
  private countriesService = inject(CountriesService);
  private route = inject(ActivatedRoute);

  userId = localStorage.getItem("userId") ?? "0";
  user$!: Observable<{ user: UserAuth; stripePayment: StripePayment }>;
  countries$!: Observable<Country[]>;
  selectedAvatarFile: File | null = null;

  items = [
    { id: 1, label: "Datos Personales" },
    { id: 2, label: "Suscripción" },
    { id: 3, label: "Progreso" },
  ];

  chipSelected = this.items[0];

  ngOnInit(): void {
    this.loadProfile();
    this.loadCountries();
    this.checkQueryParams();
  }

  checkQueryParams() {
    this.route.queryParams.subscribe((params) => {
      const tab = params["tab"];
      if (tab) {
        if (tab === "progreso") {
          this.chipSelected = this.items[2];
        } else if (tab === "datos") {
          this.chipSelected = this.items[0];
        } else if (tab === "suscripcion") {
          this.chipSelected = this.items[1];
        } else if (!isNaN(Number(tab))) {
          const index = Number(tab) - 1;
          if (this.items[index]) {
            this.chipSelected = this.items[index];
          }
        }
      }
    });
  }

  loadProfile() {
    this.user$ = this.userService.getUserWithPayment(Number(this.userId));

    this.selectedAvatarFile = null;

    if (this.profileAvatar) {
      this.profileAvatar.resetAvatar();
    }
  }

  loadCountries() {
    this.countries$ = this.countriesService.getCountriesSorted();
  }

  /**
   * Get countries data for use in child components
   * @returns Observable<Country[]>
   */
  getCountries(): Observable<Country[]> {
    return this.countriesService.getCountries();
  }

  onAvatarFileSelected(file: File | null) {
    this.selectedAvatarFile = file;
  }

  onChipSelectionChange(event: MatChipSelectionChange): void {
    if (event.selected) {
      this.chipSelected =
        this.items.find((item) => item.id === event.source.value) ||
        this.items[0];
    }
  }

  onTabClick(itemId: number): void {
    this.chipSelected =
      this.items.find((item) => item.id === itemId) || this.items[0];
  }

  getFullName(user: UserAuth): string {
    return [user?.firstname, user?.lastname].filter(Boolean).join(" ");
  }
}
