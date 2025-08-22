// src/app/pages/services/historique.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

/* ===== Types (adapte si besoin) ===== */
export interface PersonLite { id?: number; nom?: string; prenom?: string }
export interface BadgeLite { id?: number; uid?: string }
export interface DestinationLite { id?: number; nom?: string }

export interface Historique {
  id?: number;

  badge?: BadgeLite | null;
  visiteur?: PersonLite | null;
  destination?: DestinationLite | null;

  // Dates (backend attend "yyyy-MM-dd HH:mm:ss" ou ISO local)
  dateEntree?: string;
  dateSortie?: string | null;

  // Durées possibles selon sérialisation backend
  duree?: string | number | null;       // ex: PG Duration, ou secondes
  dureeSeconds?: number | null;         // champ DB s’il est exposé
  dureeSecondes?: number | null;        // alias pratique pour pipe
  dureeFormatee?: string | null;        // si backend renvoie déjà formaté
}

@Injectable({ providedIn: 'root' })
export class HistoriqueService {
  private readonly http = inject(HttpClient);

  // Base API (fallback localhost)
  private readonly API: string =
    (environment as any).API_BASE ??
    (environment as any).apiBase ??
    'http://localhost:8081/api';

  // /api/historique (singulier côté backend)
  private readonly baseUrl = `${this.API}/historique`;

  /* ============ LECTURE ============ */

  /** Tous les historiques (global) */
  listAll(): Observable<Historique[]> {
    return this.http.get<Historique[]>(this.baseUrl);
  }

  /** Historiques d’un visiteur */
  listByVisiteur(visiteurId: number): Observable<Historique[]> {
    return this.http.get<Historique[]>(`${this.baseUrl}/visiteur/${visiteurId}`);
  }

  /** Historiques ouverts (dateSortie NULL) */
  listOpen(): Observable<Historique[]> {
    return this.http.get<Historique[]>(`${this.baseUrl}/open`);
  }

  /** Par période — le backend attend "yyyy-MM-dd HH:mm:ss" */
  listByRange(from: Date | string, to: Date | string): Observable<Historique[]> {
    const f = this.toApiDate(from)!;
    const t = this.toApiDate(to)!;
    const params = new HttpParams().set('from', f).set('to', t);
    return this.http.get<Historique[]>(`${this.baseUrl}/range`, { params });
  }

  /* ============ ÉCRITURE ============ */

  /**
   * Fermer un historique (dateSortie facultative).
   * Si dateSortie n’est pas fournie, le backend mettra "now" si tu le gères ainsi,
   * sinon préfère `closeNow`.
   */
  close(id: number, dateSortie?: Date | string): Observable<Historique> {
    let params = new HttpParams();
    const ds = this.toApiDate(dateSortie);
    if (ds) params = params.set('dateSortie', ds);
    return this.http.patch<Historique>(`${this.baseUrl}/${id}/close`, null, { params });
  }

  /**
   * Fermer un historique à l’instant présent (envoie la date formatée au backend).
   * Raccourci pratique utilisé par le composant.
   */
  closeNow(id: number, when: Date = new Date()): Observable<Historique> {
    const ds = this.formatApiDate(when); // "yyyy-MM-dd HH:mm:ss"
    const params = new HttpParams().set('dateSortie', ds);
    return this.http.patch<Historique>(`${this.baseUrl}/${id}/close`, null, { params });
  }

  /**
   * Définir/mettre à jour la destination sur l’historique OUVERT du visiteur.
   * Endpoint backend attendu:
   *   PATCH /api/historique/visiteur/{visiteurId}/destination?destinationId=XX
   */
  setDestinationForCurrent(visiteurId: number, destinationId: number): Observable<Historique> {
    const params = new HttpParams().set('destinationId', String(destinationId));
    return this.http.patch<Historique>(
      `${this.baseUrl}/visiteur/${visiteurId}/destination`,
      null,
      { params }
    );
  }

  /* ============ Helpers ============ */

  /** zéros non significatifs */
  private pad(n: number): string { return n.toString().padStart(2, '0'); }

  /** "yyyy-MM-dd HH:mm:ss" attendu par le contrôleur Spring */
  private formatApiDate(dt: Date): string {
    return `${dt.getFullYear()}-${this.pad(dt.getMonth() + 1)}-${this.pad(dt.getDate())} `
         + `${this.pad(dt.getHours())}:${this.pad(dt.getMinutes())}:${this.pad(dt.getSeconds())}`;
  }

  /**
   * Accepte Date ou string; convertit ISO "yyyy-MM-dd'T'HH:mm:ss" -> "yyyy-MM-dd HH:mm:ss"
   * Renvoie `undefined` si input falsy (convenable pour params optionnels).
   */
  private toApiDate(input?: Date | string): string | undefined {
    if (!input) return undefined;
    if (input instanceof Date) return this.formatApiDate(input);
    const s = input.includes('T') ? input.replace('T', ' ') : input;
    return s.trim().slice(0, 19); // "yyyy-MM-dd HH:mm:ss"
  }
}
