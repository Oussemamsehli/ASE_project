package tn.ase.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.ase.backend.model.Destination;

import java.util.List;

public interface DestinationRepository extends JpaRepository<Destination, Long> {
    /** Renvoie toutes les destinations triées par nom (asc). */
    List<Destination> findAllByOrderByNomAsc();

}
