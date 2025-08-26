// src/app/pages/services/badge.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type BadgeStatut = 'Attribue' | 'Disponible' | 'Perdu';

export interface Badge {
  id?: number;
  uid: string;
  statut: BadgeStatut;
}

@Injectable({ providedIn: 'root' })
export class BadgeService {
  private readonly http = inject(HttpClient);

  /**
   * Ton backend est sur 8081 avec le préfixe /api
   * Exemple: environment.API_BASE = 'http://localhost:8081/api'
   * On cible ensuite la ressource /badge (singulier)
   */
  private readonly baseUrl = `${environment.API_BASE}/badge`;

  // ========= CRUD =========

  /** GET /api/badge */
  list(): Observable<Badge[]> {
    return this.http.get<Badge[]>(this.baseUrl);
  }

  /** GET /api/badge/{id} */
  get(id: number): Observable<Badge> {
    return this.http.get<Badge>(`${this.baseUrl}/${id}`);
  }

  /** POST /api/badge */
  create(data: Omit<Badge, 'id'>): Observable<Badge> {
    return this.http.post<Badge>(this.baseUrl, data);
  }

  /** PUT /api/badge/{id} */
  update(id: number, data: Partial<Omit<Badge, 'id'>>): Observable<Badge> {
    return this.http.put<Badge>(`${this.baseUrl}/${id}`, data);
  }

  /** DELETE /api/badge/{id} */
  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  // ======== Métiers (assign/unassign/status) ========

  /**
   * PATCH /api/badge/{id}/assign?visiteurId=1
   * Attribue un badge à un visiteur
   */
  assign(id: number, visiteurId: number): Observable<void> {
    const params = new HttpParams().set('visiteurId', String(visiteurId));
    return this.http.patch<void>(`${this.baseUrl}/${id}/assign`, null, { params });
  }

  /**
   * PATCH /api/badge/{id}/unassign
   * Retire (désassigne) le badge de son visiteur
   */
  unassign(id: number): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/${id}/unassign`, null);
  }

  /**
   * PATCH /api/badge/{id}/status?statut=Perdu|Disponible|Attribue
   * Met à jour le statut d’un badge (ex: le marquer "Perdu")
   */
  updateStatus(id: number, statut: BadgeStatut): Observable<void> {
    const params = new HttpParams().set('statut', statut);
    return this.http.patch<void>(`${this.baseUrl}/${id}/status`, null, { params });
  }
}
