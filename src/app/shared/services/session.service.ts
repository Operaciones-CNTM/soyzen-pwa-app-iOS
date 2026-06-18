import { Injectable, computed, signal } from '@angular/core';

const SESSION_KEY = 'soyzen_session_id';

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly _sessionId = signal<string | null>(null);
  public readonly sessionId = computed(() => this._sessionId());

  constructor() {
    this.initializeSession();
  }

  private initializeSession(): void {
    let existing = sessionStorage.getItem(SESSION_KEY);
    if (!existing) {
      existing = this.generateId();
      sessionStorage.setItem(SESSION_KEY, existing);
    }
    this._sessionId.set(existing);
  }

  public clearSession(): void {
    sessionStorage.removeItem(SESSION_KEY);
    this._sessionId.set(null);
  }

  public forceNewSession(): void {
    const id = this.generateId();
    sessionStorage.setItem(SESSION_KEY, id);
    this._sessionId.set(id);
  }

  private generateId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    // Fallback RFC4122 v4
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
}
