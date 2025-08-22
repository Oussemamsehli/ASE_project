import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';

export type StatutVisiteur = 'Actif' | 'Inactif';

export interface BadgeLite { id: number; uid?: string }

export interface VisiteurLite {
  id: number;
  nom?: string;
  prenom?: string;
  cin?: string;
  statut?: StatutVisiteur;
  /** Chaîne ISO courte côté UI, ex: "1998-05-21" */
  dateNaissance?: string | null;
  /** Exposé par le backend (ISO date-heure) */
  derniereEntree?: string | null;
  /** Préchargé côté backend dans la liste */
  badge?: BadgeLite | null;
}

export interface Visiteur extends VisiteurLite {
  historiques?: any[];
}

@Injectable({ providedIn: 'root' })
export class VisiteurService {
  private readonly http = inject(HttpClient);

  /** Support des deux clés possibles selon tes envs */
  private readonly API: string =
    (environment as any).API_BASE ??
    (environment as any).apiBase ??
    'http://localhost:8081/api';

  private readonly baseUrl = `${this.API}/visiteurs`;

  // ===== Utils date =====
  /** Normalise une valeur de date UI vers "yyyy-MM-dd" ou null */
  private toYMD(value?: string | Date | null): string | null {
    if (!value) return null;
    if (typeof value === 'string') {
      // Accepte déjà "yyyy-MM-dd" -> renvoie tel quel
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
      // Sinon tente un parse
      const d = new Date(value);
      if (isNaN(d.getTime())) return null;
      return this.formatYMD(d);
    }
    return this.formatYMD(value);
  }

  private formatYMD(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // ===== API =====

  /** Liste complète (avec badge préchargé côté backend) */
  list(): Observable<VisiteurLite[]> {
    return this.http.get<VisiteurLite[]>(this.baseUrl).pipe(
      map(rows => rows.map(v => ({ ...v, dateNaissance: v.dateNaissance ?? null })))
    );
  }

  /** Liste des visiteurs Actifs */
  listActifs(): Observable<VisiteurLite[]> {
    return this.http.get<VisiteurLite[]>(`${this.baseUrl}/actifs`).pipe(
      map(rows => rows.map(v => ({ ...v, dateNaissance: v.dateNaissance ?? null })))
    );
  }

  /** Détails d’un visiteur */
  get(id: number): Observable<Visiteur> {
    return this.http.get<Visiteur>(`${this.baseUrl}/${id}`).pipe(
      map(v => ({ ...v, dateNaissance: v.dateNaissance ?? null }))
    );
  }

  /** Recherche (q = nom/prenom/cin…) */
  search(q: string): Observable<VisiteurLite[]> {
    const params = new HttpParams().set('query', q);
    return this.http.get<VisiteurLite[]>(`${this.baseUrl}/search`, { params }).pipe(
      map(rows => rows.map(v => ({ ...v, dateNaissance: v.dateNaissance ?? null })))
    );
  }

  /** ➕ NOUVEAU : récupérer un visiteur par CIN */
  getByCin(cin: string): Observable<VisiteurLite> {
    return this.http.get<VisiteurLite>(`${this.baseUrl}/by-cin/${encodeURIComponent(cin)}`)
      .pipe(map(v => ({ ...v, dateNaissance: v?.dateNaissance ?? null })));
  }

  /**
   * Crée un visiteur.
   * - body.dateNaissance: string "yyyy-MM-dd" (ou Date/undefined/null côté UI)
   * - opts: destinationId / badgeId si tu veux lier dès la création
   */
  create(
    body: {
      nom: string;
      prenom: string;
      cin: string;
      dateNaissance?: string | Date | null;
      statut?: StatutVisiteur;
    },
    opts?: { destinationId?: number; badgeId?: number }
  ): Observable<Visiteur> {
    let params = new HttpParams();
    if (opts?.destinationId) params = params.set('destinationId', String(opts.destinationId));
    if (opts?.badgeId)       params = params.set('badgeId', String(opts.badgeId));

    const payload = {
      ...body,
      dateNaissance: this.toYMD(body.dateNaissance),
    };

    return this.http.post<Visiteur>(this.baseUrl, payload, { params }).pipe(
      map(v => ({ ...v, dateNaissance: v.dateNaissance ?? null }))
    );
  }

  /**
   * Met à jour un visiteur. Tu peux passer seulement les champs modifiés.
   * ⚠️ On normalise la date avant l’envoi.
   */
  update(
    id: number,
    body: Partial<Omit<Visiteur, 'id'> & { dateNaissance?: string | Date | null }>
  ): Observable<Visiteur> {
    const payload: any = { ...body };
    if ('dateNaissance' in payload) {
      payload.dateNaissance = this.toYMD(payload.dateNaissance as any);
    }
    return this.http.put<Visiteur>(`${this.baseUrl}/${id}`, payload).pipe(
      map(v => ({ ...v, dateNaissance: v.dateNaissance ?? null }))
    );
  }

  /** Suppression */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
