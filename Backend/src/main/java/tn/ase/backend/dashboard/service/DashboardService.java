package tn.ase.backend.dashboard.service;

import tn.ase.backend.dashboard.dto.*;
import java.util.List;

public interface DashboardService {
    KpisDto getKpis();
    List<HourCountDto> getEntriesByHourLast24h();
    List<PresenceRowDto> getOpenPresences();

    java.util.List<DestinationShareDto> destinationShare(java.time.LocalDateTime from, java.time.LocalDateTime to);
    java.util.List<DayCountDto> visitsByDay(java.time.LocalDateTime from, java.time.LocalDateTime to);
    java.util.List<OverdueRowDto> overdue(long thresholdMin);
    java.util.List<TopVisitorDto> topVisitors(java.time.LocalDateTime from, java.time.LocalDateTime to, int limit);

}
