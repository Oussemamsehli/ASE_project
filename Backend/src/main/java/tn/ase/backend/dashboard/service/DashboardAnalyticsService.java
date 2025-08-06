package tn.ase.backend.dashboard.service;

import tn.ase.backend.dashboard.dto.TopDestinationDto;

import java.time.LocalDateTime;
import java.util.List;

public interface DashboardAnalyticsService {
    List<TopDestinationDto> getTopDestinations(LocalDateTime from, LocalDateTime to, int limit);
}
