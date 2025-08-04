package tn.ase.backend.dashboard.dto;
import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DestinationShareDto {
    private String destination; // peut être "Sans destination"
    private long count;
}