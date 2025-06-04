import { Component, Input, ElementRef, ViewChild, ChangeDetectorRef, OnInit, OnChanges, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import { UserServiceService } from '@shared/services/userService.service';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

@Component({
  selector: 'app-profile-avatar',
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterModule, MatSnackBarModule],
  templateUrl: './profile-avatar.component.html',
  styleUrl: './profile-avatar.component.scss'
})
export class ProfileAvatarComponent implements OnInit, OnChanges {
  @Input() name: string = '';
  @Input() avatarUrl: string = '/assets/images/avatar-default.svg';
  @Input() userId: number | null = null;
  @Output() avatarUpdated = new EventEmitter<void>();
  @ViewChild('avatarFileInput') private _avatarFileInput!: ElementRef;
  
  avatarFile: any = null;
  currentAvatarUrl: string = '/assets/images/avatar-default.svg';

  private userService = inject(UserServiceService);
  private snackBar = inject(MatSnackBar);

  constructor(
    private sanitizer: DomSanitizer,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.currentAvatarUrl = this.avatarUrl || '/assets/images/avatar-default.svg';
  }

  ngOnChanges() {
    if (!this.avatarFile) {
      this.currentAvatarUrl = this.avatarUrl || '/assets/images/avatar-default.svg';
    }
  }

  getAvatarUrl(): string {
    return this.currentAvatarUrl;
  }

  uploadAvatar(fileList: FileList | null): void {
    // Return if canceled or null
    if (!fileList || !fileList.length) {
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/png'];
    const file = fileList[0];

    // Return if the file is not allowed
    if (!allowedTypes.includes(file.type)) {
      console.warn('Tipo de archivo no permitido. Solo se permiten JPEG y PNG.');
      this.snackBar.open('Solo se permiten archivos JPEG y PNG', 'Cerrar', {
        duration: 3000,
        horizontalPosition: 'center',
        verticalPosition: 'top',
      });
      return;
    }

    console.log('Cargando nueva imagen...'); // Debug

    // Upload the avatar
    const reader = new FileReader();
    
    reader.onload = (e: any) => {
      // Actualizar directamente la URL actual
      this.currentAvatarUrl = e.target.result;
      
      // Guardar la información del archivo
      this.avatarFile = { 
        file, 
        render: e.target.result,
        url: this.sanitizer.bypassSecurityTrustUrl(window.URL.createObjectURL(file))
      };
      
      console.log('Imagen actualizada:', this.currentAvatarUrl); // Debug
      
      // Forzar detección de cambios
      this.cdr.detectChanges();

      // Actualizar avatar automáticamente si tenemos userId
      if (this.userId) {
        this.updateAvatarInServer();
      }
    };
    
    reader.readAsDataURL(file);
  }

  private async updateAvatarInServer(): Promise<void> {
    if (!this.avatarFile?.file || !this.userId) {
      return;
    }

    try {
      console.log('Actualizando avatar en servidor...');
      
      const response = await this.userService.updateUserWithImage(
        this.userId, 
        {}, // Sin datos adicionales, solo la imagen
        this.avatarFile.file
      ).toPromise();

      if (response) {
        this.snackBar.open('Avatar actualizado exitosamente', 'Cerrar', {
          duration: 3000,
          horizontalPosition: 'center',
          verticalPosition: 'top',
        });
        
        // Emitir evento para actualizar el perfil
        this.avatarUpdated.emit();
      }
    } catch (error) {
      console.error('Error al actualizar avatar:', error);
      this.snackBar.open('Error al actualizar avatar', 'Cerrar', {
        duration: 3000,
        horizontalPosition: 'center',
        verticalPosition: 'top',
      });
      
      // Revertir la imagen en caso de error
      this.currentAvatarUrl = this.avatarUrl || '/assets/images/avatar-default.svg';
      this.avatarFile = null;
      this.cdr.detectChanges();
    }
  }
}
