package tn.ase.backend.dashboard.dto;
import lombok.*;
import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class OverdueRowDto {
    private Long historiqueId;
    private Long visiteurId;
    private String nom;
    private String prenom;
    private String badgeUid;
    private String destination;
    private LocalDateTime dateEntree;
    private long minutes; // durée écoulée
}