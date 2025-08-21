import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
  KpisDto,
  HourCountDto,
  DayCountDto,
  DestinationShareDto,
  PresenceRowDto,
  OverdueRowDto,
  TopVisitorDto
} from './models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  // Si tu utilises le proxy Angular, remets:  private readonly base = '/api/dashboard';
  private readonly base = 'http://localhost:8081/api/dashboard';

  // KPIs
  kpis() {
    return this.http.get<KpisDto>(`${this.base}/kpis`);
  }

  // Charts
  entries24h() {
    return this.http.get<HourCountDto[]>(`${this.base}/entries-by-hour-24h`);
  }

  // (ancien endpoint fixe 7 jours – toujours dispo si tu en as besoin)
  visits7d() {
    return this.http.get<DayCountDto[]>(`${this.base}/visits-7d`);
  }

  // Nouveau: visites par jour selon période (from/to ISO local: yyyy-MM-ddTHH:mm:ss)
  visitsByDay(from: string, to: string) {
    return this.http.get<DayCountDto[]>(`${this.base}/visits-by-day`, { params: { from, to } });
  }

  // Donut répartition par destination selon période
  destinationShare(from: string, to: string) {
    return this.http.get<DestinationShareDto[]>(`${this.base}/destination-share`, { params: { from, to } });
  }

  // Tables
  presences() {
    return this.http.get<PresenceRowDto[]>(`${this.base}/open-presences`);
  }

  overdue(thresholdMin = 120) {
    return this.http.get<OverdueRowDto[]>(`${this.base}/overdue`, { params: { thresholdMin } as any });
  }

  topVisitors(from: string, to: string, limit = 5) {
    return this.http.get<TopVisitorDto[]>(`${this.base}/top-visitors`, { params: { from, to, limit } as any });
  }
}
