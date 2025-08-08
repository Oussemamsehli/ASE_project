package tn.ase.backend.dashboard.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.ase.backend.dashboard.dto.*;
import tn.ase.backend.dashboard.service.DashboardService;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboard;

    // KPIs pour les cards du haut
    @GetMapping("/kpis")
    public ResponseEntity<KpisDto> kpis() {
        return ResponseEntity.ok(dashboard.getKpis());
    }

    // Entrées par heure - 24h (bar/heatmap)
    @GetMapping("/entries-by-hour-24h")
    public ResponseEntity<List<HourCountDto>> entriesByHour() {
        return ResponseEntity.ok(dashboard.getEntriesByHourLast24h());
    }

    // Présences en cours (table "visiteurs présents")
    @GetMapping("/open-presences")
    public ResponseEntity<List<PresenceRowDto>> openPresences() {
        return ResponseEntity.ok(dashboard.getOpenPresences());
    }

    // Répartition par destination (période)
    @GetMapping("/destination-share")
    public ResponseEntity<List<DestinationShareDto>> destinationShare(
            @RequestParam String from,
            @RequestParam String to
    ) {
        LocalDateTime f = LocalDateTime.parse(from); // ex: 2025-08-16T00:00:00
        LocalDateTime t = LocalDateTime.parse(to);
        return ResponseEntity.ok(dashboard.destinationShare(f, t));
    }

    // Visites par jour – période custom (utilisé par les charts avec filtres)
    @GetMapping("/visits-by-day")
    public ResponseEntity<List<DayCountDto>> visitsByDay(
            @RequestParam String from,
            @RequestParam String to
    ) {
        LocalDateTime f = LocalDateTime.parse(from);
        LocalDateTime t = LocalDateTime.parse(to);
        return ResponseEntity.ok(dashboard.visitsByDay(f, t));
    }

    // Visites par jour – 7 derniers jours (ancien endpoint, conservé)
    @GetMapping("/visits-7d")
    public ResponseEntity<List<DayCountDto>> visits7d() {
        LocalDateTime to = LocalDate.now().atStartOfDay().plusDays(1);
        LocalDateTime from = to.minusDays(7);
        return ResponseEntity.ok(dashboard.visitsByDay(from, to));
    }

    // Overdue (seuil en minutes, default 120)
    @GetMapping("/overdue")
    public ResponseEntity<List<OverdueRowDto>> overdue(
            @RequestParam(defaultValue = "120") long thresholdMin
    ) {
        return ResponseEntity.ok(dashboard.overdue(thresholdMin));
    }

    // Top visiteurs (période + limite)
    @GetMapping("/top-visitors")
    public ResponseEntity<List<TopVisitorDto>> topVisitors(
            @RequestParam String from,
            @RequestParam String to,
            @RequestParam(defaultValue = "10") int limit
    ) {
        LocalDateTime f = LocalDateTime.parse(from);
        LocalDateTime t = LocalDateTime.parse(to);
        return ResponseEntity.ok(dashboard.topVisitors(f, t, limit));
    }
}
