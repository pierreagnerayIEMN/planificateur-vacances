/** Heure locale de la destination, "YYYY-MM-DDTHH:mm" (sans fuseau). */
export type LocalDateTime = string;
/** "HH:mm" */
export type ClockTime = string;
export type Id = string;

/** Toute entité fusionnable porte un identifiant et une date de modification (ms). */
export interface Entity {
  id: Id;
  updatedAt: number;
}

export interface TripConfig {
  destination: string;
  arrival: LocalDateTime;
  departure: LocalDateTime;
  /** Plage utilisée pour les activités sans horaires propres. */
  dayStart: ClockTime;
  dayEnd: ClockTime;
  updatedAt: number;
}

export interface Participant extends Entity {
  name: string;
  color: string;
  maxBudget: number;
  departurePlace: string;
  departureAt: LocalDateTime | '';
}

export interface Pillar extends Entity {
  title: string;
  place: string;
  start: LocalDateTime;
  durationMin: number;
  pricePerPerson: number;
}

export interface TimeWindow {
  from: ClockTime;
  /** Si `to` <= `from`, la plage passe minuit (ex. 22:00 → 03:00). */
  to: ClockTime;
}

export type ActivityStatus = 'idea' | 'validated' | 'done';

export interface Vote {
  wants: boolean;
  updatedAt: number;
}

export interface Activity extends Entity {
  name: string;
  place: string;
  durationMin: number;
  pricePerPerson: number;
  window: TimeWindow | null;
  /** 'all' ou liste d'identifiants de participants. */
  targets: 'all' | Id[];
  addedBy: Id | null;
  status: ActivityStatus;
  /** Renseigné dès que l'activité est validée ou faite. */
  scheduledStart: LocalDateTime | null;
  /** Un vote daté par participant : deux fichiers se fusionnent sans s'écraser. */
  votes: Record<Id, Vote>;
}

export interface TripState {
  schemaVersion: 1;
  tripId: Id;
  config: TripConfig;
  participants: Participant[];
  pillars: Pillar[];
  activities: Activity[];
  /** Suppressions mémorisées, pour qu'une fusion ne ressuscite rien. */
  deleted: Record<Id, number>;
}
