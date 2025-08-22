import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Observable } from 'rxjs';

export interface Destination {
  id?: number;
  nom: string;
  description?: string | null;
}

@Injectable({ providedIn: 'root' })
export class DestinationService {
  private readonly http = inject(HttpClient);

  // ✅ Corrigé : ton environment expose API_BASE (et pas apiUrl)
  private readonly base = `${environment.API_BASE}/destinations`;

  list(): Observable<Destination[]> {
    return this.http.get<Destination[]>(this.base);
  }

  get(id: number): Observable<Destination> {
    return this.http.get<Destination>(`${this.base}/${id}`);
  }

  create(payload: Destination): Observable<Destination> {
    return this.http.post<Destination>(this.base, payload);
  }

  update(id: number, payload: Destination): Observable<Destination> {
    return this.http.put<Destination>(`${this.base}/${id}`, payload);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
