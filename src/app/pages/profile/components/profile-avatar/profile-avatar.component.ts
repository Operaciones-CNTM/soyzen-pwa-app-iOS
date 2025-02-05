import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-profile-avatar',
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterModule],
  templateUrl: './profile-avatar.component.html',
  styleUrl: './profile-avatar.component.scss'
})
export class ProfileAvatarComponent {
  @Input() name: string = '';
  @Input() avatarUrl: string = '/assets/images/avatar-default.svg';

  getAvatarUrl(): string {
    return this.avatarUrl || '/assets/images/avatar-default.svg';
  }
}
