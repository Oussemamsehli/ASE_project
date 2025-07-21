// src/main/java/tn/ase/backend/controller/VisiteurController.java
package tn.ase.backend.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.ase.backend.controller.dto.ScanResult;
import tn.ase.backend.controller.dto.UpdateOpenEntryRequest;
import tn.ase.backend.model.Visiteur;
import tn.ase.backend.repository.VisiteurRepository;
import tn.ase.backend.service.VisiteurService;

import java.net.URI;
import java.util.List;

@CrossOrigin(origins = "http://localhost:4200", allowCredentials = "true")
@RestController
@RequestMapping("/api/visiteurs")
@RequiredArgsConstructor
public class VisiteurController {

    private final VisiteurService visiteurService;        // logique métier
    private final VisiteurRepository visiteurRepository;  // requêtes « vues »

    /* ================== LISTE ================== */

    /** Liste complète des visiteurs (badge préchargé pour l’UI) */
    @GetMapping
    public List<Visiteur> getAllVisiteurs() {
        return visiteurRepository.findAllWithBadge();
    }

    /* ================== CRUD ================== */

    /** GET - Un visiteur par ID */
    @GetMapping("/{id}")
    public ResponseEntity<Visiteur> getVisiteurById(@PathVariable Long id) {
        return visiteurService.getById(id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /**
     * POST - Créer un visiteur.
     * Query params optionnels: destinationId / badgeId.
     * Règle actuelle : ouvre une entrée immédiatement (géré dans le service).
     */
    @PostMapping
    public ResponseEntity<Visiteur> createVisiteur(@RequestBody Visiteur visiteur,
                                                   @RequestParam(required = false) Long destinationId,
                                                   @RequestParam(required = false) Long badgeId,
                                                   @RequestParam(defaultValue = "true") boolean enterNow) {
        Visiteur saved = visiteurService.create(visiteur, destinationId, badgeId);
        return ResponseEntity
                .created(URI.create("/api/visiteurs/" + saved.getId()))
                .body(saved);
    }

    /** PUT - Modifier un visiteur */
    @PutMapping("/{id}")
    public ResponseEntity<Visiteur> updateVisiteur(@PathVariable Long id,
                                                   @RequestBody Visiteur updatedVisiteur) {
        Visiteur saved = visiteurService.update(id, updatedVisiteur);
        return ResponseEntity.ok(saved);
    }

    /** DELETE - Supprimer (refusé si historique ouvert) */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteVisiteur(@PathVariable Long id) {
        visiteurService.delete(id);
        return ResponseEntity.noContent().build();
    }

    /* ============= MISE À JOUR DE L'ENTRÉE OUVERTE (badge/destination) ============= */

    /**
     * PATCH - Met à jour l’entrée OUVERTE du visiteur (badge et/ou destination),
     * sans créer un nouvel historique.
     */
    @PatchMapping("/{id}/open-entry")
    public ResponseEntity<ScanResult> updateOpenEntry(@PathVariable Long id,
                                                      @RequestBody UpdateOpenEntryRequest body) {
        ScanResult res = visiteurService.assignToOpenEntry(id, body.getDestinationId(), body.getBadgeId());
        return ResponseEntity.ok(res);
    }

    /* ================== VUES / RECHERCHE ================== */

    /** SEARCH - Rechercher par nom, prénom ou CIN */
    @GetMapping("/search")
    public List<Visiteur> searchVisiteurs(@RequestParam("query") String query) {
        String q = query == null ? "" : query.trim();
        if (q.isEmpty()) return visiteurRepository.findAllWithBadge();
        return visiteurRepository
                .findByNomContainingIgnoreCaseOrPrenomContainingIgnoreCaseOrCinContainingIgnoreCase(q, q, q);
    }

    /** GET - Visiteurs actuellement présents (actifs) */
    @GetMapping("/actifs")
    public List<Visiteur> getVisiteursActifs() {
        return visiteurRepository.findVisiteursActifs();
    }

    /* ================== LOOKUP / EXISTENCE ================== */

    /** GET - existe-t-il un visiteur avec ce CIN ? (lookup normalisé) */
    @GetMapping("/exists")
    public ResponseEntity<Boolean> existsByCin(@RequestParam String cin) {
        String c = cin == null ? "" : cin.trim();
        if (c.isEmpty()) return ResponseEntity.ok(false);
        return ResponseEntity.ok(visiteurRepository.findByCinNormalized(c).isPresent());
    }

    /** GET - récupérer un visiteur par CIN (lookup normalisé) */
    @GetMapping("/by-cin/{cin}")
    public ResponseEntity<Visiteur> getByCin(@PathVariable String cin) {
        String c = cin == null ? "" : cin.trim();
        if (c.isEmpty()) return ResponseEntity.badRequest().build();
        return visiteurRepository.findByCinNormalized(c)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
