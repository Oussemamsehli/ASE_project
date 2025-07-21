package tn.ase.backend.controller.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class TokenResponse {
    private String token;      // JWT
    private String role;       // ADMIN | AGENT
    private long   expiresAt;  // epoch millis
}
