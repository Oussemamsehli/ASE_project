package tn.ase.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.ase.backend.model.Utilisateur;

import java.util.Optional;

public interface UtilisateurRepository extends JpaRepository<Utilisateur, Long> {
    Optional<Utilisateur> findByEmail(String email);
    boolean existsByEmail(String email);
}
