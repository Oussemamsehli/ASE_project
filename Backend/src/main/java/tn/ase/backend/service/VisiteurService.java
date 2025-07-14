package tn.ase.backend.service;

import tn.ase.backend.controller.dto.ScanResult;
import tn.ase.backend.model.Visiteur;
import tn.ase.backend.controller.dto.ScanResult;


import java.util.List;
import java.util.Optional;

/**
 * Service métier pour la gestion des visiteurs et des flux d'entrée/sortie.
 */
public interface VisiteurService {

    /* ====== CRUD ====== */

    List<Visiteur> getAll();

    Optional<Visiteur> getById(Long id);

    /**
     * Crée un visiteur ET ouvre immédiatement un historique (dateEntree = now).
     * Retourne le visiteur avec son historique ouvert lié.
     */
    Visiteur create(Visiteur visiteur);

    /**
     * Variante pratique si tu veux lier destination/badge à l'entrée initiale.
     * Si destinationId ou badgeId = null, ils sont ignorés.
     */
    Visiteur create(Visiteur visiteur, Long destinationId, Long badgeId);

    Visiteur update(Long id, Visiteur updated);

    /**
     * Supprime un visiteur si et seulement s'il n'a aucun historique ouvert.
     * Libère le badge s'il est attribué.
     */
    void delete(Long id);

    /* ====== Simulateur / Scan CIN ====== */

    /**
     * Simule un scan de CIN :
     * - si un historique ouvert existe -> on enregistre la SORTIE
     * - sinon -> on ouvre une ENTREE (destinationId/badgeId optionnels)
     */
    ScanResult togglePresenceByCin(String cin, Long destinationId, Long badgeId);

    ScanResult assignToOpenEntry(Long visiteurId, Long destinationId, Long badgeId);

}
