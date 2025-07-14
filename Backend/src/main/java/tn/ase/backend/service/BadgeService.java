package tn.ase.backend.service;

import tn.ase.backend.model.Badge;
import tn.ase.backend.model.StatutBadge;

import java.util.List;
import java.util.Optional;

public interface BadgeService {
    // ===== CRUD =====
    Badge saveBadge(Badge badge);
    List<Badge> getAllBadges();
    Optional<Badge> getBadgeById(Long id);
    void deleteBadge(Long id);
    Badge updateBadge(Long id, Badge badge);

    // ===== Lecture / filtres =====
    /** Utilisé par GET /api/badge/disponibles */
    List<Badge> listDisponibles();

    /** Optionnel : lecture par statut pour le front */
    List<Badge> getByStatut(StatutBadge statut);

    // ===== Attributions =====
    Badge assign(Long badgeId, Long visiteurId); // compat
    Badge assign(Long badgeId, Long visiteurId, Long destinationId, boolean enterNow); // compat
    Badge assign(Long badgeId, Long visiteurId, Long destinationId, boolean enterNow, boolean force); // version complète

    // ===== Autres actions =====
    Badge unassign(Long badgeId);
    Badge changeStatus(Long badgeId, StatutBadge newStatus);
}
