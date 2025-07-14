package tn.ase.backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.ase.backend.exception.BusinessException;
import tn.ase.backend.model.*;
import tn.ase.backend.repository.BadgeRepository;
import tn.ase.backend.repository.DestinationRepository;
import tn.ase.backend.repository.HistoriqueRepository;
import tn.ase.backend.repository.VisiteurRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class BadgeServiceImpl implements BadgeService {

    private final BadgeRepository badgeRepository;
    private final VisiteurRepository visiteurRepository;
    private final HistoriqueRepository historiqueRepository;
    private final DestinationRepository destinationRepository;

    // ================== CRUD ==================

    @Override
    public Badge saveBadge(Badge badge) {
        if (badge.getUid() == null || badge.getUid().trim().isEmpty()) {
            throw new BusinessException("UID obligatoire");
        }
        badge.setUid(badge.getUid().trim());
        if (badge.getStatut() == null) badge.setStatut(StatutBadge.Disponible);
        return badgeRepository.save(badge);
    }

    @Override public List<Badge> getAllBadges() { return badgeRepository.findAll(); }
    @Override public Optional<Badge> getBadgeById(Long id) { return badgeRepository.findById(id); }
    @Override public void deleteBadge(Long id) { badgeRepository.deleteById(id); }

    @Override
    public Badge updateBadge(Long id, Badge patch) {
        return badgeRepository.findById(id).map(b -> {
            if (patch.getUid() != null) b.setUid(patch.getUid().trim());
            if (patch.getStatut() != null) b.setStatut(patch.getStatut());
            return badgeRepository.save(b);
        }).orElseThrow(() -> new BusinessException("Badge non trouvé"));
    }

    // ================== LECTURE / FILTRES ==================

    @Override
    @Transactional(readOnly = true)
    public List<Badge> listDisponibles() {
        // uniquement les badges "Disponible" ET non liés à un visiteur
        return badgeRepository.findByStatutAndVisiteurIsNull(StatutBadge.Disponible);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Badge> getByStatut(StatutBadge statut) {
        return badgeRepository.findByStatut(statut);
    }

    // ================== ATTRIBUTION ==================

    @Override
    public Badge assign(Long badgeId, Long visiteurId) {
        return assign(badgeId, visiteurId, null, true, false);
    }

    @Override
    public Badge assign(Long badgeId, Long visiteurId, Long destinationId, boolean enterNow) {
        return assign(badgeId, visiteurId, destinationId, enterNow, false);
    }

    @Override
    public Badge assign(Long badgeId, Long visiteurId, Long destinationId, boolean enterNow, boolean force) {
        Badge badge = badgeRepository.findById(badgeId)
                .orElseThrow(() -> new BusinessException("Badge introuvable"));

        if (badge.getStatut() != StatutBadge.Disponible) {
            throw new BusinessException("Badge non disponible");
        }
        if (badge.getVisiteur() != null) {
            throw new BusinessException("Badge déjà lié à un visiteur");
        }

        Visiteur visiteur = visiteurRepository.findById(visiteurId)
                .orElseThrow(() -> new BusinessException("Visiteur introuvable"));

        // Vérifier si le visiteur a déjà un badge
        List<Badge> deja = badgeRepository.findByVisiteurId(visiteurId);
        if (!deja.isEmpty()) {
            if (!force) {
                throw new BusinessException("Ce visiteur a déjà un badge attribué");
            }
            // Forcer la désaffectation
            for (Badge ancien : deja) {
                ancien.setVisiteur(null);
                ancien.setStatut(StatutBadge.Disponible);
                badgeRepository.save(ancien);
            }
        }

        // Auto-activation si nécessaire
        if (visiteur.getStatut() == StatutVisiteur.Inactif) {
            visiteur.setStatut(StatutVisiteur.Actif);
            visiteurRepository.save(visiteur);
        }

        // Lier et marquer attribué
        badge.setVisiteur(visiteur);
        badge.setStatut(StatutBadge.Attribue);
        Badge saved = badgeRepository.save(badge);

        // Historiser l'entrée si demandé
        if (enterNow) {
            Historique h = new Historique();
            h.setVisiteur(visiteur);
            h.setBadge(saved);
            h.setDateEntree(LocalDateTime.now());
            if (destinationId != null) {
                Destination d = destinationRepository.findById(destinationId)
                        .orElseThrow(() -> new BusinessException("Destination introuvable"));
                h.setDestination(d);
            }
            historiqueRepository.save(h);
        }

        return saved;
    }

    // ================== DÉSAFFECTATION ==================

    @Override
    @Transactional
    public Badge unassign(Long badgeId) {
        Badge b = badgeRepository.findById(badgeId)
                .orElseThrow(() -> new BusinessException("Badge introuvable"));

        if (b.getStatut() != StatutBadge.Attribue) {
            throw new BusinessException("Badge non attribué");
        }

        Long visiteurId = (b.getVisiteur() != null) ? b.getVisiteur().getId() : null;

        var ouverts = historiqueRepository.findByBadgeIdAndDateSortieIsNull(badgeId);
        var now = java.time.LocalDateTime.now();
        for (Historique h : ouverts) {
            h.setDateSortie(now);
            var in = h.getDateEntree();
            if (in != null) {
                var d = java.time.Duration.between(in, now);
                if (d.isNegative()) d = java.time.Duration.ZERO;
                h.setDuree(d);
            } else {
                h.setDuree(null);
            }
            historiqueRepository.save(h);
        }

        if (visiteurId != null && !historiqueRepository.existsByVisiteurIdAndDateSortieIsNull(visiteurId)) {
            visiteurRepository.findById(visiteurId).ifPresent(v -> {
                v.setStatut(StatutVisiteur.Inactif);
                visiteurRepository.save(v);
            });
        }

        b.setVisiteur(null);
        b.setStatut(StatutBadge.Disponible);
        return badgeRepository.save(b);
    }

    // ================== CHANGEMENT DE STATUT ==================

    @Override
    public Badge changeStatus(Long badgeId, StatutBadge newStatus) {
        Badge b = badgeRepository.findById(badgeId)
                .orElseThrow(() -> new BusinessException("Badge introuvable"));

        switch (b.getStatut()) {
            case Disponible -> {
                if (newStatus == StatutBadge.Attribue || newStatus == StatutBadge.Perdu) {
                    b.setStatut(newStatus);
                    if (newStatus != StatutBadge.Attribue) b.setVisiteur(null);
                } else throw new BusinessException("Transition invalide depuis Disponible");
            }
            case Attribue -> {
                if (newStatus == StatutBadge.Disponible || newStatus == StatutBadge.Perdu) {
                    b.setVisiteur(null);
                    b.setStatut(newStatus);
                } else throw new BusinessException("Transition invalide depuis Attribue");
            }
            case Perdu -> {
                if (newStatus == StatutBadge.Disponible) {
                    b.setStatut(StatutBadge.Disponible);
                } else throw new BusinessException("Transition invalide depuis Perdu");
            }
            case HorsService -> throw new BusinessException("Transition depuis HorsService non supportée");
        }
        return badgeRepository.save(b);
    }
}
