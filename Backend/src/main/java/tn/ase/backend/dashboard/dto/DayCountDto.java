package tn.ase.backend.dashboard.dto;
import lombok.*;
import java.time.LocalDate;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DayCountDto {
    private LocalDate day;
    private long count;
}
