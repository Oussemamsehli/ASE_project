package tn.ase.backend.dashboard.dto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class KpisDto {
    private long totalVisiteurs;
    private long visiteursActifs;
    private long visiteursInactifs;

    private long totalBadges;
    private long badgesDisponibles;
    private long badgesAttribues;
    private long badgesPerdus;
    private long badgesHorsService;

    private long historiquesOuverts; // visiteurs actuellement présents
}
