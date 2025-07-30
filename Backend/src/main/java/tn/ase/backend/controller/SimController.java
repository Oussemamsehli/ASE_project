package tn.ase.backend.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.ase.backend.controller.dto.ScanResult;
import tn.ase.backend.service.VisiteurService;

@CrossOrigin(origins = "http://localhost:4200", allowCredentials = "true")
@RestController
@RequestMapping("/api/sim")
@RequiredArgsConstructor
public class SimController {

    private final VisiteurService visiteurService;

    /**
     * Simule un "scan" par CIN.
     * - Si un historique est ouvert -> enregistre SORTIE
     * - Sinon -> ouvre ENTREE (destinationId / badgeId sont optionnels)
     */
    @PostMapping("/scan")
    public ResponseEntity<?> scan(@RequestParam String cin,
                                  @RequestParam(required = false) Long destinationId,
                                  @RequestParam(required = false) Long badgeId) {
        try {
            ScanResult res = visiteurService.togglePresenceByCin(cin, destinationId, badgeId);
            return ResponseEntity.ok(res);
        } catch (IllegalArgumentException ex) {
            // ex: "CIN obligatoire" ou "VISITEUR_INCONNU"
            return ResponseEntity.badRequest().body(new ScanResult("ERREUR", null, cin, null, ex.getMessage()));
        } catch (IllegalStateException ex) {
            // ex: "Badge déjà attribué à un autre visiteur"
            return ResponseEntity.status(409).body(new ScanResult("CONFLIT", null, cin, null, ex.getMessage()));
        }
    }
}
