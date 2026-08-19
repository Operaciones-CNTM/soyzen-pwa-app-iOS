import { Injectable, signal } from "@angular/core";
import { Roles } from "@shared/services/auth.service";

const ROLE_KEY = "role";

@Injectable({
  providedIn: "root",
})
export class RoleService {
  private readonly _role = signal<string | null>(
    localStorage.getItem(ROLE_KEY)
  );

  /** Signal reactivo del rol (para computed / OnPush). */
  readonly roleSignal = this._role.asReadonly();

  constructor() {
    this.eventListenerStorage();
  }

  get role(): string | null {
    return this._role();
  }

  set role(newRole: Roles | string | null) {
    this._role.set(newRole);

    if (newRole) {
      localStorage.setItem(ROLE_KEY, newRole);
    } else {
      localStorage.removeItem(ROLE_KEY);
    }
  }

  get isSubscriber(): boolean {
    return this.role === Roles.SUBSCRIBE;
  }

  get isRegister(): boolean {
    return this.role === Roles.REGISTER;
  }

  get isGuest(): boolean {
    return this.role === Roles.GUEST;
  }

  get isGuestOrRegistered(): boolean {
    return this.isGuest || this.isRegister;
  }

  get isSubscriberOrRegistered(): boolean {
    return this.isSubscriber || this.isRegister;
  }

  private eventListenerStorage(): void {
    window.addEventListener("storage", (evento) => {
      if (evento.storageArea === localStorage && evento.key === ROLE_KEY) {
        this.role = evento.newValue;
      }
    });
  }
}
