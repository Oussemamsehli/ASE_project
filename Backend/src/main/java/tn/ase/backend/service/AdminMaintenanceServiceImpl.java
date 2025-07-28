package tn.ase.backend.service;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.ase.backend.repository.BadgeRepository;
import tn.ase.backend.repository.HistoriqueRepository;
import tn.ase.backend.repository.VisiteurRepository;

@Service
@RequiredArgsConstructor
public class AdminMaintenanceServiceImpl implements AdminMaintenanceService {

    private final HistoriqueRepository historiqueRepo;
    private final VisiteurRepository visiteurRepo;
    private final BadgeRepository badgeRepo;

    /**
     * Réinitialise la base fonctionnelle :
     * 1. Supprimer tout l’historique
     * 2. Remettre TOUS les badges en 'Disponible' (et visiteur_id = NULL)
     * 3. Supprimer tous les visiteurs
     * 4. Réinitialiser les AUTO_INCREMENT
     */
    @Override
    @Transactional
    public void resetVisitorsAndHistory() {
        // 1) Supprimer historique
        historiqueRepo.deleteAllInBatch();

        // 2) Détacher + remettre les badges en Disponible
        badgeRepo.resetAllStatusesToDisponible();

        // 3) Supprimer visiteurs
        visiteurRepo.deleteAllInBatch();

        // 4) Reset auto-increment (MySQL/MariaDB)
        historiqueRepo.resetAutoIncrement();
        visiteurRepo.resetAutoIncrement();
    }
}
