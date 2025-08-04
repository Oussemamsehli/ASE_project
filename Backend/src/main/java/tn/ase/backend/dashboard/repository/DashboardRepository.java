package tn.ase.backend.dashboard.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import tn.ase.backend.model.Historique;

import java.util.List;

@Repository
public interface DashboardRepository extends JpaRepository<Historique, Long> {

    /* ====== KPIs (tout via JPQL pour ne pas toucher aux repos existants) ====== */

    // Visiteurs
    @Query("SELECT COUNT(v) FROM Visiteur v")
    long countVisiteurs();

    @Query("SELECT COUNT(v) FROM Visiteur v WHERE v.statut = tn.ase.backend.model.StatutVisiteur.Actif")
    long countVisiteursActifs();

    @Query("SELECT COUNT(v) FROM Visiteur v WHERE v.statut = tn.ase.backend.model.StatutVisiteur.Inactif")
    long countVisiteursInactifs();

    // Badges
    @Query("SELECT COUNT(b) FROM Badge b")
    long countBadges();

    @Query("SELECT COUNT(b) FROM Badge b WHERE b.statut = tn.ase.backend.model.StatutBadge.Disponible")
    long countBadgesDisponibles();

    @Query("SELECT COUNT(b) FROM Badge b WHERE b.statut = tn.ase.backend.model.StatutBadge.Attribue")
    long countBadgesAttribues();

    @Query("SELECT COUNT(b) FROM Badge b WHERE b.statut = tn.ase.backend.model.StatutBadge.Perdu")
    long countBadgesPerdus();

    @Query("SELECT COUNT(b) FROM Badge b WHERE b.statut = tn.ase.backend.model.StatutBadge.HorsService")
    long countBadgesHorsService();

    // Historiques ouverts (présents)
    @Query("SELECT COUNT(h) FROM Historique h WHERE h.dateSortie IS NULL")
    long countHistoriquesOuverts();

    /* ====== Datasets Dashboard ====== */

    // Présences actuelles + associations nécessaires
    @Query("""
         SELECT h FROM Historique h
         LEFT JOIN FETCH h.visiteur v
         LEFT JOIN FETCH h.badge b
         LEFT JOIN FETCH h.destination d
         WHERE h.dateSortie IS NULL
         ORDER BY h.dateEntree ASC
         """)
    List<Historique> findOpenWithJoins();

    // Entrées par heure sur 24h (native MariaDB/MySQL)
    @Query(value = """
    SELECT DATE_FORMAT(h.date_entree, '%Y-%m-%d %H:00:00') AS hour_bucket,
           COUNT(*) AS cnt
    FROM historique h
    WHERE h.date_entree >= (NOW() - INTERVAL 24 HOUR)
    GROUP BY hour_bucket
    ORDER BY hour_bucket
  """, nativeQuery = true)
    List<Object[]> entriesByHourLast24hNative();

    // Répartition par destination (période) – NULL => "Sans destination"
    @org.springframework.data.jpa.repository.Query(value = """
  SELECT COALESCE(d.nom, 'Sans destination') AS dest, COUNT(*) AS cnt
  FROM historique h
  LEFT JOIN destination d ON d.id = h.destination_id
  WHERE h.date_entree >= :from AND h.date_entree < :to
  GROUP BY dest
  ORDER BY cnt DESC
""", nativeQuery = true)
    java.util.List<Object[]> destinationShare(java.time.LocalDateTime from, java.time.LocalDateTime to);

    // Visites par jour (7j par défaut) – sur date_entree
    @org.springframework.data.jpa.repository.Query(value = """
  SELECT DATE(h.date_entree) AS jour, COUNT(*) AS cnt
  FROM historique h
  WHERE h.date_entree >= :from AND h.date_entree < :to
  GROUP BY jour
  ORDER BY jour
""", nativeQuery = true)
    java.util.List<Object[]> visitsByDay(java.time.LocalDateTime from, java.time.LocalDateTime to);

    // Overdue: historiques ouverts dépassant un seuil (minutes)
    @org.springframework.data.jpa.repository.Query(value = """
  SELECT h.id, v.id, v.nom, v.prenom, b.uid, d.nom, h.date_entree,
         TIMESTAMPDIFF(MINUTE, h.date_entree, NOW()) AS minutes_open
  FROM historique h
  LEFT JOIN visiteur v ON v.id = h.visiteur_id
  LEFT JOIN badge b ON b.id = h.badge_id
  LEFT JOIN destination d ON d.id = h.destination_id
  WHERE h.date_sortie IS NULL
    AND TIMESTAMPDIFF(MINUTE, h.date_entree, NOW()) >= :thresholdMin
  ORDER BY minutes_open DESC
""", nativeQuery = true)
    java.util.List<Object[]> overdueOpen(long thresholdMin);

    // Top visiteurs sur période
    @org.springframework.data.jpa.repository.Query(value = """
  SELECT v.id, v.nom, v.prenom, COUNT(*) AS visits
  FROM historique h
  JOIN visiteur v ON v.id = h.visiteur_id
  WHERE h.date_entree >= :from AND h.date_entree < :to
  GROUP BY v.id, v.nom, v.prenom
  ORDER BY visits DESC
  LIMIT :limit
""", nativeQuery = true)
    java.util.List<Object[]> topVisitors(java.time.LocalDateTime from, java.time.LocalDateTime to, int limit);

}

