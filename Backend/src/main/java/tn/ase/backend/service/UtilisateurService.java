package tn.ase.backend.service;

import tn.ase.backend.model.Utilisateur;

import java.util.List;
import java.util.Optional;

public interface UtilisateurService {
    Utilisateur saveUtilisateur(Utilisateur utilisateur);
    List<Utilisateur> getAllUtilisateurs();
    Optional<Utilisateur> getUtilisateurById(Long id);
    void deleteUtilisateur(Long id);
    Utilisateur updateUtilisateur(Long id, Utilisateur utilisateur);
}
