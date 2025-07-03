// src/main/java/tn/ase/backend/model/Visiteur.java
package tn.ase.backend.model;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Entity
@Table(
        name = "visiteur",
        uniqueConstraints = @UniqueConstraint(name = "uk_visiteur_cin", columnNames = "cin")
)
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor @Builder
@ToString(onlyExplicitlyIncluded = true)
/** Évite l’erreur de sérialisation des proxys Hibernate */
@JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
public class Visiteur {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @ToString.Include
    private Long id;

    @Column(nullable = false)
    private String nom;

    @Column(nullable = false)
    private String prenom;

    @Column(nullable = false)
    private String cin;

    /** Stocké en DB (colonne NOT NULL) */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutVisiteur statut;

    /** date de naissance (nullable), format JSON yyyy-MM-dd */
    @Column(name = "date_naissance")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate dateNaissance;

    /** Inverse OneToOne vers Badge — on ignore la propriété "visiteur" pour éviter les cycles */
    @OneToOne(mappedBy = "visiteur", fetch = FetchType.LAZY)
    @JsonIgnoreProperties("visiteur")
    private Badge badge;

    /** Inverse OneToMany vers Historique — on ignore la propriété "visiteur" pour éviter les cycles */
    @OneToMany(mappedBy = "visiteur", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = false)
    @JsonIgnoreProperties("visiteur")
    private List<Historique> historiques = new ArrayList<>();

    /** Par sécurité : si on oublie de setter le statut au service, il sera Actif à la création. */
    @PrePersist
    private void beforeInsert() {
        if (this.statut == null) {
            this.statut = StatutVisiteur.Actif;
        }
    }

    /** Utilitaire pour lier proprement un historique à ce visiteur. */
    public void addHistorique(Historique h) {
        if (h == null) return;
        h.setVisiteur(this);
        this.historiques.add(h);
    }

    /** Ouvre un historique maintenant (sans badge/destination ou avec si fournis). */
    public Historique openNow(Destination destination, Badge badge) {
        Historique h = Historique.builder()
                .dateEntree(LocalDateTime.now())
                .destination(destination)
                .badge(badge)
                .build();
        addHistorique(h);
        return h;
    }

    /** True s’il existe un historique sans date de sortie. */
    @Transient
    @JsonIgnore
    public boolean isActifLogic() {
        return historiques != null && historiques.stream().anyMatch(h -> h.getDateSortie() == null);
    }

    /** "Dernière entrée" calculée pour l’UI. */
    @JsonProperty("derniereEntree")
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    public LocalDateTime getDerniereEntree() {
        if (historiques == null || historiques.isEmpty()) return null;
        return historiques.stream()
                .map(Historique::getDateEntree)
                .filter(Objects::nonNull)
                .max(LocalDateTime::compareTo)
                .orElse(null);
    }

    /** Optionnel : IDs des historiques ouverts (pratique debug/API). */
    @JsonProperty("historiquesOuverts")
    public List<Long> getHistoriquesOuverts() {
        if (historiques == null) return List.of();
        return historiques.stream()
                .filter(h -> h.getDateSortie() == null)
                .map(Historique::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toList());
    }
}
