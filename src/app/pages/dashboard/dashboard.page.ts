import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { 
  IonContent, 
  IonHeader, 
  IonTitle, 
  IonToolbar, 
  IonCard, 
  IonCardHeader, 
  IonCardTitle, 
  IonCardContent, 
  IonItem, 
  IonLabel, 
  IonButton, 
  IonIcon, 
  IonText, 
  IonGrid, 
  IonRow, 
  IonCol, 
  IonSpinner, 
  IonBadge, 
  IonButtons,
  ViewWillEnter
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { 
  logOutOutline, 
  barbellOutline, 
  calendarOutline, 
  timeOutline, 
  flameOutline, 
  personOutline,
  trophyOutline,
  trendingUpOutline,
  addOutline
} from 'ionicons/icons';
import { AuthService } from '../../services/auth.service';
import { DatabaseService } from '../../services/database.service';
import { AthleteProfile } from '../../models/user.model';
import { Workout } from '../../models/workout.model';
import { SportEvent } from '../../models/event.model';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss'],
  standalone: true,
  imports: [
    CommonModule, 
    RouterModule,
    IonContent, 
    IonHeader, 
    IonTitle, 
    IonToolbar, 
    IonCard, 
    IonCardHeader, 
    IonCardTitle, 
    IonCardContent, 
    IonItem, 
    IonLabel, 
    IonButton, 
    IonIcon, 
    IonText, 
    IonGrid, 
    IonRow, 
    IonCol, 
    IonSpinner, 
    IonBadge, 
    IonButtons
  ]
})
export class DashboardPage implements OnInit, ViewWillEnter {
  profile: AthleteProfile | null = null;
  lastWorkout: Workout | null = null;
  nextEvent: SportEvent | null = null;
  
  // Resumos rápidos
  totalWorkouts = 0;
  totalHours = 0;
  totalCalories = 0;
  
  isLoading = true;
  userDisplayName = 'Atleta';

  constructor(
    private authService: AuthService,
    private databaseService: DatabaseService,
    private router: Router
  ) {
    addIcons({ 
      logOutOutline, 
      barbellOutline, 
      calendarOutline, 
      timeOutline, 
      flameOutline, 
      personOutline,
      trophyOutline,
      trendingUpOutline,
      addOutline
    });
  }

  ngOnInit() {
    // Escuta mudanças de sessão para atualizar nome de exibição
    this.authService.currentUser$.subscribe(user => {
      if (user) {
        this.userDisplayName = user.displayName || 'Atleta';
      }
    });
  }

  ionViewWillEnter() {
    this.loadDashboardData();
  }

  async loadDashboardData() {
    const currentUser = this.authService.currentUserValue;
    if (!currentUser) return;

    this.isLoading = true;
    try {
      // 1. Busca perfil do atleta
      this.profile = await this.databaseService.getProfile(currentUser.uid);
      if (this.profile) {
        this.userDisplayName = this.profile.displayName;
      }

      // 2. Busca treinos e calcula resumos
      const workouts = await this.databaseService.getWorkouts(currentUser.uid);
      this.totalWorkouts = workouts.length;
      
      const totalMinutes = workouts.reduce((sum, w) => sum + w.durationMinutes, 0);
      this.totalHours = Math.round((totalMinutes / 60) * 10) / 10;
      this.totalCalories = workouts.reduce((sum, w) => sum + w.calories, 0);

      if (workouts.length > 0) {
        this.lastWorkout = workouts[0]; // mais recente primeiro
      } else {
        this.lastWorkout = null;
      }

      // 3. Busca eventos e descobre o próximo inscrito
      const events = await this.databaseService.getEvents();
      const today = new Date().toISOString().split('T')[0];
      
      // Filtra eventos futuros que o usuário está participando
      const myUpcomingEvents = events.filter(e => 
        e.date >= today && 
        e.participants.includes(currentUser.uid)
      );

      if (myUpcomingEvents.length > 0) {
        this.nextEvent = myUpcomingEvents[0]; // o mais próximo
      } else {
        // Se não houver inscrições, sugere o evento mais próximo geral
        const generalUpcoming = events.filter(e => e.date >= today);
        this.nextEvent = generalUpcoming.length > 0 ? generalUpcoming[0] : null;
      }

    } catch (error) {
      console.error('Erro ao carregar dados do Dashboard:', error);
    } finally {
      this.isLoading = false;
    }
  }

  async onLogout() {
    try {
      await this.authService.logout();
      this.router.navigate(['/login']);
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  }

  getSportIcon(sport: string): string {
    const s = sport?.toLowerCase() || '';
    if (s.includes('corrida') || s.includes('atletismo')) return 'trending-up-outline';
    if (s.includes('futebol')) return 'trophy-outline';
    if (s.includes('ciclismo') || s.includes('bike')) return 'trending-up-outline';
    return 'barbell-outline';
  }

  getIMCClass(imc: number): string {
    if (imc < 18.5) return 'text-warning';
    if (imc >= 18.5 && imc < 25) return 'text-success';
    if (imc >= 25 && imc < 30) return 'text-warning';
    return 'text-danger';
  }

  getIMCDesc(imc: number): string {
    if (imc < 18.5) return 'Abaixo do peso';
    if (imc >= 18.5 && imc < 25) return 'Saudável';
    if (imc >= 25 && imc < 30) return 'Sobrepeso';
    return 'Obesidade';
  }
}
