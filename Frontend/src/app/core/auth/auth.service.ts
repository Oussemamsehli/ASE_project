import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';
// import { environment } from '../../../environments/environment'; // si tu préfères

export type UserRole = 'ADMIN' | 'AGENT';

interface AuthState {
  token: string | null;
  role:  UserRole | null;
  expiresAt: number | null;
}

const KEY_TOKEN = 'access_token';
const KEY_ROLE  = 'rfid_role';
const KEY_EXP   = 'rfid_expires';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private state = signal<AuthState>({
    token: localStorage.getItem(KEY_TOKEN),
    role: (localStorage.getItem(KEY_ROLE) as UserRole) || null,
    expiresAt: Number(localStorage.getItem(KEY_EXP)) || null,
  });

  constructor(private http: HttpClient) {}

  getToken(): string | null { return this.state().token; }
  getRole(): UserRole | null { return this.state().role; }
  /** Compat éventuelle si un code attend un tableau de rôles */
  getRoles(): string[] { const r = this.getRole(); return r ? [r] : []; }

  isAuthenticated(): boolean {
    const s = this.state();
    return !!s.token && !!s.expiresAt && Date.now() < s.expiresAt!;
  }

  /** Appelle le backend /auth/login (ou `${environment.API_BASE}/auth/login`) */
  login(email: string, password: string) {
    return this.http.post<{ token: string; role: UserRole; expiresAt: number }>(
      'http://localhost:8081/auth/login', // ou `${environment.API_BASE}/auth/login`
      { email, password }
    ).pipe(
      tap(res => {
        localStorage.setItem(KEY_TOKEN, res.token);
        localStorage.setItem(KEY_ROLE,  res.role);
        localStorage.setItem(KEY_EXP,   String(res.expiresAt));
        this.state.set({ token: res.token, role: res.role, expiresAt: res.expiresAt });
      })
    );
  }

  logout() {
    localStorage.removeItem(KEY_TOKEN);
    localStorage.removeItem(KEY_ROLE);
    localStorage.removeItem(KEY_EXP);
    this.state.set({ token: null, role: null, expiresAt: null });
  }

  setRoleForDev(role: UserRole | null) {
    const s = this.state();
    this.state.set({ token: s.token, role, expiresAt: s.expiresAt });
    if (role) localStorage.setItem(KEY_ROLE, role);
    else localStorage.removeItem(KEY_ROLE);
  }
}
