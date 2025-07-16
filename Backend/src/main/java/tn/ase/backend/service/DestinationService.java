// src/main/java/tn/ase/backend/service/DestinationService.java
package tn.ase.backend.service;

import tn.ase.backend.model.Destination;

import java.util.List;
import java.util.Optional;

public interface DestinationService {
    List<Destination> getAllDestinations();          // triées par nom, par ex.
    Optional<Destination> getDestinationById(Long id);
    Destination saveDestination(Destination d);
    Destination updateDestination(Long id, Destination d);
    void deleteDestination(Long id);
}
