package tn.ase.backend.dashboard.dto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class BadgeKpi {
    private long disponibles;
    private long attribues;
    private long perdus;
    private long horsService;
}
