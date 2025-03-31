import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-baja-digitel',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, HttpClientModule],
  templateUrl: './baja-digitel.component.html',
  styleUrls: ['./baja-digitel.component.scss']
})
export class BajaDigitelComponent {
  
  constructor() { }

} 