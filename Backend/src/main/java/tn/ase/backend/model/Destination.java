// src/main/java/tn/ase/backend/model/Destination.java
package tn.ase.backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "destination")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor @Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Destination {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String nom;

    @Column(length = 500)
    private String description;

    /** Relation inverse vers Historique (optionnelle pour la sérialisation) */
    @OneToMany(mappedBy = "destination", fetch = FetchType.LAZY)
    @JsonIgnore // évite d'envoyer toute la liste et les cycles JSON
    @Builder.Default
    private List<Historique> historiques = new ArrayList<>();
}
