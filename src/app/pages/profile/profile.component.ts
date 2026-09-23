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
import {
  StripePayment,
  UserAuth,
} from "@shared/interfaces/user-request.interface";
import { ProfileFormComponent } from "./components/profile-form/profile-form.component";
import { Observable, take } from "rxjs";
import { AsyncPipe, CommonModule } from "@angular/common";
import {
  MatChipSelectionChange,
  MatChipsModule,
} from "@angular/material/chips";
import { SubscriptionStatusComponent } from "./components/subscription-status/subscription-status.component";
import { MatProgressSpinner } from "@angular/material/progress-spinner";
import { ProfileProgressComponent } from "./components/profile-progress/profile-progress.component";
import { AuthService } from "@shared/services/auth.service";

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
  private route = inject(ActivatedRoute);
  private authService = inject(AuthService);

  userId = localStorage.getItem("userId") ?? "0";
  user$!: Observable<{ user: UserAuth; stripePayment: StripePayment }>;
  selectedAvatarFile: File | null = null;

  items = [
    { id: 1, label: "Datos personales" },
    { id: 2, label: "Suscripción" },
    { id: 3, label: "Tu progreso" },
  ];

  chipSelected = this.items[0];

  ngOnInit(): void {
    this.loadProfile();
    this.checkQueryParams();
    this.refreshUserDataInBackground();
  }

  private refreshUserDataInBackground(): void {
    const userInfo$ = this.authService.getUserInfo();
    if (!userInfo$) return;

    userInfo$.pipe(take(1)).subscribe({
      next: () => {
        this.loadProfile();
      },
      error: () => {},
    });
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
