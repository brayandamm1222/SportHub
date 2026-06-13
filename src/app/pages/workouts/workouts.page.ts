import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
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
  IonSpinner, 
  IonBadge, 
  IonButtons,
  IonFab,
  IonFabButton,
  IonModal,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  ToastController,
  AlertController,
  ViewWillEnter,
  IonGrid,
  IonRow,
  IonCol
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { 
  addOutline, 
  closeOutline, 
  saveOutline, 
  trashOutline, 
  createOutline, 
  barbellOutline, 
  timeOutline, 
  flameOutline,
  calendarOutline,
  informationCircleOutline
} from 'ionicons/icons';
import { AuthService } from '../../services/auth.service';
import { DatabaseService } from '../../services/database.service';
import { Workout } from '../../models/workout.model';

@Component({
  selector: 'app-workouts',
  templateUrl: './workouts.page.html',
  styleUrls: ['./workouts.page.scss'],
  standalone: true,
  imports: [
    CommonModule, 
    ReactiveFormsModule,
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
    IonSpinner, 
    IonBadge, 
    IonButtons,
    IonFab,
    IonFabButton,
    IonModal,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonTextarea,
    IonGrid,
    IonRow,
    IonCol
  ]
})
export class WorkoutsPage implements OnInit, ViewWillEnter {
  workouts: Workout[] = [];
  isLoading = true;
  
  // Modal State
  isModalOpen = false;
  isEditMode = false;
  editingWorkoutId?: string;
  workoutForm!: FormGroup;
  
  // Details Modal State
  isDetailsModalOpen = false;
  selectedWorkout: Workout | null = null;

  sports = ['Corrida', 'Ciclismo', 'Musculação', 'Natação', 'Futebol', 'Crossfit', 'Ioga', 'Outro'];

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private databaseService: DatabaseService,
    private toastController: ToastController,
    private alertController: AlertController
  ) {
    addIcons({ 
      addOutline, 
      closeOutline, 
      saveOutline, 
      trashOutline, 
      createOutline, 
      barbellOutline, 
      timeOutline, 
      flameOutline,
      calendarOutline,
      informationCircleOutline
    });
  }

  ngOnInit() {
    this.initForm();
  }

  ionViewWillEnter() {
    this.loadWorkouts();
  }

  private initForm() {
    const todayStr = new Date().toISOString().split('T')[0];
    this.workoutForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(3)]],
      sportType: ['', [Validators.required]],
      durationMinutes: ['', [Validators.required, Validators.min(1)]],
      date: [todayStr, [Validators.required]],
      intensity: ['media', [Validators.required]],
      calories: ['', [Validators.min(0)]],
      notes: ['']
    });

    // Escuta mudanças de esporte e duração para estimar calorias automaticamente
    this.workoutForm.get('sportType')?.valueChanges.subscribe(() => this.estimateCalories());
    this.workoutForm.get('durationMinutes')?.valueChanges.subscribe(() => this.estimateCalories());
  }

  async loadWorkouts() {
    const currentUser = this.authService.currentUserValue;
    if (!currentUser) return;

    this.isLoading = true;
    try {
      this.workouts = await this.databaseService.getWorkouts(currentUser.uid);
    } catch (error) {
      console.error('Erro ao buscar treinos:', error);
    } finally {
      this.isLoading = false;
    }
  }

  // Estimação automática de calorias baseada em taxa metabólica de atividades típicas
  private estimateCalories() {
    const sport = this.workoutForm.get('sportType')?.value;
    const duration = this.workoutForm.get('durationMinutes')?.value;

    if (!sport || !duration || duration <= 0) return;

    let factor = 6; // outro
    switch (sport) {
      case 'Corrida': factor = 10; break;
      case 'Ciclismo': factor = 8; break;
      case 'Musculação': factor = 5; break;
      case 'Natação': factor = 9; break;
      case 'Futebol': factor = 8.5; break;
      case 'Crossfit': factor = 11; break;
      case 'Ioga': factor = 3; break;
    }

    const estimated = Math.round(duration * factor);
    this.workoutForm.get('calories')?.setValue(estimated, { emitEvent: false });
  }

  // --- ABRIR MODAL ADICIONAR ---
  openAddModal() {
    this.isEditMode = false;
    this.editingWorkoutId = undefined;
    this.workoutForm.reset({
      title: '',
      sportType: '',
      durationMinutes: '',
      date: new Date().toISOString().split('T')[0],
      intensity: 'media',
      calories: '',
      notes: ''
    });
    this.isModalOpen = true;
  }

  // --- ABRIR MODAL EDITAR ---
  openEditModal(workout: Workout) {
    this.isEditMode = true;
    this.editingWorkoutId = workout.id;
    this.workoutForm.patchValue({
      title: workout.title,
      sportType: workout.sportType,
      durationMinutes: workout.durationMinutes,
      date: workout.date,
      intensity: workout.intensity,
      calories: workout.calories,
      notes: workout.notes
    });
    this.isDetailsModalOpen = false; // fecha se veio da tela de detalhes
    this.isModalOpen = true;
  }

  // --- VISUALIZAR DETALHES ---
  viewDetails(workout: Workout) {
    this.selectedWorkout = workout;
    this.isDetailsModalOpen = true;
  }

  closeDetailsModal() {
    this.selectedWorkout = null;
    this.isDetailsModalOpen = false;
  }

  closeModal() {
    this.isModalOpen = false;
  }

  // --- SALVAR TREINO (C/U) ---
  async onSaveWorkout() {
    if (this.workoutForm.invalid) {
      this.workoutForm.markAllAsTouched();
      return;
    }

    const currentUser = this.authService.currentUserValue;
    if (!currentUser) return;

    const formVal = this.workoutForm.value;
    const workoutData: Workout = {
      id: this.editingWorkoutId,
      userId: currentUser.uid,
      title: formVal.title,
      sportType: formVal.sportType,
      durationMinutes: Number(formVal.durationMinutes),
      date: formVal.date,
      intensity: formVal.intensity,
      calories: Number(formVal.calories || 0),
      notes: formVal.notes
    };

    try {
      if (this.isEditMode) {
        await this.databaseService.updateWorkout(workoutData);
        const toast = await this.toastController.create({
          message: 'Treino atualizado com sucesso!',
          duration: 2000,
          color: 'success',
          position: 'bottom'
        });
        await toast.present();
      } else {
        await this.databaseService.addWorkout(workoutData);
        const toast = await this.toastController.create({
          message: 'Treino cadastrado com sucesso!',
          duration: 2000,
          color: 'success',
          position: 'bottom'
        });
        await toast.present();
      }
      this.isModalOpen = false;
      this.loadWorkouts();
    } catch (error) {
      console.error('Erro ao salvar treino:', error);
      const toast = await this.toastController.create({
        message: 'Erro ao salvar o treino. Tente novamente.',
        duration: 3000,
        color: 'danger',
        position: 'bottom'
      });
      await toast.present();
    }
  }

  // --- EXCLUIR TREINO (D) ---
  async onDeleteWorkout(workoutId?: string) {
    if (!workoutId) return;

    const alert = await this.alertController.create({
      header: 'Confirmar Exclusão',
      message: 'Você tem certeza que deseja excluir este treino permanentemente?',
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Excluir',
          role: 'destructive',
          handler: async () => {
            try {
              await this.databaseService.deleteWorkout(workoutId);
              
              const toast = await this.toastController.create({
                message: 'Treino excluído com sucesso.',
                duration: 2000,
                color: 'success',
                position: 'bottom'
              });
              await toast.present();
              
              this.isDetailsModalOpen = false;
              this.loadWorkouts();
            } catch (error) {
              console.error('Erro ao excluir treino:', error);
            }
          }
        }
      ]
    });

    await alert.present();
  }
}
