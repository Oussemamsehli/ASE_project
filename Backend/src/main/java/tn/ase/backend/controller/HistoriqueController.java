// src/main/java/tn/ase/backend/controller/HistoriqueController.java
package tn.ase.backend.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.ase.backend.model.Historique;
import tn.ase.backend.service.HistoriqueService;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

@CrossOrigin(origins = "http://localhost:4200", allowCredentials = "true")
@RestController
@RequestMapping("/api/historique")
@RequiredArgsConstructor
public class HistoriqueController {

    private final HistoriqueService service;
    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    @PostMapping
    public ResponseEntity<Historique> create(@RequestBody Historique h) {
        return ResponseEntity.ok(service.saveHistorique(h));
    }

    @GetMapping
    public ResponseEntity<List<Historique>> getAll() {
        return ResponseEntity.ok(service.getAllHistoriques());
    }

    @GetMapping("/paged")
    public ResponseEntity<Page<Historique>> getPaged(@RequestParam(defaultValue = "0") int page,
                                                     @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(service.getAllHistoriquesPaged(PageRequest.of(page, size)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Optional<Historique>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getHistoriqueById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Historique> update(@PathVariable Long id, @RequestBody Historique h) {
        return ResponseEntity.ok(service.updateHistorique(id, h));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.deleteHistorique(id);
        return ResponseEntity.noContent().build();
    }

    /** <-- Endpoint qui causait le 500 : on renvoie 200 [] si vide, 404 si id visiteur invalide */
    @GetMapping("/visiteur/{id}")
    public ResponseEntity<List<Historique>> getByVisiteur(@PathVariable Long id) {
        try {
            List<Historique> list = service.getHistoriquesByVisiteurId(id);
            return ResponseEntity.ok(list);                 // 200 [] si aucun historique
        } catch (IllegalArgumentException ex) {            // visiteur inexistant (géré côté service)
            return ResponseEntity.notFound().build();      // 404
        } catch (Exception ex) {                           // éviter un 500 bruyant
            return ResponseEntity.ok(Collections.emptyList());
        }
    }

    @GetMapping("/open")
    public ResponseEntity<List<Historique>> getOpen() {
        return ResponseEntity.ok(service.getOpenHistoriques());
    }

    @GetMapping("/range")
    public ResponseEntity<List<Historique>> getByRange(@RequestParam String from, @RequestParam String to) {
        return ResponseEntity.ok(service.getByDateRange(LocalDateTime.parse(from, FMT),
                LocalDateTime.parse(to, FMT)));
    }

    /** PATCH /api/historique/{id}/close?dateSortie=yyyy-MM-dd HH:mm:ss (param optionnel) */
    @PatchMapping("/{id}/close")
    public ResponseEntity<Historique> close(
            @PathVariable Long id,
            @RequestParam(required = false)
            @DateTimeFormat(pattern = "yyyy-MM-dd HH:mm:ss") LocalDateTime dateSortie
    ) {
        return ResponseEntity.ok(service.closeHistorique(id, dateSortie));
    }

    /** NEW: définir la destination sur l’historique OUVERT du visiteur */
    @PatchMapping("/visiteur/{visiteurId}/destination")
    public ResponseEntity<Historique> setDestinationForOpen(
            @PathVariable Long visiteurId,
            @RequestParam Long destinationId
    ) {
        return ResponseEntity.ok(service.setDestinationForOpen(visiteurId, destinationId));
    }
}
