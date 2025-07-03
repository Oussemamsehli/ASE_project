package tn.ase.backend.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.util.List;

@Entity
@Table(
        name = "badge",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_badge_uid", columnNames = "uid"),
                @UniqueConstraint(name = "uk_badge_visiteur", columnNames = "visiteur_id")
        }
)
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@ToString(onlyExplicitlyIncluded = true)
public class Badge {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @ToString.Include
    private Long id;

    @Column(unique = true)
    private String uid;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutBadge statut; // Attribue / Disponible / HorsService / Perdu

    /** Visiteur auquel ce badge est attribué (optionnel). */
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "visiteur_id", unique = true)
    @JsonIgnoreProperties({ "badge", "historiques", "hibernateLazyInitializer", "handler" })
    private Visiteur visiteur;

    /** Historique des passages avec ce badge. */
    @OneToMany(mappedBy = "badge", cascade = CascadeType.ALL, orphanRemoval = false, fetch = FetchType.LAZY)
    @JsonIgnoreProperties({ "badge", "visiteur", "destination", "hibernateLazyInitializer", "handler" })
    @ToString.Exclude
    private List<Historique> historiques;
}
