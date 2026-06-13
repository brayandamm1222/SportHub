import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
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
  IonIcon, 
  IonText, 
  IonSpinner, 
  IonGrid, 
  IonRow, 
  IonCol,
  ViewWillEnter
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { 
  statsChartOutline, 
  barbellOutline, 
  timeOutline, 
  flameOutline, 
  calculatorOutline,
  trophyOutline,
  trendingUpOutline
} from 'ionicons/icons';
import { AuthService } from '../../services/auth.service';
import { DatabaseService } from '../../services/database.service';
import { Workout } from '../../models/workout.model';

interface WeeklyDayStat {
  dayName: string;
  shortName: string;
  duration: number; // em minutos
  percentage: number; // para o gráfico CSS (0 a 100)
}

interface SportDistribution {
  name: string;
  count: number;
  percentage: number;
  colorClass: string;
}

@Component({
  selector: 'app-stats',
  templateUrl: './stats.page.html',
  styleUrls: ['./stats.page.scss'],
  standalone: true,
  imports: [
    CommonModule, 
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
    IonIcon, 
    IonText, 
    IonSpinner, 
    IonGrid, 
    IonRow, 
    IonCol
  ]
})
export class StatsPage implements OnInit, ViewWillEnter {
  isLoading = true;
  
  // Totalizações
  totalWorkouts = 0;
  totalHours = 0;
  totalCalories = 0;
  averageDuration = 0; // média em minutos por treino
  
  // Dados do gráfico semanal
  weeklyStats: WeeklyDayStat[] = [];
  maxWeeklyDuration = 0;
  
  // Distribuição por esporte
  sportDistribution: SportDistribution[] = [];

  constructor(
    private authService: AuthService,
    private databaseService: DatabaseService
  ) {
    addIcons({ 
      statsChartOutline, 
      barbellOutline, 
      timeOutline, 
      flameOutline, 
      calculatorOutline,
      trophyOutline,
      trendingUpOutline
    });
  }

  ngOnInit() {}

  ionViewWillEnter() {
    this.loadStatistics();
  }

  async loadStatistics() {
    const currentUser = this.authService.currentUserValue;
    if (!currentUser) return;

    this.isLoading = true;
    try {
      const workouts = await this.databaseService.getWorkouts(currentUser.uid);
      
      this.totalWorkouts = workouts.length;
      
      const totalMinutes = workouts.reduce((sum, w) => sum + w.durationMinutes, 0);
      this.totalHours = Math.round((totalMinutes / 60) * 10) / 10;
      this.totalCalories = workouts.reduce((sum, w) => sum + w.calories, 0);
      this.averageDuration = this.totalWorkouts > 0 ? Math.round(totalMinutes / this.totalWorkouts) : 0;
      
      this.calculateWeeklyEvolution(workouts);
      this.calculateSportDistribution(workouts);
      
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    } finally {
      this.isLoading = false;
    }
  }

  // Calcula treinos realizados nos últimos 7 dias para evolução semanal
  private calculateWeeklyEvolution(workouts: Workout[]) {
    const weekdays = [
      { dayName: 'Domingo', shortName: 'Dom', duration: 0, percentage: 0 },
      { dayName: 'Segunda-feira', shortName: 'Seg', duration: 0, percentage: 0 },
      { dayName: 'Terça-feira', shortName: 'Ter', duration: 0, percentage: 0 },
      { dayName: 'Quarta-feira', shortName: 'Qua', duration: 0, percentage: 0 },
      { dayName: 'Quinta-feira', shortName: 'Qui', duration: 0, percentage: 0 },
      { dayName: 'Sexta-feira', shortName: 'Sex', duration: 0, percentage: 0 },
      { dayName: 'Sábado', shortName: 'Sáb', duration: 0, percentage: 0 }
    ];

    const today = new Date();
    // Pega o início da semana corrente (Segunda-feira)
    const currentDay = today.getDay(); // 0 = Domingo, 1 = Segunda, etc.
    const distanceToMonday = currentDay === 0 ? 6 : currentDay - 1;
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - distanceToMonday);
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    // Filtra treinos da semana corrente
    const thisWeekWorkouts = workouts.filter(w => {
      const wDate = new Date(w.date + 'T00:00:00');
      return wDate >= startOfWeek && wDate <= endOfWeek;
    });

    // Soma as durações agrupadas por dia da semana
    thisWeekWorkouts.forEach(w => {
      const wDate = new Date(w.date + 'T00:00:00');
      const dayIndex = wDate.getDay(); // 0 = Dom, 1 = Seg, etc.
      weekdays[dayIndex].duration += w.durationMinutes;
    });

    // Acha o maior dia treinado para servir de base 100%
    const maxDuration = Math.max(...weekdays.map(d => d.duration));
    this.maxWeeklyDuration = maxDuration;

    // Calcula a porcentagem de cada dia
    this.weeklyStats = weekdays.map(day => ({
      ...day,
      percentage: maxDuration > 0 ? (day.duration / maxDuration) * 100 : 0
    }));

    // Reordena para começar de Segunda-feira até Domingo (padrão de calendário comercial)
    const sunday = this.weeklyStats.shift();
    if (sunday) this.weeklyStats.push(sunday);
  }

  // Calcula a distribuição percentual dos treinos por esporte
  private calculateSportDistribution(workouts: Workout[]) {
    if (workouts.length === 0) {
      this.sportDistribution = [];
      return;
    }

    const groups: { [key: string]: number } = {};
    workouts.forEach(w => {
      groups[w.sportType] = (groups[w.sportType] || 0) + 1;
    });

    const colors = [
      'bg-primary',     // neon green
      'bg-secondary',   // cyan
      'bg-tertiary',    // purple
      'bg-warning',     // yellow
      'bg-danger',      // red
      'bg-grey'         // slate
    ];

    let colorIndex = 0;
    const dist: SportDistribution[] = Object.keys(groups).map(sport => {
      const count = groups[sport];
      const percentage = Math.round((count / workouts.length) * 100);
      const colorClass = colors[colorIndex % colors.length];
      colorIndex++;

      return {
        name: sport,
        count,
        percentage,
        colorClass
      };
    });

    // Ordena de maior porcentagem para menor
    this.sportDistribution = dist.sort((a, b) => b.count - a.count);
  }
}
