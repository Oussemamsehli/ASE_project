export interface KpisDto {
    totalVisiteurs: number;
    visiteursActifs: number;
    visiteursInactifs: number;
    totalBadges: number;
    badgesDisponibles: number;
    badgesAttribues: number;
    badgesPerdus: number;
    badgesHorsService: number;
    historiquesOuverts: number;
  }
  
  export interface HourCountDto { hour: string; count: number; }
  export interface DayCountDto  { day: string;   count: number; }
  
  export interface PresenceRowDto {
    historiqueId: number;
    visiteurId: number | null;
    nom: string | null;
    prenom: string | null;
    badgeUid: string | null;
    destination: string | null;
    dateEntree: string;
  }
  
  export interface DestinationShareDto { destination: string; count: number; }
  
  export interface OverdueRowDto {
    historiqueId: number; visiteurId: number | null;
    nom: string | null; prenom: string | null; badgeUid: string | null;
    destination: string | null; dateEntree: string; minutes: number;
  }
  
  export interface TopVisitorDto { visiteurId: number; nom: string; prenom: string; visits: number; }
  