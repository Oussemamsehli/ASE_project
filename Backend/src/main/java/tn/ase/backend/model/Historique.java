// src/main/java/tn/ase/backend/model/Historique.java
package tn.ase.backend.model;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;
import tn.ase.backend.config.DurationToLongConverter;

import java.time.Duration;
import java.time.LocalDateTime;

@Entity
@Table(name = "historique",
        indexes = {
                @Index(name = "idx_histo_visiteur", columnList = "visiteur_id"),
                @Index(name = "idx_histo_badge", columnList = "badge_id"),
                @Index(name = "idx_histo_destination", columnList = "destination_id"),
                @Index(name = "idx_hist_visiteur_sortie", columnList = "visiteur_id,date_sortie")
        })
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor @Builder
public class Historique {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @Column(name = "date_entree")
    private LocalDateTime dateEntree;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @Column(name = "date_sortie")
    private LocalDateTime dateSortie;

    /** Stocké (en secondes) dans la colonne BIGINT "duree" (voir converter). */
    @Convert(converter = DurationToLongConverter.class)
    @Column(name = "duree")
    private Duration duree;

    /* ===================== Relations ===================== */

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "visiteur_id")
    @JsonIgnoreProperties({
            "hibernateLazyInitializer", "handler",   // évite ByteBuddyInterceptor
            "badge", "historiques"                   // évite les cycles volumineux
    })
    @ToString.Exclude @EqualsAndHashCode.Exclude
    private Visiteur visiteur;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "badge_id")
    @JsonIgnoreProperties({
            "hibernateLazyInitializer", "handler",
            "historiques", "visiteur"
    })
    @ToString.Exclude @EqualsAndHashCode.Exclude
    private Badge badge;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "destination_id")
    @JsonIgnoreProperties({
            "hibernateLazyInitializer", "handler",
            "historiques"
    })
    @ToString.Exclude @EqualsAndHashCode.Exclude
    private Destination destination;

    /* ===================== Hooks lifecycle ===================== */

    /** Défaut : si dateEntree absente, on met maintenant ; et on (re)calcule la durée. */
    @PrePersist
    private void prePersist() {
        if (dateEntree == null) dateEntree = LocalDateTime.now();
        computeDurationIfPossible();
    }

    @PreUpdate
    private void preUpdate() {
        computeDurationIfPossible();
    }

    /** Calcule/Reset la durée si possible. */
    private void computeDurationIfPossible() {
        if (dateEntree != null && dateSortie != null) {
            if (dateSortie.isBefore(dateEntree)) {
                this.duree = Duration.ZERO;
            } else {
                this.duree = Duration.between(dateEntree, dateSortie);
            }
        } else {
            this.duree = null;
        }
    }

    /* ===================== Setters intelligents ===================== */

    public void setDateEntree(LocalDateTime dateEntree) {
        this.dateEntree = dateEntree;
        computeDurationIfPossible();
    }

    public void setDateSortie(LocalDateTime dateSortie) {
        this.dateSortie = dateSortie;
        computeDurationIfPossible();
    }

    /* ===================== Exposition JSON lisible ===================== */

    @JsonProperty("dureeFormatee")
    public String getDureeFormatee() {
        Duration d = this.duree;
        if (d == null && dateEntree != null && dateSortie != null) {
            if (dateSortie.isBefore(dateEntree)) return "00h 00m 00s";
            d = Duration.between(dateEntree, dateSortie);
        }
        if (d == null) return null;
        long h = d.toHours();
        long m = d.toMinutes() % 60;
        long s = d.getSeconds() % 60;
        return String.format("%02dh %02dm %02ds", h, m, s);
        // NB: cette valeur n'est pas stockée ; c'est pour l'UI.
    }

    @JsonProperty("dureeSecondes")
    public Long getDureeSecondes() {
        Duration d = this.duree;
        if (d == null && dateEntree != null && dateSortie != null) {
            if (dateSortie.isBefore(dateEntree)) return 0L;
            d = Duration.between(dateEntree, dateSortie);
        }
        return d == null ? null : d.getSeconds();
    }
}
