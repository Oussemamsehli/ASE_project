package tn.ase.backend.controller.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class MeResponse {
    private String email;
    private String role;   // ADMIN | AGENT
}
