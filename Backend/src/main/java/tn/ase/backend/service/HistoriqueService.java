// src/main/java/tn/ase/backend/service/HistoriqueService.java
package tn.ase.backend.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import tn.ase.backend.model.Historique;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface HistoriqueService {

    /* ===== CRUD de base ===== */
    Historique saveHistorique(Historique historique);
    List<Historique> getAllHistoriques();
    Optional<Historique> getHistoriqueById(Long id);
    void deleteHistorique(Long id);
    Historique updateHistorique(Long id, Historique historique);

    /* ===== Lectures métier ===== */
    /**
     * Liste les historiques d’un visiteur.
     * Impl: si le visiteur n’existe pas, soit renvoyer [] soit jeter IllegalArgumentException (à ton choix).
     */
    List<Historique> getHistoriquesByVisiteurId(Long id);

    Page<Historique> getAllHistoriquesPaged(Pageable pageable);
    List<Historique> getOpenHistoriques();

    /**
     * Historiques dans un intervalle [from, to].
     * Le contrôleur transforme les chaînes "yyyy-MM-dd HH:mm:ss" en LocalDateTime.
     */
    List<Historique> getByDateRange(LocalDateTime from, LocalDateTime to);

    /**
     * Ferme un historique. Si dateSortie est null, l’implémentation peut choisir « now ».
     */
    Historique closeHistorique(Long id, LocalDateTime dateSortie);

    /* ===== Opérations métier complémentaires ===== */
    /**
     * Définit/Met à jour la destination sur l’historique OUVERT du visiteur.
     * Utilisé par PATCH /api/historique/visiteur/{visiteurId}/destination?destinationId=XX
     */
    Historique setDestinationForOpen(Long visiteurId, Long destinationId);
}
