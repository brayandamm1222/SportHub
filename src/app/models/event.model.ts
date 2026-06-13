export interface SportEvent {
  id?: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  location: string;
  sportType: string;
  creatorId: string;
  creatorName: string;
  participants: string[]; // array de uids dos usuários confirmados
}
