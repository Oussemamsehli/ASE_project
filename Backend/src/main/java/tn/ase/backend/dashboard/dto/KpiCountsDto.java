package tn.ase.backend.dashboard.dto;

import lombok.*;
import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class KpiCountsDto {
    private long visiteursActifs;
    private BadgeKpi badges;
    private long visitesOuvertes;
    private long entriesToday;
    private long exitsToday;
    private double tauxUtilisationBadges;

    // Optionnel : utile au debug/front
    private LocalDateTime from;
    private LocalDateTime to;
}
