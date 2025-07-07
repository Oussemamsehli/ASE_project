package tn.ase.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.ase.backend.model.Badge;
import tn.ase.backend.model.StatutBadge;

import java.util.List;
import java.util.Optional;

public interface BadgeRepository extends JpaRepository<Badge, Long> {

    /* ==== Unicité / lookup par UID ==== */
    boolean existsByUid(String uid);
    Optional<Badge> findByUid(String uid);

    /* ==== Filtres par statut ==== */
    List<Badge> findByStatut(StatutBadge statut);

    /* ==== Compteurs ==== */
    long countByStatut(StatutBadge statut);

    /* ==== Badges liés à un visiteur ==== */
    @Query("SELECT b FROM Badge b WHERE b.visiteur.id = :visiteurId")
    List<Badge> findByVisiteurId(@Param("visiteurId") Long visiteurId);

    /* Variante pratique (schéma impose 0..1 badge/visiteur) */
    @Query("SELECT b FROM Badge b WHERE b.visiteur.id = :visiteurId")
    Optional<Badge> findOneByVisiteurId(@Param("visiteurId") Long visiteurId);

    /* ==== Badges libres par statut ==== */
    List<Badge> findByStatutAndVisiteurIsNull(StatutBadge statut);

    /* ==== Maintenance : détacher tous les visiteurs ==== */
    @Modifying
    @Query(value = "UPDATE badge SET visiteur_id = NULL", nativeQuery = true)
    void clearAllVisitorLinks();

    /* ==== Maintenance : remettre tous les badges à 'Disponible' et détacher ==== */
    @Modifying
    @Query(value = """
        UPDATE badge
        SET visiteur_id = NULL, statut = 'Disponible'
        WHERE visiteur_id IS NOT NULL OR statut = 'Attribue'
        """, nativeQuery = true)
    void resetAllStatusesToDisponible();
}
