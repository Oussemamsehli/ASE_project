package tn.ase.backend.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.ase.backend.model.Badge;
import tn.ase.backend.model.StatutBadge;
import tn.ase.backend.service.BadgeService;

import java.util.List;

@RestController
@RequestMapping("/api/badge")
@RequiredArgsConstructor
@CrossOrigin(
        origins = "http://localhost:4200",
        allowedHeaders = "*",
        methods = {
                RequestMethod.GET,
                RequestMethod.POST,
                RequestMethod.PUT,
                RequestMethod.DELETE,
                RequestMethod.PATCH,
                RequestMethod.OPTIONS
        }
)
public class BadgeController {

    private final BadgeService badgeService;

    @PostMapping
    public ResponseEntity<Badge> createBadge(@RequestBody Badge badge) {
        return ResponseEntity.ok(badgeService.saveBadge(badge));
    }

    /** Liste complète */
    @GetMapping
    public ResponseEntity<List<Badge>> getAllBadges() {
        return ResponseEntity.ok(badgeService.getAllBadges());
    }

    /** 🔧 Nouveau : badges disponibles pour l’affectation */
    @GetMapping("/disponibles")
    public ResponseEntity<List<Badge>> getDisponibles() {
        return ResponseEntity.ok(badgeService.getByStatut(StatutBadge.Disponible));
    }

    /** Lecture par id (laisser après les routes spécifiques pour éviter 400) */
    @GetMapping("/{id}")
    public ResponseEntity<Badge> getBadgeById(@PathVariable Long id) {
        return badgeService.getBadgeById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<Badge> updateBadge(@PathVariable Long id, @RequestBody Badge badge) {
        return ResponseEntity.ok(badgeService.updateBadge(id, badge));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBadge(@PathVariable Long id) {
        badgeService.deleteBadge(id);
        return ResponseEntity.noContent().build();
    }

    // PATCH /api/badge/{id}/assign?visiteurId=25&destinationId=2&enterNow=true&force=true
    @PatchMapping("/{id}/assign")
    public ResponseEntity<Badge> assign(
            @PathVariable Long id,
            @RequestParam Long visiteurId,
            @RequestParam(required = false) Long destinationId,
            @RequestParam(defaultValue = "true") boolean enterNow,
            @RequestParam(defaultValue = "false") boolean force
    ) {
        return ResponseEntity.ok(badgeService.assign(id, visiteurId, destinationId, enterNow, force));
    }

    @PatchMapping("/{id}/unassign")
    public ResponseEntity<Badge> unassign(@PathVariable Long id) {
        return ResponseEntity.ok(badgeService.unassign(id));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<Badge> changeStatus(@PathVariable Long id, @RequestParam StatutBadge statut) {
        return ResponseEntity.ok(badgeService.changeStatus(id, statut));
    }
}
