package tn.ase.backend.dashboard.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.ase.backend.dashboard.dto.*;
import tn.ase.backend.dashboard.repository.DashboardRepository;
import tn.ase.backend.model.Historique;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DashboardServiceImpl implements DashboardService {

    private final DashboardRepository repo;

    @Override
    public KpisDto getKpis() {
        return KpisDto.builder()
                .totalVisiteurs(repo.countVisiteurs())
                .visiteursActifs(repo.countVisiteursActifs())
                .visiteursInactifs(repo.countVisiteursInactifs())
                .totalBadges(repo.countBadges())
                .badgesDisponibles(repo.countBadgesDisponibles())
                .badgesAttribues(repo.countBadgesAttribues())
                .badgesPerdus(repo.countBadgesPerdus())
                .badgesHorsService(repo.countBadgesHorsService())
                .historiquesOuverts(repo.countHistoriquesOuverts())
                .build();
    }

    @Override
    public List<HourCountDto> getEntriesByHourLast24h() {
        var raw = repo.entriesByHourLast24hNative();
        List<HourCountDto> out = new ArrayList<>(raw.size());
        DateTimeFormatter f = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
        for (Object[] row : raw) {
            String hourStr = String.valueOf(row[0]); // ex: "2025-08-19 14:00:00"
            long cnt = ((Number) row[1]).longValue();
            out.add(HourCountDto.builder()
                    .hour(LocalDateTime.parse(hourStr, f))
                    .count(cnt)
                    .build());
        }
        return out;
    }

    @Override
    public List<PresenceRowDto> getOpenPresences() {
        List<Historique> open = repo.findOpenWithJoins();
        List<PresenceRowDto> out = new ArrayList<>(open.size());
        for (Historique h : open) {
            var v = h.getVisiteur();
            var b = h.getBadge();
            var d = h.getDestination();
            out.add(PresenceRowDto.builder()
                    .historiqueId(h.getId())
                    .visiteurId(v != null ? v.getId() : null)
                    .nom(v != null ? v.getNom() : null)
                    .prenom(v != null ? v.getPrenom() : null)
                    .badgeUid(b != null ? b.getUid() : null)
                    .destination(d != null ? d.getNom() : null)
                    .dateEntree(h.getDateEntree())
                    .build());
        }
        return out;
    }

    @Override
    public List<DestinationShareDto> destinationShare(LocalDateTime from, LocalDateTime to) {
        var raw = repo.destinationShare(from, to);
        var out = new java.util.ArrayList<DestinationShareDto>(raw.size());
        for (Object[] r : raw) {
            out.add(DestinationShareDto.builder()
                    .destination(String.valueOf(r[0]))
                    .count(((Number) r[1]).longValue())
                    .build());
        }
        return out;
    }

    @Override
    public List<DayCountDto> visitsByDay(LocalDateTime from, LocalDateTime to) {
        var raw = repo.visitsByDay(from, to);
        var out = new java.util.ArrayList<DayCountDto>(raw.size());
        for (Object[] r : raw) {
            java.time.LocalDate day = java.time.LocalDate.parse(String.valueOf(r[0]));
            long cnt = ((Number) r[1]).longValue();
            out.add(DayCountDto.builder().day(day).count(cnt).build());
        }
        return out;
    }

    @Override
    public List<OverdueRowDto> overdue(long thresholdMin) {
        var raw = repo.overdueOpen(thresholdMin);
        var out = new java.util.ArrayList<OverdueRowDto>(raw.size());
        for (Object[] r : raw) {
            out.add(OverdueRowDto.builder()
                    .historiqueId(((Number) r[0]).longValue())
                    .visiteurId(r[1] != null ? ((Number) r[1]).longValue() : null)
                    .nom((String) r[2])
                    .prenom((String) r[3])
                    .badgeUid((String) r[4])
                    .destination((String) r[5])
                    .dateEntree(java.time.LocalDateTime.parse(String.valueOf(r[6]).replace(' ', 'T')))
                    .minutes(((Number) r[7]).longValue())
                    .build());
        }
        return out;
    }

    @Override
    public List<TopVisitorDto> topVisitors(LocalDateTime from, LocalDateTime to, int limit) {
        var raw = repo.topVisitors(from, to, limit);
        var out = new java.util.ArrayList<TopVisitorDto>(raw.size());
        for (Object[] r : raw) {
            out.add(TopVisitorDto.builder()
                    .visiteurId(((Number) r[0]).longValue())
                    .nom((String) r[1])
                    .prenom((String) r[2])
                    .visits(((Number) r[3]).longValue())
                    .build());
        }
        return out;
    }

}
