import { Injectable } from '@angular/core';
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class FirebaseService {
  private firebaseApp: FirebaseApp | null = null;
  private authInstance: Auth | null = null;
  private firestoreInstance: Firestore | null = null;

  constructor() {
    this.initializeFirebase();
  }

  private initializeFirebase() {
    const config = environment.firebaseConfig;
    // Verifica se as credenciais estão preenchidas
    if (config && config.apiKey && config.apiKey.trim() !== '') {
      try {
        if (getApps().length === 0) {
          this.firebaseApp = initializeApp(config);
        } else {
          this.firebaseApp = getApps()[0];
        }
        this.authInstance = getAuth(this.firebaseApp);
        this.firestoreInstance = getFirestore(this.firebaseApp);
        console.log('SportHub: Firebase inicializado com sucesso.');
      } catch (error) {
        console.error('SportHub: Erro ao inicializar o Firebase:', error);
      }
    } else {
      console.warn('SportHub: Credenciais do Firebase não fornecidas em environment.ts. O aplicativo está rodando em modo LOCAL fallback (dados salvos em LocalStorage/IndexedDB).');
    }
  }

  public get isFirebaseEnabled(): boolean {
    return this.firebaseApp !== null;
  }

  public get auth(): Auth | null {
    return this.authInstance;
  }

  public get db(): Firestore | null {
    return this.firestoreInstance;
  }
}
