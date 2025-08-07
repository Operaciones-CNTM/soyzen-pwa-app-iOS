import { Injectable, inject } from '@angular/core';
import { 
  Auth,
  GoogleAuthProvider, 
  FacebookAuthProvider,
  UserCredential,
  signOut, 
  User,
  onAuthStateChanged,
  signInWithPopup
} from '@angular/fire/auth';
import { BehaviorSubject, Observable } from 'rxjs';
import { AuthSocialDto } from '@interfaces/auth-social.dto';
import { AuthService } from './auth.service';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class FirebaseAuthService {
  private auth = inject(Auth);
  private authService = inject(AuthService);
  private router = inject(Router);
  
  private currentUserSubject: BehaviorSubject<User | null> = new BehaviorSubject<User | null>(null);
  public currentUser: Observable<User | null> = this.currentUserSubject.asObservable();

  constructor() {
    // Monitorear los cambios en el estado de autenticación
    onAuthStateChanged(this.auth, (user) => {
      this.currentUserSubject.next(user);
    });
  }

  // Iniciar sesión con Google
  async loginWithGoogle(): Promise<UserCredential> {
    const provider = new GoogleAuthProvider();
    // Añadir scopes para acceder a más información del usuario
    provider.addScope('profile');
    provider.addScope('email');
    return signInWithPopup(this.auth, provider);
  }

  // Iniciar sesión con Facebook
  async loginWithFacebook(): Promise<UserCredential> {
    const provider = new FacebookAuthProvider();
    // Añadir permisos para acceder a más información del usuario
    provider.addScope('email');
    provider.addScope('public_profile');
    return signInWithPopup(this.auth, provider);
  }

  // Obtener datos del usuario actual
  getCurrentUser(): User | null {
    return this.auth.currentUser;
  }

  // Obtener token del usuario
  async getUserToken(): Promise<string | null> {
    const user = this.auth.currentUser;
    if (user) {
      return await user.getIdToken();
    }
    return null;
  }

  // Cerrar sesión de Firebase
  async logoutFirebase(): Promise<void> {
    return signOut(this.auth);
  }

  // Verificar si el usuario está autenticado en Firebase
  isFirebaseAuthenticated(): boolean {
    return !!this.auth.currentUser;
  }

  // Método para verificar si el error es debido a cancelación del usuario
  private isUserCancellation(error: any): boolean {
    // Códigos de error de Firebase para cancelación del usuario
    const cancellationCodes = [
      'auth/popup-closed-by-user',
      'auth/cancelled-popup-request',
      'auth/popup-blocked',
      'auth/user-cancelled'
    ];
    
    return cancellationCodes.includes(error?.code) || 
           error?.message?.includes('popup was closed') ||
           error?.message?.includes('User cancelled') ||
           error?.message?.includes('cancelled');
  }

  // Procesar autenticación con Google
  async authenticateWithGoogle(): Promise<void> {
    try {
      // Crear un timeout para cancelar si no hay respuesta en 30 segundos
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => {
          reject(new Error('USER_CANCELLED'));
        }, 30000); // 30 segundos
      });

      // Ejecutar la autenticación con timeout
      const result = await Promise.race([
        this.loginWithGoogle(),
        timeoutPromise
      ]) as UserCredential;
      
      const user = result.user;
      
      // Preparar datos para el backend
      const userData: AuthSocialDto = {
        firstname: user.displayName?.split(' ')[0] || '',
        lastname: user.displayName?.split(' ').slice(1).join(' ') || '',
        email: user.email || '',
        uuidSocialGoogle: user.uid,
        uuidSocialFacebook: '', // Vacío para Google
        avatar: user.photoURL || '',
      };
      
      // Enviar al backend
      await this.authenticateWithBackend(userData);
      
    } catch (error: any) {
      console.error('Error en autenticación con Google:', error);
      
      // Verificar si el usuario canceló la autenticación o hubo timeout
      if (this.isUserCancellation(error) || error?.message === 'USER_CANCELLED') {
        throw new Error('USER_CANCELLED');
      }
      
      throw error;
    }
  }

  // Procesar autenticación con Facebook
  async authenticateWithFacebook(): Promise<void> {
    try {
      // Crear un timeout para cancelar si no hay respuesta en 30 segundos
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => {
          reject(new Error('USER_CANCELLED'));
        }, 30000); // 30 segundos
      });

      // Ejecutar la autenticación con timeout
      const result = await Promise.race([
        this.loginWithFacebook(),
        timeoutPromise
      ]) as UserCredential;
      
      const user = result.user;
      
      // Preparar datos para el backend
      const userData: AuthSocialDto = {
        firstname: user.displayName?.split(' ')[0] || '',
        lastname: user.displayName?.split(' ').slice(1).join(' ') || '',
        email: user.email || '',
        uuidSocialGoogle: '', // Vacío para Facebook
        uuidSocialFacebook: user.uid,
        avatar: user.photoURL || '',
      };
      
      // Enviar al backend
      await this.authenticateWithBackend(userData);
      
    } catch (error: any) {
      console.error('Error en autenticación con Facebook:', error);
      
      // Verificar si el usuario canceló la autenticación o hubo timeout
      if (this.isUserCancellation(error) || error?.message === 'USER_CANCELLED') {
        throw new Error('USER_CANCELLED');
      }
      
      throw error;
    }
  }

  // Enviar datos al backend usando el AuthService existente
  private async authenticateWithBackend(userData: AuthSocialDto): Promise<void> {
    return new Promise((resolve, reject) => {
      this.authService.loginSocial(userData).subscribe({
        next: (response) => {
          // La navegación y manejo de datos ya está en AuthService
          this.router.navigate(['/home']);
          resolve();
        },
        error: (error) => {
          console.error('Error en autenticación con backend:', error);
          reject(error);
        }
      });
    });
  }
}