// src/main/java/tn/ase/backend/service/HistoriqueServiceImpl.java
package tn.ase.backend.service;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import tn.ase.backend.model.Badge;
import tn.ase.backend.model.Destination;
import tn.ase.backend.model.Historique;
import tn.ase.backend.model.StatutBadge;
import tn.ase.backend.model.StatutVisiteur;
import tn.ase.backend.model.Visiteur;
import tn.ase.backend.repository.BadgeRepository;
import tn.ase.backend.repository.DestinationRepository;
import tn.ase.backend.repository.HistoriqueRepository;
import tn.ase.backend.repository.VisiteurRepository;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class HistoriqueServiceImpl implements HistoriqueService {

    private final HistoriqueRepository repo;
    private final VisiteurRepository visiteurRepo;
    private final DestinationRepository destinationRepo;
    private final BadgeRepository badgeRepo;

    /* ===================== CRUD / BASE ===================== */

    @Override
    public Historique saveHistorique(Historique h) {
        // Date d’entrée par défaut
        if (h.getDateEntree() == null) {
            h.setDateEntree(LocalDateTime.now());
        }
        // Ouverture => visiteur Actif
        Visiteur v = h.getVisiteur();
        if (v != null) {
            v.setStatut(StatutVisiteur.Actif);
            visiteurRepo.save(v);
        }
        computeDurationIfPossible(h);
        return repo.save(h);
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public List<Historique> getAllHistoriques() {
        return repo.findAll();
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public Optional<Historique> getHistoriqueById(Long id) {
        return repo.findById(id);
    }

    @Override
    public void deleteHistorique(Long id) {
        if (!repo.existsById(id)) {
            throw new IllegalArgumentException("Historique introuvable: " + id);
        }
        repo.deleteById(id);
    }

    @Override
    public Historique updateHistorique(Long id, Historique updated) {
        Historique h = repo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Historique introuvable: " + id));

        h.setDateEntree(updated.getDateEntree());
        h.setDateSortie(updated.getDateSortie());
        h.setBadge(updated.getBadge());
        h.setDestination(updated.getDestination());
        h.setVisiteur(updated.getVisiteur());

        computeDurationIfPossible(h);
        Historique saved = repo.save(h);

        // Si on vient de fermer -> appliquer la politique de sortie
        if (saved.getDateSortie() != null) {
            onCloseHistory(saved);
        }
        return saved;
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public List<Historique> getHistoriquesByVisiteurId(Long visiteurId) {
        // IMPORTANT: on valide l’existence du visiteur pour éviter un 500 côté controller
        if (!visiteurRepo.existsById(visiteurId)) {
            throw new IllegalArgumentException("Visiteur introuvable: " + visiteurId);
        }
        return repo.findByVisiteurId(visiteurId);
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public Page<Historique> getAllHistoriquesPaged(Pageable pageable) {
        return repo.findAll(pageable);
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public List<Historique> getOpenHistoriques() {
        return repo.findByDateSortieIsNull();
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public List<Historique> getByDateRange(LocalDateTime from, LocalDateTime to) {
        return (from == null || to == null) ? Collections.emptyList()
                : repo.findByDateEntreeBetween(from, to);
    }

    /* ===================== MÉTIER ===================== */

    @Override
    public Historique closeHistorique(Long id, LocalDateTime dateSortie) {
        Historique h = repo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Historique introuvable: " + id));

        h.setDateSortie(dateSortie != null ? dateSortie : LocalDateTime.now());
        computeDurationIfPossible(h);
        Historique saved = repo.save(h);

        // Politique de sortie
        onCloseHistory(saved);
        return saved;
    }

    /**
     * Définit/Met à jour la destination sur l’historique OUVERT du visiteur.
     * S'il n'existe pas d'historique ouvert, on en ouvre un nouveau (dateEntree = now).
     */
    @Override
    public Historique setDestinationForOpen(Long visiteurId, Long destinationId) {
        Visiteur visiteur = visiteurRepo.findById(visiteurId)
                .orElseThrow(() -> new IllegalArgumentException("Visiteur introuvable: " + visiteurId));

        Destination destination = destinationRepo.findById(destinationId)
                .orElseThrow(() -> new IllegalArgumentException("Destination introuvable: " + destinationId));

        // Historique ouvert (il ne doit y en avoir qu’un)
        Optional<Historique> opt = repo.findByVisiteurIdAndDateSortieIsNull(visiteurId);

        Historique h = opt.orElseGet(() -> {
            Historique n = new Historique();
            n.setVisiteur(visiteur);
            n.setDateEntree(LocalDateTime.now());

            // Si le visiteur a un badge, on le relie à l’historique
            Badge b = visiteur.getBadge();
            if (b != null) {
                n.setBadge(b);
                // Au besoin, s’assurer que le statut du badge est bien "Attribue"
                if (b.getStatut() != StatutBadge.Attribue) {
                    b.setStatut(StatutBadge.Attribue);
                    badgeRepo.save(b);
                }
            }

            // Ouverture => visiteur Actif
            visiteur.setStatut(StatutVisiteur.Actif);
            visiteurRepo.save(visiteur);

            return n;
        });

        h.setDestination(destination);
        computeDurationIfPossible(h);
        return repo.save(h);
    }

    /* ===================== Helpers ===================== */

    /**
     * À appeler quand un historique est fermé :
     * - Libérer le badge (visiteur=null, statut=Disponible)
     * - Si plus aucune entrée ouverte pour ce visiteur → Inactif
     */
    private void onCloseHistory(Historique h) {
        // Libérer le badge
        Badge b = h.getBadge();
        if (b != null) {
            b.setVisiteur(null);
            b.setStatut(StatutBadge.Disponible);
            badgeRepo.save(b);
        }

        // Statut visiteur
        Visiteur v = h.getVisiteur();
        if (v != null) {
            boolean hasOpen = repo.existsByVisiteurIdAndDateSortieIsNull(v.getId());
            if (!hasOpen) {
                v.setStatut(StatutVisiteur.Inactif);
                visiteurRepo.save(v);
            }
        }
    }

    private void computeDurationIfPossible(Historique h) {
        LocalDateTime in = h.getDateEntree();
        LocalDateTime out = h.getDateSortie();
        if (in != null && out != null) {
            h.setDuree(out.isBefore(in) ? Duration.ZERO : Duration.between(in, out));
        } else {
            h.setDuree(null);
        }
    }
}
