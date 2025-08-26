import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { DureeFormatPipe } from './duree.pipe'; 

@Component({
  selector: 'app-historique',
  standalone: true,
  imports: [CommonModule, DureeFormatPipe], // ✅ pipe ajouté ici
  templateUrl: './historique.html',
  styleUrls: ['./historique.css']
})
export class HistoriqueComponent implements OnInit {
  historiqueList: any[] = [];
  visiteurId!: number;

  constructor(private route: ActivatedRoute, private http: HttpClient) {}

  ngOnInit(): void {
    this.visiteurId = Number(this.route.snapshot.paramMap.get('id'));
    this.chargerHistorique();
  }

  chargerHistorique(): void {
    this.http.get<any[]>('http://localhost:8081/api/historique').subscribe({
      next: (data) => {
        this.historiqueList = data.filter(h => h.visiteur?.id === this.visiteurId);
      },
      error: (err) => {
        console.error('Erreur chargement historique', err);
      }
    });
  }
}
