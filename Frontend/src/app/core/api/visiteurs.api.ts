import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface ScanResult {
  action: 'ENTREE' | 'SORTIE' | 'ERREUR' | 'CONFLIT' | 'ENTREE_MAJ';
  visiteurId?: number;
  cin?: string;
  historiqueId?: number;
  message: string;
}

export interface Visiteur {
  id: number;
  cin: string;
  nom?: string;
  prenom?: string;
}

@Injectable({ providedIn: 'root' })
export class VisiteursApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.API_BASE}/visiteurs`;

  /** GET {API_BASE}/visiteurs/exists?cin=... -> boolean */
  exists(cin: string) {
    const params = new HttpParams().set('cin', cin);
    return this.http.get<boolean>(`${this.base}/exists`, { params });
  }

  /** GET {API_BASE}/visiteurs/by-cin/{cin} -> Visiteur */
  getByCin(cin: string) {
    return this.http.get<Visiteur>(`${this.base}/by-cin/${encodeURIComponent(cin)}`);
  }

  /** POST {API_BASE}/sim/scan?cin=...&destinationId?=&badgeId?= -> ScanResult */
  scan(cin: string, opts?: { destinationId?: number; badgeId?: number }) {
    let params = new HttpParams().set('cin', cin);
    if (opts?.destinationId != null) params = params.set('destinationId', String(opts.destinationId));
    if (opts?.badgeId != null)       params = params.set('badgeId', String(opts.badgeId));
    return this.http.post<ScanResult>(`${environment.API_BASE}/sim/scan`, null, { params });
  }

  /**
   * PATCH {API_BASE}/visiteurs/{id}/open-entry
   * Met à jour l'entrée OUVERTE du visiteur (badge/destination) SANS créer un nouvel historique.
   * - Passer destinationId/badgeId si tu veux les modifier.
   * - Pour retirer le badge, passer { badgeId: null } (le backend doit le supporter).
   */
  updateOpenEntry(
    visiteurId: number,
    data: { destinationId?: number | null; badgeId?: number | null }
  ) {
    return this.http.patch<ScanResult>(`${this.base}/${visiteurId}/open-entry`, data);
  }
}
