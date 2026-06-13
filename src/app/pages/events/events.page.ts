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
  calendarOutline, 
  timeOutline, 
  pinOutline, 
  peopleOutline,
  checkmarkCircleOutline,
  closeCircleOutline
} from 'ionicons/icons';
import { AuthService } from '../../services/auth.service';
import { DatabaseService } from '../../services/database.service';
import { SportEvent } from '../../models/event.model';

@Component({
  selector: 'app-events',
  templateUrl: './events.page.html',
  styleUrls: ['./events.page.scss'],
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
export class EventsPage implements OnInit, ViewWillEnter {
  events: SportEvent[] = [];
  isLoading = true;
  currentUserId = '';
  currentUserDisplayName = '';
  
  // Modal State
  isModalOpen = false;
  eventForm!: FormGroup;
  
  sports = ['Corrida', 'Ciclismo', 'Musculação', 'Natação', 'Futebol', 'Crossfit', 'Outro'];

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private databaseService: DatabaseService,
    private toastController: ToastController
  ) {
    addIcons({ 
      addOutline, 
      closeOutline, 
      saveOutline, 
      calendarOutline, 
      timeOutline, 
      pinOutline, 
      peopleOutline,
      checkmarkCircleOutline,
      closeCircleOutline
    });
  }

  ngOnInit() {
    this.initForm();
    
    // Pega o ID do usuário corrente
    this.authService.currentUser$.subscribe(user => {
      if (user) {
        this.currentUserId = user.uid;
        this.currentUserDisplayName = user.displayName || 'Atleta';
      }
    });
  }

  ionViewWillEnter() {
    this.loadEvents();
  }

  private initForm() {
    const todayStr = new Date().toISOString().split('T')[0];
    this.eventForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(4)]],
      description: ['', [Validators.required, Validators.minLength(10)]],
      date: [todayStr, [Validators.required]],
      time: ['08:00', [Validators.required]],
      location: ['', [Validators.required, Validators.minLength(5)]],
      sportType: ['', [Validators.required]]
    });
  }

  async loadEvents() {
    this.isLoading = true;
    try {
      this.events = await this.databaseService.getEvents();
    } catch (error) {
      console.error('Erro ao buscar eventos:', error);
    } finally {
      this.isLoading = false;
    }
  }

  openAddModal() {
    this.eventForm.reset({
      title: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
      time: '08:00',
      location: '',
      sportType: ''
    });
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
  }

  // --- CONFIRMAR PARTICIPAÇÃO ---
  async toggleParticipation(event: SportEvent) {
    if (!this.currentUserId) return;
    
    const isParticipating = event.participants.includes(this.currentUserId);
    
    try {
      if (isParticipating) {
        await this.databaseService.cancelParticipation(event.id!, this.currentUserId);
        const toast = await this.toastController.create({
          message: 'Participação cancelada com sucesso.',
          duration: 2000,
          color: 'warning',
          position: 'bottom'
        });
        await toast.present();
      } else {
        await this.databaseService.confirmParticipation(event.id!, this.currentUserId);
        const toast = await this.toastController.create({
          message: 'Participação confirmada! Prepare seu equipamento.',
          duration: 2000,
          color: 'success',
          position: 'bottom'
        });
        await toast.present();
      }
      this.loadEvents();
    } catch (error) {
      console.error('Erro ao alternar participação em evento:', error);
    }
  }

  // --- CADASTRAR EVENTO ---
  async onSaveEvent() {
    if (this.eventForm.invalid) {
      this.eventForm.markAllAsTouched();
      return;
    }

    const formVal = this.eventForm.value;
    const eventData: SportEvent = {
      title: formVal.title,
      description: formVal.description,
      date: formVal.date,
      time: formVal.time,
      location: formVal.location,
      sportType: formVal.sportType,
      creatorId: this.currentUserId,
      creatorName: this.currentUserDisplayName,
      participants: [this.currentUserId] // Criador já começa participando do evento!
    };

    try {
      await this.databaseService.addEvent(eventData);
      
      const toast = await this.toastController.create({
        message: 'Evento esportivo criado com sucesso!',
        duration: 2000,
        color: 'success',
        position: 'bottom'
      });
      await toast.present();
      
      this.isModalOpen = false;
      this.loadEvents();
    } catch (error) {
      console.error('Erro ao cadastrar evento:', error);
      const toast = await this.toastController.create({
        message: 'Erro ao criar o evento. Tente novamente.',
        duration: 3000,
        color: 'danger',
        position: 'bottom'
      });
      await toast.present();
    }
  }

  isUserParticipating(event: SportEvent): boolean {
    return event.participants.includes(this.currentUserId);
  }
}
