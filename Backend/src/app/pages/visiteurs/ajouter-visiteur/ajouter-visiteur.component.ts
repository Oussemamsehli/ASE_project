import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-ajouter-visiteur',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ajouter-visiteur.html',
  styleUrls: ['./ajouter-visiteur.css']
})
export class AjouterVisiteurComponent implements OnInit {
  nom = '';
  prenom = '';
  cin = '';
  mode: 'ajouter' | 'modifier' = 'ajouter';
  idVisiteur: number | null = null;

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.mode = 'modifier';
      this.idVisiteur = +id;

      this.http.get<any>(`http://localhost:8081/api/visiteurs/${this.idVisiteur}`)
        .subscribe({
          next: visiteur => {
            this.nom = visiteur.nom;
            this.prenom = visiteur.prenom;
            this.cin = visiteur.cin;
          },
          error: err => {
            console.error('Erreur lors du chargement du visiteur', err);
            alert("Erreur : visiteur introuvable.");
            this.router.navigate(['/visiteurs']);
          }
        });
    }
  }

  enregistrerVisiteur(): void {
    const visiteur = {
      nom: this.nom,
      prenom: this.prenom,
      cin: this.cin
    };

    if (this.mode === 'ajouter') {
      this.http.post('http://localhost:8081/api/visiteurs', visiteur)
        .subscribe({
          next: () => {
            alert('✅ Visiteur ajouté avec succès.');
            this.router.navigate(['/visiteurs']);
          },
          error: err => {
            console.error('Erreur lors de l\'ajout', err);
            alert('❌ Erreur lors de l\'ajout du visiteur.');
          }
        });
    } else if (this.mode === 'modifier' && this.idVisiteur !== null) {
      this.http.put(`http://localhost:8081/api/visiteurs/${this.idVisiteur}`, visiteur)
        .subscribe({
          next: () => {
            alert('✅ Modifications enregistrées.');
            this.router.navigate(['/visiteurs']);
          },
          error: err => {
            console.error('Erreur lors de la modification', err);
            alert('❌ Erreur lors de la modification.');
          }
        });
    }
  }
}
