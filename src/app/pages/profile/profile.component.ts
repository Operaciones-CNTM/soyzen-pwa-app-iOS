import { Component, CUSTOM_ELEMENTS_SCHEMA, inject, OnInit } from '@angular/core';
import { ProfileAvatarComponent } from './components/profile-avatar/profile-avatar.component';
import { AuthService } from '@shared/services/auth.service';
import { UserServiceService } from '@shared/services/userService.service';
import { UserAuth } from '@shared/interfaces/user-request.interface';
import { User } from '@shared/interfaces/user-request.interface';
import { ProfileFormComponent } from './components/profile-form/profile-form.component';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    ProfileAvatarComponent,
    ProfileFormComponent
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export default class ProfileComponent implements OnInit{
  private userService = inject(UserServiceService);
  userId = localStorage.getItem('userId') ?? 0;
  user: UserAuth = {
    id: 0,
    name: '',
    email: '',
    phone: '',
    image: '',
    active: false,
    resetToken: null,
    resetTokenExpiration: null,
    created_at: new Date(),
    updated_at: new Date(),
    tier: {
      id: 0,
      name: '',
      description: '',
      created_at: new Date(),
      updated_at: new Date()
    },
    roles: [],
    token: '',
    programSlug: '',
    firstname: '',
    lastname: '',
    birthdate: '',
    gender: ''
  };
  ngOnInit(): void {
    this.userService.getUsersById(Number(this.userId)).subscribe({
      next: (user) => {
        console.log(user);
        this.user = user;
      },
      error: (error) => {
        console.log(error);
      }
    });
  }

}
