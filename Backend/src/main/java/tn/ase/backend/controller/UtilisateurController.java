package tn.ase.backend.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import tn.ase.backend.model.Utilisateur;
import tn.ase.backend.repository.UtilisateurRepository;
import tn.ase.backend.service.UtilisateurService;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/utilisateur") // ⬅️ C'était ça qui manquait !!
@RequiredArgsConstructor
public class UtilisateurController implements UtilisateurService {

    private final UtilisateurRepository utilisateurRepository;

    @Override
    @PostMapping
    public Utilisateur saveUtilisateur(@RequestBody Utilisateur utilisateur) {
        return utilisateurRepository.save(utilisateur);
    }

    @Override
    @GetMapping
    public List<Utilisateur> getAllUtilisateurs() {
        return utilisateurRepository.findAll();
    }

    @Override
    @GetMapping("/{id}")
    public Optional<Utilisateur> getUtilisateurById(@PathVariable Long id) {
        return utilisateurRepository.findById(id);
    }

    @Override
    @DeleteMapping("/{id}")
    public void deleteUtilisateur(@PathVariable Long id) {
        utilisateurRepository.deleteById(id);
    }

    @Override
    @PutMapping("/{id}")
    public Utilisateur updateUtilisateur(@PathVariable Long id, @RequestBody Utilisateur utilisateur) {
        return utilisateurRepository.findById(id).map(u -> {
            u.setNom(utilisateur.getNom());
            u.setPrenom(utilisateur.getPrenom());
            u.setEmail(utilisateur.getEmail());
            u.setMotDePasse(utilisateur.getMotDePasse());
            u.setRole(utilisateur.getRole());
            return utilisateurRepository.save(u);
        }).orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
    }
}
