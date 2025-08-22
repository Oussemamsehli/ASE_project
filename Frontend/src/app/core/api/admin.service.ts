import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/admin';

  /** Vide visiteurs + historique (ADMIN only, côté backend) */
  resetData(): Promise<void> {
    return firstValueFrom(this.http.post<void>(`${this.baseUrl}/reset`, {}));
  }
}
