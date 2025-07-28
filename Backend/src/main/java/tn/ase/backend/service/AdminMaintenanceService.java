package tn.ase.backend.service;

/**
 * Maintenance admin : réinitialiser la base "fonctionnelle"
 * (vider historiques, détacher badges, supprimer visiteurs, reset AUTO_INCREMENT).
 */
public interface AdminMaintenanceService {
    void resetVisitorsAndHistory();
}
