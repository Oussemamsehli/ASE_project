# BadgeFlow

RFID-based visitor management system, built during my R&D internship at ASE (Autonomous Systems Engineering), July to August 2025.

Agents register visitors, assign them an RFID badge, record each visit (entry, destination, exit) and follow activity on a dashboard. Admins manage users, badges and destinations.

## Features

- Visitor management: create, edit, search
- RFID badge lifecycle: assignment, availability, loss, deactivation
- Visit history: open and close visits, filter by visitor or date range, set the destination of an open visit
- Simulated RFID scan endpoint for testing without hardware
- Dashboard: KPI cards, attendance charts, filters
- PDF and Excel export of visit history
- Authentication with JWT and role-based access (Admin / Agent)

## Stack

| Layer | Technologies |
|---|---|
| Backend | Spring Boot 3.5, Spring Security, JWT, Spring Data JPA, MySQL |
| Frontend | Angular 20, Angular Material, Chart.js (ng2-charts), jsPDF, SheetJS |

## Project structure

```
Backend/    Spring Boot REST API
Frontend/   Angular application
```

## Run locally

Requirements: Java 17+, Maven, Node.js, MySQL.

```bash
# API
cd Backend
./mvnw spring-boot:run

# Web app (proxies API calls through proxy.conf.json)
cd Frontend
npm install
npm start
```

Configure the MySQL connection in `Backend/src/main/resources/application.properties`.

## Context

Delivered iteratively in 4 Scrum releases during the internship.
