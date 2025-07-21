// src/main/java/tn/ase/backend/dto/ScanResult.java
package tn.ase.backend.controller.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Réponse standard du simulateur de scan CIN.
 * - action: "ENTREE" | "SORTIE" | "ERREUR" | "CONFLIT"
 * - visiteurId / historiqueId: identifiants utiles pour l'UI
 * - message: phrase lisible pour les toasts/front
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ScanResult {
    private String action;
    private Long visiteurId;
    private String cin;
    private Long historiqueId;
    private String message;
}

