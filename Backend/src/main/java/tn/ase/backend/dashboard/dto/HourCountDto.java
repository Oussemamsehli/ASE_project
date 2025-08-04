package tn.ase.backend.dashboard.dto;

import lombok.*;
import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class HourCountDto {
    private LocalDateTime hour; // arrondie à l'heure
    private long count;
}
