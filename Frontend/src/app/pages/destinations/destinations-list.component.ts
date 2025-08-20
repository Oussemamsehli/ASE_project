import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DestinationService, Destination } from '../services/destination.service';

@Component({
  selector: 'app-destinations-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './destinations-list.component.html',
  styleUrls: ['./destinations-list.component.css']
})
export class DestinationsListComponent implements OnInit {
  private readonly srv = inject(DestinationService);

  loading = signal(true);
  error   = signal<string | null>(null);
  rows    = signal<Destination[]>([]);

  ngOnInit() { this.refresh(); }

  refresh() {
    this.loading.set(true);
    this.srv.list().subscribe({
      next: data => {
        const normalized = (data ?? []).map(d => ({
          ...d,
          description: d.description ?? ''
        }));
        this.rows.set(normalized);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(err?.error?.message || 'Erreur de chargement');
        this.loading.set(false);
      }
    });
  }

  supprimer(d: Destination) {
    if (!d.id) return;
    if (!confirm(`Supprimer la destination « ${d.nom} » ?`)) return;
    this.srv.remove(d.id).subscribe({
      next: () => this.refresh(),
      error: err => this.error.set(err?.error?.message || 'Suppression impossible')
    });
  }
}
