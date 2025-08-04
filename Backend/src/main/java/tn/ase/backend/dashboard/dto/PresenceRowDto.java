package tn.ase.backend.dashboard.dto;

import lombok.*;
import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PresenceRowDto {
    private Long historiqueId;
    private Long visiteurId;
    private String nom;
    private String prenom;
    private String badgeUid;      // peut être null
    private String destination;   // peut être null
    private LocalDateTime dateEntree;
}
