package tn.ase.backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.ase.backend.model.Destination;
import tn.ase.backend.repository.DestinationRepository;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class DestinationServiceImpl implements DestinationService {

    private final DestinationRepository destinationRepository;

    @Override
    public Destination saveDestination(Destination destination) {
        // Petit nettoyage
        if (destination.getNom() != null) {
            destination.setNom(destination.getNom().trim());
        }
        if (destination.getDescription() != null) {
            destination.setDescription(destination.getDescription().trim());
        }

        // Si on t’envoie un id inexistant, on force la création
        if (destination.getId() != null && !destinationRepository.existsById(destination.getId())) {
            destination.setId(null);
        }
        return destinationRepository.save(destination);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Destination> getAllDestinations() {
        // si tu veux un tri par nom
        return destinationRepository.findAllByOrderByNomAsc();
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Destination> getDestinationById(Long id) {
        return destinationRepository.findById(id);
    }

    @Override
    public Destination updateDestination(Long id, Destination destination) {
        Destination existing = destinationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Destination introuvable: " + id));

        if (destination.getNom() != null) {
            existing.setNom(destination.getNom().trim());
        }
        if (destination.getDescription() != null) {
            existing.setDescription(destination.getDescription().trim());
        }

        return destinationRepository.save(existing);
    }

    @Override
    public void deleteDestination(Long id) {
        if (!destinationRepository.existsById(id)) {
            throw new IllegalArgumentException("Destination introuvable: " + id);
        }
        destinationRepository.deleteById(id);
    }
}
