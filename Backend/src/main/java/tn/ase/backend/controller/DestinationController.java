package tn.ase.backend.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.ase.backend.model.Destination;
import tn.ase.backend.service.DestinationService;

import java.util.List;

@CrossOrigin(origins = "http://localhost:4200", allowCredentials = "true")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class DestinationController {

    private final DestinationService destinationService;

    /** ✅ List — supporte /api/destinations et /api/destination */
    @GetMapping({"/destinations", "/destination"})
    public ResponseEntity<List<Destination>> getAll() {
        return ResponseEntity.ok(destinationService.getAllDestinations());
    }

    /** ✅ Get by id — pluriel/singulier */
    @GetMapping({"/destinations/{id}", "/destination/{id}"})
    public ResponseEntity<Destination> getById(@PathVariable Long id) {
        return destinationService.getDestinationById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /** ✅ Create — pluriel/singulier */
    @PostMapping({"/destinations", "/destination"})
    public ResponseEntity<Destination> create(@RequestBody Destination destination) {
        return ResponseEntity.ok(destinationService.saveDestination(destination));
    }

    /** ✅ Update — pluriel/singulier */
    @PutMapping({"/destinations/{id}", "/destination/{id}"})
    public ResponseEntity<Destination> update(@PathVariable Long id, @RequestBody Destination destination) {
        return ResponseEntity.ok(destinationService.updateDestination(id, destination));
    }

    /** ✅ Delete — pluriel/singulier */
    @DeleteMapping({"/destinations/{id}", "/destination/{id}"})
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        destinationService.deleteDestination(id);
        return ResponseEntity.noContent().build();
    }
}
