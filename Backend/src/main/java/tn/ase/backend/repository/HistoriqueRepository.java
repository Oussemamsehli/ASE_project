package tn.ase.backend.repository;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;   // 👈 ajouté
import org.springframework.data.repository.query.Param;
import tn.ase.backend.model.Historique;
import tn.ase.backend.repository.projection.TopDestinationProjection;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface HistoriqueRepository extends JpaRepository<Historique, Long> {

    /* ===== Par visiteur ===== */
    List<Historique> findByVisiteurId(Long visiteurId);

    /* ===== Ouverts (dateSortie NULL) ===== */
    List<Historique> findByDateSortieIsNull();

    /* ===== Par période ===== */
    List<Historique> findByDateEntreeBetween(LocalDateTime from, LocalDateTime to);

    /* ===== Existence d’un historique ouvert ===== */
    boolean existsByVisiteurIdAndDateSortieIsNull(Long visiteurId);

    /* ===== Dernière entrée d’un visiteur ===== */
    Optional<Historique> findTopByVisiteurIdOrderByDateEntreeDesc(Long visiteurId);

    /* ===== Historique ouvert d’un visiteur (ambigüe si données corrompues) ===== */
    Optional<Historique> findByVisiteurIdAndDateSortieIsNull(Long visiteurId);

    /* ===== Variante claire : retourne le DERNIER ouvert (DESC) ===== */
    @Query("""
           SELECT h FROM Historique h
           WHERE h.visiteur.id = :visiteurId AND h.dateSortie IS NULL
           ORDER BY h.dateEntree DESC
           """)
    Optional<Historique> findOpenByVisiteurId(@Param("visiteurId") Long visiteurId);

    /* ===== Liste des ouverts (pour nettoyer si plusieurs existent) ===== */
    @Query("""
           SELECT h FROM Historique h
           WHERE h.visiteur.id = :visiteurId AND h.dateSortie IS NULL
           ORDER BY h.dateEntree DESC
           """)
    List<Historique> findAllOpensByVisiteurId(@Param("visiteurId") Long visiteurId);

    /* ===== Historique ouvert par badge (contrôle d’attribution) ===== */
    List<Historique> findByBadgeIdAndDateSortieIsNull(Long badgeId);

    /* ===== Récup détaillée avec fetch des associations ===== */
    @Query("""
           SELECT h FROM Historique h
           LEFT JOIN FETCH h.visiteur
           LEFT JOIN FETCH h.badge
           LEFT JOIN FETCH h.destination
           WHERE h.id = :id
           """)
    Optional<Historique> fetchDetailById(@Param("id") Long id);

    @Query("""
           SELECT h FROM Historique h
           LEFT JOIN FETCH h.badge
           LEFT JOIN FETCH h.destination
           WHERE h.visiteur.id = :visiteurId
           ORDER BY h.dateEntree DESC
           """)
    List<Historique> findAllByVisiteurIdWithRefs(@Param("visiteurId") Long visiteurId);

    /* ===== KPI / métriques simples ===== */
    long countByDateSortieIsNull();
    long countByDateEntreeBetween(LocalDateTime from, LocalDateTime to);
    long countByDateSortieBetween(LocalDateTime from, LocalDateTime to);

    /* ===== TOP DESTINATIONS (JPQL) ===== */
    @Query("""
        SELECT d.id AS destinationId, d.nom AS destination, COUNT(h.id) AS count
        FROM Historique h
        JOIN h.destination d
        WHERE h.dateEntree BETWEEN :from AND :to
        GROUP BY d.id, d.nom
        ORDER BY COUNT(h.id) DESC
        """)
    List<TopDestinationProjection> findTopDestinations(
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            Pageable pageable
    );

    /* ===== Maintenance : reset AUTO_INCREMENT (MySQL/MariaDB) ===== */
    @Modifying
    @Query(value = "ALTER TABLE historique AUTO_INCREMENT = 1", nativeQuery = true)
    void resetAutoIncrement();
}
