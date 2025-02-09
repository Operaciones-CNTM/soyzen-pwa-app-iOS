import { Component, CUSTOM_ELEMENTS_SCHEMA, inject, OnInit } from '@angular/core';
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
  private userService = inject(UserServiceService);
  userId = localStorage.getItem('userId') ?? '0';
  userAuth!: UserAuth;
  user$!: Observable<UserAuth>;

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile() {
    this.user$ = this.userService.getUsersById(Number(this.userId));
  }
  
  
}
