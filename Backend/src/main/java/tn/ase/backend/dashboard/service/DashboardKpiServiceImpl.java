package tn.ase.backend.dashboard.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.ase.backend.dashboard.dto.BadgeKpi;
import tn.ase.backend.dashboard.dto.KpiCountsDto;
import tn.ase.backend.model.StatutBadge;
import tn.ase.backend.model.StatutVisiteur;
import tn.ase.backend.repository.BadgeRepository;
import tn.ase.backend.repository.HistoriqueRepository;
import tn.ase.backend.repository.VisiteurRepository;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class DashboardKpiServiceImpl implements DashboardKpiService {

    private final VisiteurRepository visiteurRepo;
    private final BadgeRepository badgeRepo;
    private final HistoriqueRepository histoRepo;

    @Override
    public KpiCountsDto getKpis(LocalDateTime from, LocalDateTime to) {
        // 1) Comptages visiteurs
        long visiteursActifs = visiteurRepo.countByStatut(StatutVisiteur.Actif);

        // 2) Comptages badges par statut
        long badgesDisponibles  = badgeRepo.countByStatut(StatutBadge.Disponible);
        long badgesAttribues    = badgeRepo.countByStatut(StatutBadge.Attribue);
        long badgesPerdus       = badgeRepo.countByStatut(StatutBadge.Perdu);
        long badgesHorsService  = badgeRepo.countByStatut(StatutBadge.HorsService);

        // 3) Visites ouvertes et flux du jour/période
        long visitesOuvertes = histoRepo.countByDateSortieIsNull();
        long entries         = histoRepo.countByDateEntreeBetween(from, to);
        long exits           = histoRepo.countByDateSortieBetween(from, to);

        // 4) Taux d'utilisation badges
        double denom = (double) (badgesAttribues + badgesDisponibles);
        double tauxUtilisation = denom == 0.0 ? 0.0 : (badgesAttribues / denom);

        return KpiCountsDto.builder()
                .visiteursActifs(visiteursActifs)
                .badges(BadgeKpi.builder()
                        .disponibles(badgesDisponibles)
                        .attribues(badgesAttribues)
                        .perdus(badgesPerdus)
                        .horsService(badgesHorsService)
                        .build())
                .visitesOuvertes(visitesOuvertes)
                .entriesToday(entries)
                .exitsToday(exits)
                .tauxUtilisationBadges(round2(tauxUtilisation))
                .from(from)
                .to(to)
                .build();
    }

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
