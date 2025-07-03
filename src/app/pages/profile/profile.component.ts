import { Component, CUSTOM_ELEMENTS_SCHEMA, inject, OnInit, ViewChild } from '@angular/core';
import { ProfileAvatarComponent } from './components/profile-avatar/profile-avatar.component';
import { AuthService } from '@shared/services/auth.service';
import { UserServiceService } from '@shared/services/userService.service';
import { UserAuth } from '@shared/interfaces/user-request.interface';
import { User } from '@shared/interfaces/user-request.interface';
import { ProfileFormComponent } from './components/profile-form/profile-form.component';
import { Observable } from 'rxjs';
import { AsyncPipe } from '@angular/common';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    ProfileAvatarComponent,
    ProfileFormComponent,
    AsyncPipe
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export default class ProfileComponent implements OnInit {
  @ViewChild(ProfileAvatarComponent) profileAvatar!: ProfileAvatarComponent;
  
  private userService = inject(UserServiceService);
  userId = localStorage.getItem('userId') ?? '0';
  userAuth!: UserAuth;
  user$!: Observable<UserAuth>;
  selectedAvatarFile: File | null = null;

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile() {
    this.user$ = this.userService.getUsersById(Number(this.userId));
    this.selectedAvatarFile = null;
    
    if (this.profileAvatar) {
      this.profileAvatar.resetAvatar();
    }
  }

  onAvatarFileSelected(file: File | null) {
    this.selectedAvatarFile = file;
    console.log('Archivo de avatar seleccionado:', file?.name);
  }
}
