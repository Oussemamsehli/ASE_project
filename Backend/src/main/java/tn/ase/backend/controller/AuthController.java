package tn.ase.backend.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import tn.ase.backend.controller.dto.LoginRequest;
import tn.ase.backend.controller.dto.TokenResponse;
import tn.ase.backend.controller.dto.MeResponse;
import tn.ase.backend.model.Utilisateur;
import tn.ase.backend.repository.UtilisateurRepository;
import tn.ase.backend.service.security.JwtService;

import java.security.Principal;
import java.time.Instant;

@CrossOrigin(origins = "http://localhost:4200", allowCredentials = "true")
@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UtilisateurRepository utilisateurRepository;

    @PostMapping("/login")
    public ResponseEntity<TokenResponse> login(@RequestBody LoginRequest req) {
        System.out.println("AuthController - Tentative de login avec email: " + req.getEmail() + ", password: " + req.getPassword());
        try {
            Authentication auth = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(req.getEmail(), req.getPassword()));
            System.out.println("AuthController - Authentification réussie pour : " + req.getEmail());

            Utilisateur u = utilisateurRepository.findByEmail(req.getEmail())
                    .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));
            System.out.println("AuthController - Utilisateur trouvé: " + u.getEmail() + ", rôle: " + u.getRole().name());

            String role = u.getRole().name();
            String token = jwtService.generate(u.getEmail(), role);
            System.out.println("AuthController - Token généré: " + token);

            long expiresAt = Instant.now().toEpochMilli() + getExpirationFromConfig();
            return ResponseEntity.ok(new TokenResponse(token, role, expiresAt));
        } catch (Exception e) {
            System.out.println("AuthController - Erreur lors de l'authentification: " + e.getMessage());
            return ResponseEntity.status(401).body(new TokenResponse(null, null, 0));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<MeResponse> me(Principal principal) {
        System.out.println("AuthController - /me appelé avec principal: " + (principal != null ? principal.getName() : "null"));
        if (principal == null || principal.getName() == null) {
            return ResponseEntity.status(401).build();
        }
        Utilisateur u = utilisateurRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));
        return ResponseEntity.ok(new MeResponse(u.getEmail(), u.getRole().name()));
    }

    @org.springframework.beans.factory.annotation.Value("${app.jwt.expiration}")
    private long expirationMs;

    private long getExpirationFromConfig() {
        return expirationMs;
    }
}