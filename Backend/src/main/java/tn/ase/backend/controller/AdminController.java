package tn.ase.backend.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.ase.backend.service.AdminMaintenanceService;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminMaintenanceService maintenance;

    /**
     * Endpoint réservé ADMIN : reset complet des visiteurs + historique
     */
    @PostMapping("/reset")
    @PreAuthorize("hasRole('ADMIN')") // Vérifie que l’utilisateur a le rôle ADMIN
    public ResponseEntity<Void> resetData() {
        maintenance.resetVisitorsAndHistory();
        return ResponseEntity.noContent().build();
    }
}
