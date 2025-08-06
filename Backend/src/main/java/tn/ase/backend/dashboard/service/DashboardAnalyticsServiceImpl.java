package tn.ase.backend.dashboard.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import tn.ase.backend.dashboard.dto.TopDestinationDto;
import tn.ase.backend.repository.HistoriqueRepository;
import tn.ase.backend.repository.projection.TopDestinationProjection;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DashboardAnalyticsServiceImpl implements DashboardAnalyticsService {

    private final HistoriqueRepository histoRepo;

    @Override
    public List<TopDestinationDto> getTopDestinations(LocalDateTime from, LocalDateTime to, int limit) {
        var page = PageRequest.of(0, Math.max(1, limit));
        List<TopDestinationProjection> rows = histoRepo.findTopDestinations(from, to, page);
        return rows.stream()
                .map(r -> TopDestinationDto.builder()
                        .destinationId(r.getDestinationId())
                        .destination(r.getDestination())
                        .count(r.getCount())
                        .build())
                .toList();
    }
}
