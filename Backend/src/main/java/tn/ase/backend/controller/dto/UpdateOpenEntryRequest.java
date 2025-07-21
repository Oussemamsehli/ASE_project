// src/main/java/tn/ase/backend/controller/dto/UpdateOpenEntryRequest.java
package tn.ase.backend.controller.dto;

import lombok.Data;

@Data
public class UpdateOpenEntryRequest {
    private Long destinationId; // optionnel
    private Long badgeId;       // optionnel
}
