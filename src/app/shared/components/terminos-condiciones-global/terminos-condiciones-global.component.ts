import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule } from '@angular/material/dialog';
import { MatBottomSheetRef } from '@angular/material/bottom-sheet';

@Component({
  selector: 'app-terminos-condiciones-global',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule
  ],
  templateUrl: './terminos-condiciones-global.component.html',
  styleUrls: ['./terminos-condiciones-global.component.scss']
})
export class TerminosCondicionesGlobalComponent {
  private bottomSheetRef = inject(MatBottomSheetRef<TerminosCondicionesGlobalComponent>);
  
  close(): void {
    this.bottomSheetRef.dismiss();
  }
} 