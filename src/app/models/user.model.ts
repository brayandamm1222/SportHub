export interface AthleteProfile {
  uid: string;
  email: string;
  displayName: string;
  age: number;
  favoriteSport: string;
  weight: number; // em kg
  height: number; // em metros
  photoUrl?: string;
}
export interface UserSession {
  uid: string;
  email: string;
  displayName?: string;
  profileComplete: boolean;
}
