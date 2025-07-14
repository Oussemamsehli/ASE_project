package tn.ase.backend.service;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.ase.backend.controller.dto.ScanResult;
import tn.ase.backend.model.*;
import tn.ase.backend.repository.BadgeRepository;
import tn.ase.backend.repository.DestinationRepository;
import tn.ase.backend.repository.HistoriqueRepository;
import tn.ase.backend.repository.VisiteurRepository;
import tn.ase.backend.service.VisiteurService;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class VisiteurServiceImpl implements VisiteurService {

    private final VisiteurRepository visiteurRepo;
    private final HistoriqueRepository historiqueRepo;
    private final BadgeRepository badgeRepo;
    private final DestinationRepository destinationRepo;

    /* ================== CRUD ================== */

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public List<Visiteur> getAll() {
        return visiteurRepo.findAll();
        // return visiteurRepo.findAllWithBadge(); // si tu préfères précharger badge
    }

    @Override
    @Transactional(Transactional.TxType.SUPPORTS)
    public Optional<Visiteur> getById(Long id) {
        return visiteurRepo.findById(id);
    }

    @Override
    public Visiteur create(Visiteur visiteur) {
        return create(visiteur, null, null);
    }

    @Override
    public Visiteur create(Visiteur visiteur, Long destinationId, Long badgeId) {
        if (visiteur.getCin() == null || visiteur.getCin().trim().isEmpty())
            throw new IllegalArgumentException("CIN obligatoire");
        final String cin = visiteur.getCin().trim();
        if (visiteurRepo.existsByCin(cin))
            throw new IllegalStateException("Un visiteur avec ce CIN existe déjà");
        visiteur.setCin(cin);

        if (visiteur.getNom() == null || visiteur.getNom().trim().isEmpty())
            throw new IllegalArgumentException("Nom obligatoire");
        if (visiteur.getPrenom() == null || visiteur.getPrenom().trim().isEmpty())
            throw new IllegalArgumentException("Prénom obligatoire");

        if (visiteur.getStatut() == null) visiteur.setStatut(StatutVisiteur.Actif);

        Visiteur saved = visiteurRepo.save(visiteur);

        Destination destination = null;
        if (destinationId != null) {
            destination = destinationRepo.findById(destinationId)
                    .orElseThrow(() -> new IllegalArgumentException("Destination introuvable: " + destinationId));
        }

        Badge badge = null;
        if (badgeId != null) {
            badge = badgeRepo.findById(badgeId)
                    .orElseThrow(() -> new IllegalArgumentException("Badge introuvable: " + badgeId));
            if (badge.getStatut() == StatutBadge.Attribue &&
                    badge.getVisiteur() != null &&
                    !badge.getVisiteur().getId().equals(saved.getId())) {
                throw new IllegalStateException("Badge déjà attribué");
            }
            badge.setVisiteur(saved);
            badge.setStatut(StatutBadge.Attribue);
            badgeRepo.save(badge);
            saved.setBadge(badge);
        }

        Historique h = Historique.builder()
                .visiteur(saved)
                .badge(badge)
                .destination(destination)
                .dateEntree(LocalDateTime.now())
                .build();
        historiqueRepo.save(h);

        if (saved.getHistoriques() != null) saved.getHistoriques().add(h);

        saved.setStatut(StatutVisiteur.Actif);
        visiteurRepo.save(saved);

        return saved;
    }

    @Override
    public Visiteur update(Long id, Visiteur updated) {
        Visiteur existing = visiteurRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Visiteur introuvable: " + id));

        if (updated.getCin() == null || updated.getCin().trim().isEmpty())
            throw new IllegalArgumentException("CIN obligatoire");

        String newCin = updated.getCin().trim();
        if (!newCin.equals(existing.getCin()) && visiteurRepo.existsByCin(newCin))
            throw new IllegalStateException("Un autre visiteur possède déjà ce CIN");

        existing.setNom(updated.getNom());
        existing.setPrenom(updated.getPrenom());
        existing.setCin(newCin);
        existing.setDateNaissance(updated.getDateNaissance());
        if (updated.getStatut() != null) existing.setStatut(updated.getStatut());

        return visiteurRepo.save(existing);
    }

    @Override
    public void delete(Long id) {
        Visiteur v = visiteurRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Visiteur introuvable: " + id));

        if (historiqueRepo.existsByVisiteurIdAndDateSortieIsNull(id))
            throw new IllegalStateException("Suppression impossible: historique ouvert.");

        if (v.getBadge() != null) {
            Badge b = v.getBadge();
            b.setVisiteur(null);
            b.setStatut(StatutBadge.Disponible);
            badgeRepo.save(b);
            v.setBadge(null);
        }

        visiteurRepo.deleteById(id);
    }

    /* ================== Simulateur / Scan CIN (toggle) ================== */

    @Override
    public ScanResult togglePresenceByCin(String rawCin, Long destinationId, Long badgeId) {
        if (rawCin == null || rawCin.trim().isEmpty())
            throw new IllegalArgumentException("CIN obligatoire");
        final String cin = rawCin.trim();

        // 1) Visiteur (lookup robuste)
        Visiteur v = visiteurRepo.findByCinNormalized(cin)
                .orElseThrow(() -> new IllegalArgumentException("VISITEUR_INCONNU"));

        // 2) Sécuriser : si >1 historiques ouverts, on ferme les plus anciens
        List<Historique> opens = historiqueRepo.findAllOpensByVisiteurId(v.getId());
        if (opens.size() > 1) {
            // On garde le plus récent ouvert, on clôt le reste immédiatement
            for (int i = 1; i < opens.size(); i++) {
                Historique toClose = opens.get(i);
                LocalDateTime now = LocalDateTime.now();
                toClose.setDateSortie(now);
                if (toClose.getDateEntree() != null) {
                    Duration d = Duration.between(toClose.getDateEntree(), now);
                    toClose.setDuree(d);
                    // toClose.setDureeSeconds(d.getSeconds()); // si tu as ce champ
                }
                historiqueRepo.save(toClose);
            }
        }

        // Dernier ouvert (après nettoyage)
        Optional<Historique> ouvertOpt = opens.isEmpty()
                ? historiqueRepo.findOpenByVisiteurId(v.getId())
                : Optional.of(opens.get(0)); // déjà trié DESC

        if (ouvertOpt.isEmpty()) {
            /* ===== ENTREE ===== */
            Destination dest = null;
            if (destinationId != null) {
                dest = destinationRepo.findById(destinationId)
                        .orElseThrow(() -> new IllegalArgumentException("Destination introuvable: " + destinationId));
            }

            Badge badge = null;
            if (badgeId != null) {
                badge = badgeRepo.findById(badgeId)
                        .orElseThrow(() -> new IllegalArgumentException("Badge introuvable: " + badgeId));

                if (badge.getStatut() == StatutBadge.Attribue &&
                        badge.getVisiteur() != null &&
                        !badge.getVisiteur().getId().equals(v.getId())) {
                    throw new IllegalStateException("Badge déjà attribué à un autre visiteur");
                }

                // Vérifier que ce badge n’est pas déjà dans un historique ouvert
                List<Historique> ouvertsAvecBadge = historiqueRepo.findByBadgeIdAndDateSortieIsNull(badge.getId());
                if (!ouvertsAvecBadge.isEmpty()) {
                    throw new IllegalStateException("Ce badge est déjà utilisé dans un historique ouvert");
                }

                badge.setVisiteur(v);
                badge.setStatut(StatutBadge.Attribue);
                badgeRepo.save(badge);
                v.setBadge(badge);
            }

            Historique h = Historique.builder()
                    .visiteur(v)
                    .badge(badge)
                    .destination(dest)
                    .dateEntree(LocalDateTime.now())
                    .build();
            historiqueRepo.save(h);

            v.setStatut(StatutVisiteur.Actif);
            visiteurRepo.save(v);

            return new ScanResult("ENTREE", v.getId(), v.getCin(), h.getId(), "Entrée enregistrée");
        }

        /* ===== SORTIE ===== */
        Historique h = ouvertOpt.get();
        LocalDateTime now = LocalDateTime.now();
        h.setDateSortie(now);
        if (h.getDateEntree() != null) {
            Duration d = Duration.between(h.getDateEntree(), now);
            h.setDuree(d);                 // si tu stockes Duration (+ converter)
            // h.setDureeSeconds(d.getSeconds()); // si tu as aussi le champ Long
        } else {
            h.setDuree(null);
        }
        historiqueRepo.save(h);

        // Si plus aucune entrée ouverte → Inactif + libération badge
        boolean encoreOuvert = historiqueRepo.existsByVisiteurIdAndDateSortieIsNull(v.getId());
        if (!encoreOuvert) {
            v.setStatut(StatutVisiteur.Inactif);

            Badge toRelease = v.getBadge();
            if (toRelease == null && h.getBadge() != null) toRelease = h.getBadge();

            if (toRelease != null) {
                toRelease.setVisiteur(null);
                toRelease.setStatut(StatutBadge.Disponible);
                badgeRepo.save(toRelease);
                if (v.getBadge() != null && v.getBadge().getId().equals(toRelease.getId())) {
                    v.setBadge(null);
                }
            }
            visiteurRepo.save(v);
        }

        return new ScanResult("SORTIE", v.getId(), v.getCin(), h.getId(), "Sortie enregistrée");
    }


    public ScanResult assignToOpenEntry(Long visiteurId, Long destinationId, Long badgeId) {
        Visiteur v = visiteurRepo.findById(visiteurId)
                .orElseThrow(() -> new IllegalArgumentException("Visiteur introuvable"));

        // 1) Trouver l'entrée ouverte
        Historique h = historiqueRepo.findOpenByVisiteurId(v.getId())
                .orElseThrow(() -> new IllegalStateException("Aucune entrée ouverte pour ce visiteur"));

        // 2) Destination (optionnelle)
        if (destinationId != null) {
            Destination dest = destinationRepo.findById(destinationId)
                    .orElseThrow(() -> new IllegalArgumentException("Destination introuvable"));
            h.setDestination(dest);
        }

        // 3) Badge (optionnel)
        if (badgeId != null) {
            Badge newBadge = badgeRepo.findById(badgeId)
                    .orElseThrow(() -> new IllegalArgumentException("Badge introuvable"));

            // Conflits : badge déjà attribué à un autre / déjà utilisé dans un historique ouvert
            if (newBadge.getVisiteur() != null && !newBadge.getVisiteur().getId().equals(v.getId())) {
                throw new IllegalStateException("Badge déjà attribué à un autre visiteur");
            }
            if (!historiqueRepo.findByBadgeIdAndDateSortieIsNull(newBadge.getId()).isEmpty()) {
                throw new IllegalStateException("Badge en cours d'utilisation dans un autre historique");
            }

            // Libérer l'ancien badge du visiteur si différent
            Badge old = v.getBadge();
            if (old != null && !old.getId().equals(newBadge.getId())) {
                old.setVisiteur(null);
                old.setStatut(StatutBadge.Disponible);
                badgeRepo.save(old);
            }

            // Attribuer le nouveau
            newBadge.setVisiteur(v);
            newBadge.setStatut(StatutBadge.Attribue);
            badgeRepo.save(newBadge);

            v.setBadge(newBadge);
            h.setBadge(newBadge);
        }

        // Sauvegardes
        visiteurRepo.save(v);
        historiqueRepo.save(h);

        return new ScanResult("ENTREE_MAJ", v.getId(), v.getCin(), h.getId(),
                "Entrée ouverte mise à jour (badge/destination).");
    }
}
