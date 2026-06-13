import { Injectable } from '@angular/core';
import { FirebaseService } from './firebase.service';
import { AthleteProfile } from '../models/user.model';
import { Workout } from '../models/workout.model';
import { SportEvent } from '../models/event.model';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc 
} from 'firebase/firestore';

@Injectable({
  providedIn: 'root'
})
export class DatabaseService {

  constructor(private firebaseService: FirebaseService) {
    this.seedDefaultEvents();
  }

  // Semeia alguns eventos esportivos padrão localmente caso o LocalStorage esteja vazio
  private seedDefaultEvents() {
    const eventsStr = localStorage.getItem('sporthub_events');
    if (!eventsStr || eventsStr === '[]') {
      const defaultEvents: SportEvent[] = [
        {
          id: 'event_default_1',
          title: 'Maratona da Cidade 10k',
          description: 'Corrida de rua anual aberta para atletas de todos os níveis. Medalha de participação inclusa.',
          date: '2026-07-15',
          time: '07:30',
          location: 'Parque Central Ibirapuera',
          sportType: 'Corrida',
          creatorId: 'admin',
          creatorName: 'SportHub Oficial',
          participants: []
        },
        {
          id: 'event_default_2',
          title: 'Copa Regional de Futebol Society',
          description: 'Torneio amistoso de futebol society para promover a integração da comunidade esportiva local.',
          date: '2026-08-02',
          time: '14:00',
          location: 'Arena Soccer Pro',
          sportType: 'Futebol',
          creatorId: 'admin',
          creatorName: 'SportHub Oficial',
          participants: []
        },
        {
          id: 'event_default_3',
          title: 'Desafio Noturno de Ciclismo MTB',
          description: 'Trilha guiada noturna para amantes do Mountain Bike. Obrigatório o uso de sinalizadores e capacete.',
          date: '2026-06-25',
          time: '20:00',
          location: 'Trilha dos Pinheiros - Portal da Serra',
          sportType: 'Ciclismo',
          creatorId: 'admin',
          creatorName: 'Ciclo Clube',
          participants: []
        }
      ];
      localStorage.setItem('sporthub_events', JSON.stringify(defaultEvents));
    }
  }

  // ==========================================
  // ATHLETE PROFILE CRUD
  // ==========================================

  public async getProfile(uid: string): Promise<AthleteProfile | null> {
    if (this.firebaseService.isFirebaseEnabled && this.firebaseService.db) {
      try {
        const docRef = doc(this.firebaseService.db, 'profiles', uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          return docSnap.data() as AthleteProfile;
        }
        return null;
      } catch (error) {
        console.error('Erro ao buscar perfil no Firestore:', error);
        return this.getLocalProfile(uid);
      }
    } else {
      return this.getLocalProfile(uid);
    }
  }

  private getLocalProfile(uid: string): AthleteProfile | null {
    const profilesStr = localStorage.getItem('sporthub_profiles') || '{}';
    const profiles = JSON.parse(profilesStr);
    return profiles[uid] || null;
  }

  public async saveProfile(profile: AthleteProfile): Promise<void> {
    if (this.firebaseService.isFirebaseEnabled && this.firebaseService.db) {
      try {
        const docRef = doc(this.firebaseService.db, 'profiles', profile.uid);
        await setDoc(docRef, profile, { merge: true });
      } catch (error) {
        console.error('Erro ao salvar perfil no Firestore:', error);
        this.saveLocalProfile(profile);
      }
    } else {
      this.saveLocalProfile(profile);
    }
  }

  private saveLocalProfile(profile: AthleteProfile) {
    const profilesStr = localStorage.getItem('sporthub_profiles') || '{}';
    const profiles = JSON.parse(profilesStr);
    profiles[profile.uid] = profile;
    localStorage.setItem('sporthub_profiles', JSON.stringify(profiles));
  }

  // ==========================================
  // WORKOUTS (TREINOS) CRUD
  // ==========================================

  public async getWorkouts(userId: string): Promise<Workout[]> {
    if (this.firebaseService.isFirebaseEnabled && this.firebaseService.db) {
      try {
        const q = query(
          collection(this.firebaseService.db, 'workouts'), 
          where('userId', '==', userId)
        );
        const querySnapshot = await getDocs(q);
        const workouts: Workout[] = [];
        querySnapshot.forEach((docSnap) => {
          workouts.push({
            id: docSnap.id,
            ...docSnap.data()
          } as Workout);
        });
        // Ordena por data (mais recente primeiro)
        return workouts.sort((a, b) => b.date.localeCompare(a.date));
      } catch (error) {
        console.error('Erro ao buscar treinos no Firestore:', error);
        return this.getLocalWorkouts(userId);
      }
    } else {
      return this.getLocalWorkouts(userId);
    }
  }

  private getLocalWorkouts(userId: string): Workout[] {
    const workoutsStr = localStorage.getItem('sporthub_workouts') || '[]';
    const allWorkouts = JSON.parse(workoutsStr) as Workout[];
    const userWorkouts = allWorkouts.filter(w => w.userId === userId);
    return userWorkouts.sort((a, b) => b.date.localeCompare(a.date));
  }

  public async addWorkout(workout: Workout): Promise<Workout> {
    if (this.firebaseService.isFirebaseEnabled && this.firebaseService.db) {
      try {
        const docRef = await addDoc(collection(this.firebaseService.db, 'workouts'), workout);
        return {
          id: docRef.id,
          ...workout
        };
      } catch (error) {
        console.error('Erro ao adicionar treino no Firestore:', error);
        return this.addLocalWorkout(workout);
      }
    } else {
      return this.addLocalWorkout(workout);
    }
  }

  private addLocalWorkout(workout: Workout): Workout {
    const workoutsStr = localStorage.getItem('sporthub_workouts') || '[]';
    const allWorkouts = JSON.parse(workoutsStr) as Workout[];
    
    const newWorkout = {
      ...workout,
      id: 'local_workout_' + Math.random().toString(36).substr(2, 9)
    };

    allWorkouts.push(newWorkout);
    localStorage.setItem('sporthub_workouts', JSON.stringify(allWorkouts));
    return newWorkout;
  }

  public async updateWorkout(workout: Workout): Promise<void> {
    if (!workout.id) throw new Error('O ID do treino é obrigatório para atualização.');

    if (this.firebaseService.isFirebaseEnabled && this.firebaseService.db) {
      try {
        const docRef = doc(this.firebaseService.db, 'workouts', workout.id);
        const updateData = { ...workout };
        delete updateData.id; // remove id do body
        await updateDoc(docRef, updateData as any);
      } catch (error) {
        console.error('Erro ao atualizar treino no Firestore:', error);
        this.updateLocalWorkout(workout);
      }
    } else {
      this.updateLocalWorkout(workout);
    }
  }

  private updateLocalWorkout(workout: Workout) {
    const workoutsStr = localStorage.getItem('sporthub_workouts') || '[]';
    let allWorkouts = JSON.parse(workoutsStr) as Workout[];
    
    allWorkouts = allWorkouts.map(w => w.id === workout.id ? workout : w);
    localStorage.setItem('sporthub_workouts', JSON.stringify(allWorkouts));
  }

  public async deleteWorkout(id: string): Promise<void> {
    if (this.firebaseService.isFirebaseEnabled && this.firebaseService.db) {
      try {
        const docRef = doc(this.firebaseService.db, 'workouts', id);
        await deleteDoc(docRef);
      } catch (error) {
        console.error('Erro ao deletar treino no Firestore:', error);
        this.deleteLocalWorkout(id);
      }
    } else {
      this.deleteLocalWorkout(id);
    }
  }

  private deleteLocalWorkout(id: string) {
    const workoutsStr = localStorage.getItem('sporthub_workouts') || '[]';
    let allWorkouts = JSON.parse(workoutsStr) as Workout[];
    
    allWorkouts = allWorkouts.filter(w => w.id !== id);
    localStorage.setItem('sporthub_workouts', JSON.stringify(allWorkouts));
  }

  // ==========================================
  // EVENTS (EVENTOS ESPORTIVOS) CRUD
  // ==========================================

  public async getEvents(): Promise<SportEvent[]> {
    if (this.firebaseService.isFirebaseEnabled && this.firebaseService.db) {
      try {
        const querySnapshot = await getDocs(collection(this.firebaseService.db, 'events'));
        const events: SportEvent[] = [];
        querySnapshot.forEach((docSnap) => {
          events.push({
            id: docSnap.id,
            ...docSnap.data()
          } as SportEvent);
        });
        return events.sort((a, b) => a.date.localeCompare(b.date));
      } catch (error) {
        console.error('Erro ao buscar eventos no Firestore:', error);
        return this.getLocalEvents();
      }
    } else {
      return this.getLocalEvents();
    }
  }

  private getLocalEvents(): SportEvent[] {
    const eventsStr = localStorage.getItem('sporthub_events') || '[]';
    const events = JSON.parse(eventsStr) as SportEvent[];
    return events.sort((a, b) => a.date.localeCompare(b.date));
  }

  public async addEvent(event: SportEvent): Promise<SportEvent> {
    if (this.firebaseService.isFirebaseEnabled && this.firebaseService.db) {
      try {
        const docRef = await addDoc(collection(this.firebaseService.db, 'events'), event);
        return {
          id: docRef.id,
          ...event
        };
      } catch (error) {
        console.error('Erro ao adicionar evento no Firestore:', error);
        return this.addLocalEvent(event);
      }
    } else {
      return this.addLocalEvent(event);
    }
  }

  private addLocalEvent(event: SportEvent): SportEvent {
    const eventsStr = localStorage.getItem('sporthub_events') || '[]';
    const allEvents = JSON.parse(eventsStr) as SportEvent[];
    
    const newEvent = {
      ...event,
      id: 'local_event_' + Math.random().toString(36).substr(2, 9)
    };

    allEvents.push(newEvent);
    localStorage.setItem('sporthub_events', JSON.stringify(allEvents));
    return newEvent;
  }

  public async confirmParticipation(eventId: string, userId: string): Promise<void> {
    if (this.firebaseService.isFirebaseEnabled && this.firebaseService.db) {
      try {
        const docRef = doc(this.firebaseService.db, 'events', eventId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const event = docSnap.data() as SportEvent;
          if (!event.participants.includes(userId)) {
            const updatedParticipants = [...event.participants, userId];
            await updateDoc(docRef, { participants: updatedParticipants });
          }
        }
      } catch (error) {
        console.error('Erro ao confirmar participação no Firestore:', error);
        this.updateLocalParticipation(eventId, userId, true);
      }
    } else {
      this.updateLocalParticipation(eventId, userId, true);
    }
  }

  public async cancelParticipation(eventId: string, userId: string): Promise<void> {
    if (this.firebaseService.isFirebaseEnabled && this.firebaseService.db) {
      try {
        const docRef = doc(this.firebaseService.db, 'events', eventId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const event = docSnap.data() as SportEvent;
          if (event.participants.includes(userId)) {
            const updatedParticipants = event.participants.filter(id => id !== userId);
            await updateDoc(docRef, { participants: updatedParticipants });
          }
        }
      } catch (error) {
        console.error('Erro ao cancelar participação no Firestore:', error);
        this.updateLocalParticipation(eventId, userId, false);
      }
    } else {
      this.updateLocalParticipation(eventId, userId, false);
    }
  }

  private updateLocalParticipation(eventId: string, userId: string, confirm: boolean) {
    const eventsStr = localStorage.getItem('sporthub_events') || '[]';
    let allEvents = JSON.parse(eventsStr) as SportEvent[];
    
    allEvents = allEvents.map(e => {
      if (e.id === eventId) {
        const participants = e.participants || [];
        const updatedParticipants = confirm 
          ? [...participants.filter(id => id !== userId), userId] 
          : participants.filter(id => id !== userId);
        return {
          ...e,
          participants: updatedParticipants
        };
      }
      return e;
    });

    localStorage.setItem('sporthub_events', JSON.stringify(allEvents));
  }
}
