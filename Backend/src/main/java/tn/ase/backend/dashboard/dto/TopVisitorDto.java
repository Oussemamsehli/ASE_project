package tn.ase.backend.dashboard.dto;
import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TopVisitorDto {
    private Long visiteurId;
    private String nom;
    private String prenom;
    private long visits;
}