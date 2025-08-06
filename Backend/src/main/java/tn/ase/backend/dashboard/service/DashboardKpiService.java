package tn.ase.backend.dashboard.service;

import tn.ase.backend.dashboard.dto.KpiCountsDto;

import java.time.LocalDateTime;

public interface DashboardKpiService {
    /**
     * Calcule les KPIs sur la fenêtre [from, to].
     * - visiteursActifs : COUNT(visiteur WHERE statut = 'Actif')
     * - badges : COUNT(*) par statut
     * - visitesOuvertes : COUNT(historique WHERE date_sortie IS NULL)
     * - entriesToday / exitsToday : COUNT(historique WHERE date_entree/sortie BETWEEN from AND to)
     * - tauxUtilisationBadges : attribués / (attribués + disponibles)
     */
    KpiCountsDto getKpis(LocalDateTime from, LocalDateTime to);
}
