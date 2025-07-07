package tn.ase.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;   // 👈 ajouté
import tn.ase.backend.model.StatutVisiteur;
import tn.ase.backend.model.Visiteur;

import java.util.List;
import java.util.Optional;

public interface VisiteurRepository extends JpaRepository<Visiteur, Long> {

    /* ===== Liste avec badge préchargé (pour l’UI) ===== */
    @Query("""
           SELECT DISTINCT v FROM Visiteur v
           LEFT JOIN FETCH v.badge b
           ORDER BY v.id DESC
           """)
    List<Visiteur> findAllWithBadge();

    /* Recherche simple (nom/prenom/cin) */
    List<Visiteur> findByNomContainingIgnoreCaseOrPrenomContainingIgnoreCaseOrCinContainingIgnoreCase(
            String nom, String prenom, String cin);

    /* Unicité / lookup exact (sans normalisation) */
    boolean existsByCin(String cin);
    Optional<Visiteur> findByCin(String cin);

    /* 🔎 Lookup normalisé (trim; et variante qui ignore les espaces internes) */
    @Query("""
           SELECT v FROM Visiteur v
           WHERE TRIM(v.cin) = TRIM(:cin)
           """)
    Optional<Visiteur> findByCinTrimmed(String cin);

    /* (optionnel) ignore aussi les espaces internes des deux côtés */
    @Query("""
           SELECT v FROM Visiteur v
           WHERE REPLACE(TRIM(v.cin), ' ', '') = REPLACE(TRIM(:cin), ' ', '')
           """)
    Optional<Visiteur> findByCinNormalized(String cin);

    /* Visiteurs actifs (au moins un historique sans sortie) */
    @Query("""
           SELECT v FROM Visiteur v
           WHERE EXISTS (
             SELECT h.id FROM Historique h
             WHERE h.visiteur = v AND h.dateSortie IS NULL
           )
           """)
    List<Visiteur> findVisiteursActifs();

    /* Visiteurs inactifs (aucun historique ouvert) */
    @Query("""
           SELECT v FROM Visiteur v
           WHERE NOT EXISTS (
             SELECT h.id FROM Historique h
             WHERE h.visiteur = v AND h.dateSortie IS NULL
           )
           """)
    List<Visiteur> findVisiteursInactifs();

    /* Compteur par statut (si tu maintiens un champ statut côté Visiteur) */
    long countByStatut(StatutVisiteur statut);

    /* ===== Maintenance : reset AUTO_INCREMENT (MySQL/MariaDB) ===== */
    @Modifying
    @Query(value = "ALTER TABLE visiteur AUTO_INCREMENT = 1", nativeQuery = true)
    void resetAutoIncrement();
}
