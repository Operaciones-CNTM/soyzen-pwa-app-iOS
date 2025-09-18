import { Component, inject, OnInit, ViewChild } from "@angular/core";
import { ProfileAvatarComponent } from "./components/profile-avatar/profile-avatar.component";
import { UserServiceService } from "@shared/services/userService.service";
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

@Component({
  selector: "app-profile",
  standalone: true,
  imports: [
    CommonModule,
    ProfileAvatarComponent,
    ProfileFormComponent,
    SubscriptionStatusComponent,
    AsyncPipe,
    MatChipsModule,
  ],
  templateUrl: "./profile.component.html",
  styleUrl: "./profile.component.scss",
})
export default class ProfileComponent implements OnInit {
  @ViewChild(ProfileAvatarComponent) profileAvatar!: ProfileAvatarComponent;

  private userService = inject(UserServiceService);
  userId = localStorage.getItem("userId") ?? "0";
  user$!: Observable<{ user: UserAuth; stripePayment: StripePayment }>;
  selectedAvatarFile: File | null = null;

  items = [
    { id: 1, label: "Datos Personales" },
    { id: 2, label: "Suscripción" },
  ];

  chipSelected = this.items[0];

  ngOnInit(): void {
    this.loadProfile();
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
}
