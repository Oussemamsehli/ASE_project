import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface Badge { id: number; uid: string; statut: string; }
export interface Destination { id: number; nom: string; }

@Injectable({ providedIn: 'root' })
export class LookupApi {
  private readonly http = inject(HttpClient);
  private readonly base = environment.API_BASE;

  listBadgesDisponibles() {
    return this.http.get<Badge[]>(`${this.base}/badges`, { params: { statut: 'Disponible' } as any });
  }

  listDestinations() {
    return this.http.get<Destination[]>(`${this.base}/destinations`);
  }
}
