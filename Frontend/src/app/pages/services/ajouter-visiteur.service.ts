import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type StatutBadge = 'Disponible' | 'Attribue' | 'Perdu' | 'HorsService';

export interface Badge { id: number; uid: string; statut: StatutBadge; }
export interface Destination { id: number; nom: string; }

export interface Visiteur {
  id: number;
  nom: string;
  prenom: string;
  cin: string;
  statut?: 'Actif' | 'Inactif';
  actif?: boolean;
  derniereEntree?: string | null;
}

export interface VisiteurPayload {
  nom: string;
  prenom: string;
  cin: string;
}

@Injectable({ providedIn: 'root' })
export class AjouterVisiteurService {
  private readonly http = inject(HttpClient);

  // supporte API_BASE ou apiBase ; fallback local
  private readonly API: string =
    (environment as any).API_BASE ?? (environment as any).apiBase ?? 'http://localhost:8081/api';

  /* ========= VISITEUR ========= */

  getVisiteur(id: number): Observable<Visiteur> {
    return this.http.get<Visiteur>(`${this.API}/visiteurs/${id}`);
  }

  create(visiteur: VisiteurPayload): Observable<Visiteur> {
    return this.http.post<Visiteur>(`${this.API}/visiteurs`, visiteur);
  }

  /** Création + entrée immédiate via query params (enterNow/badgeId/destinationId) */
  createWithEnterNow(visiteur: VisiteurPayload, badgeId: number, destinationId: number): Observable<Visiteur> {
    const params = new HttpParams()
      .set('enterNow', 'true')
      .set('badgeId', String(badgeId))
      .set('destinationId', String(destinationId));
    return this.http.post<Visiteur>(`${this.API}/visiteurs`, visiteur, { params });
  }

  update(id: number, visiteur: VisiteurPayload): Observable<Visiteur> {
    return this.http.put<Visiteur>(`${this.API}/visiteurs/${id}`, visiteur);
  }

  /* ========= BADGES ========= */
  /** ⚠️ Endpoint back en singulier: /badge */
  listBadges(statut?: StatutBadge): Observable<Badge[]> {
    if (statut) {
      const params = new HttpParams().set('statut', statut);
      return this.http.get<Badge[]>(`${this.API}/badge`, { params });
    }
    return this.http.get<Badge[]>(`${this.API}/badge`);
  }

  listBadgesDisponibles(): Observable<Badge[]> {
    return this.listBadges('Disponible');
  }

  /* ========= DESTINATIONS ========= */
  listDestinations(): Observable<Destination[]> {
    return this.http.get<Destination[]>(`${this.API}/destinations`);
  }
}
