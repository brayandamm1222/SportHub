export interface Workout {
  id?: string;
  userId: string;
  title: string;
  sportType: string; // Corrida, Ciclismo, Musculação, Natação, Futebol, etc.
  durationMinutes: number;
  date: string; // ISO 8601 YYYY-MM-DD
  intensity: 'baixa' | 'media' | 'alta';
  calories: number;
  notes?: string;
}
