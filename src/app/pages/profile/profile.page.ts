import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { 
  IonContent, IonHeader, IonTitle, IonToolbar, IonCard, 
  IonCardHeader, IonCardTitle, IonCardContent, IonItem, 
  IonLabel, IonInput, IonSelect, IonSelectOption, IonButton, 
  IonIcon, IonSpinner, IonText, IonAvatar, IonButtons, IonBadge
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { personOutline, fitnessOutline, logOutOutline, saveOutline, calculatorOutline } from 'ionicons/icons';
import { AuthService } from '../../services/auth.service';
import { DatabaseService } from '../../services/database.service';
import { AthleteProfile, UserSession } from '../../models/user.model';
import { Router } from '@angular/router';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, IonContent, IonHeader, 
    IonTitle, IonToolbar, IonCard, IonCardHeader, IonCardTitle, 
    IonCardContent, IonItem, IonLabel, IonInput, IonSelect, 
    IonSelectOption, IonButton, IonIcon, IonSpinner, IonText, IonAvatar,
    IonButtons, IonBadge
  ]
})
export class ProfilePage implements OnInit {
  profileForm: FormGroup;
  isLoading = true;
  isSaving = false;
  bmi: number | null = null;
  bmiClassification = '';
  currentUser: UserSession | null = null;
  successMessage = '';
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private dbService: DatabaseService,
    private router: Router
  ) {
    addIcons({ personOutline, fitnessOutline, logOutOutline, saveOutline, calculatorOutline });
    
    this.profileForm = this.fb.group({
      displayName: ['', [Validators.required, Validators.minLength(2)]],
      age: ['', [Validators.required, Validators.min(10), Validators.max(120)]],
      favoriteSport: ['', Validators.required],
      weight: ['', [Validators.required, Validators.min(20), Validators.max(300)]],
      height: ['', [Validators.required, Validators.min(1.0), Validators.max(2.5)]]
    });
  }

  ngOnInit() {
    this.loadProfile();
    
    // Recalcular IMC sempre que peso ou altura mudarem
    this.profileForm.get('weight')?.valueChanges.subscribe(() => this.calculateBMI());
    this.profileForm.get('height')?.valueChanges.subscribe(() => this.calculateBMI());
  }

  async loadProfile() {
    this.isLoading = true;
    this.currentUser = this.authService.currentUserValue;
    
    if (this.currentUser) {
      try {
        const profile = await this.dbService.getProfile(this.currentUser.uid);
        if (profile) {
          this.profileForm.patchValue({
            displayName: profile.displayName,
            age: profile.age,
            favoriteSport: profile.favoriteSport,
            weight: profile.weight,
            height: profile.height
          });
          this.calculateBMI();
        } else {
          // Pre-fill name from session
          this.profileForm.patchValue({
            displayName: this.currentUser.displayName
          });
        }
      } catch (error) {
        console.error('Erro ao carregar perfil:', error);
      }
    }
    this.isLoading = false;
  }

  calculateBMI() {
    const weight = this.profileForm.get('weight')?.value;
    const height = this.profileForm.get('height')?.value;
    
    if (weight && height && height > 0) {
      this.bmi = weight / (height * height);
      this.classifyBMI(this.bmi);
    } else {
      this.bmi = null;
      this.bmiClassification = '';
    }
  }

  classifyBMI(bmi: number) {
    if (bmi < 18.5) {
      this.bmiClassification = 'Abaixo do peso';
    } else if (bmi >= 18.5 && bmi < 24.9) {
      this.bmiClassification = 'Peso normal';
    } else if (bmi >= 25 && bmi < 29.9) {
      this.bmiClassification = 'Sobrepeso';
    } else {
      this.bmiClassification = 'Obesidade';
    }
  }

  async saveProfile() {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    this.successMessage = '';
    this.errorMessage = '';

    try {
      if (!this.currentUser) throw new Error('Usuário não autenticado.');

      const formValues = this.profileForm.value;
      const profileData: AthleteProfile = {
        uid: this.currentUser.uid,
        email: this.currentUser.email,
        displayName: formValues.displayName,
        age: formValues.age,
        favoriteSport: formValues.favoriteSport,
        weight: formValues.weight,
        height: formValues.height
      };

      await this.dbService.saveProfile(profileData);
      
      // Update session displayName
      this.authService.setProfileComplete(this.currentUser.uid, profileData.displayName);
      
      this.successMessage = 'Perfil atualizado com sucesso!';
      setTimeout(() => this.successMessage = '', 3000);
    } catch (error: any) {
      this.errorMessage = error.message || 'Ocorreu um erro ao salvar o perfil.';
    } finally {
      this.isSaving = false;
    }
  }

  async logout() {
    await this.authService.logout();
    this.router.navigate(['/login'], { replaceUrl: true });
  }

  // Getters para validação visual
  get displayName() { return this.profileForm.get('displayName'); }
  get age() { return this.profileForm.get('age'); }
  get favoriteSport() { return this.profileForm.get('favoriteSport'); }
  get weight() { return this.profileForm.get('weight'); }
  get height() { return this.profileForm.get('height'); }
}
