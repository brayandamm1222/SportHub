import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { FirebaseService } from './firebase.service';
import { UserSession } from '../models/user.model';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendPasswordResetEmail, 
  signOut, 
  updateProfile,
  User as FirebaseUser 
} from 'firebase/auth';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<UserSession | null>(null);
  public currentUser$: Observable<UserSession | null> = this.currentUserSubject.asObservable();

  constructor(private firebaseService: FirebaseService) {
    this.checkInitialSession();
  }

  private checkInitialSession() {
    if (this.firebaseService.isFirebaseEnabled && this.firebaseService.auth) {
      // Monitora o estado de autenticação do Firebase
      this.firebaseService.auth.onAuthStateChanged((user: FirebaseUser | null) => {
        if (user) {
          const session: UserSession = {
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || 'Atleta',
            profileComplete: this.checkIfLocalProfileExists(user.uid)
          };
          this.currentUserSubject.next(session);
        } else {
          this.currentUserSubject.next(null);
        }
      });
    } else {
      // Monitora a sessão local
      const localUser = localStorage.getItem('sporthub_current_user');
      if (localUser) {
        try {
          const parsed = JSON.parse(localUser) as UserSession;
          this.currentUserSubject.next(parsed);
        } catch {
          this.currentUserSubject.next(null);
        }
      }
    }
  }

  private checkIfLocalProfileExists(uid: string): boolean {
    const profiles = localStorage.getItem('sporthub_profiles');
    if (profiles) {
      try {
        const parsed = JSON.parse(profiles);
        return !!parsed[uid];
      } catch {
        return false;
      }
    }
    return false;
  }

  public get currentUserValue(): UserSession | null {
    return this.currentUserSubject.value;
  }

  public isAuthenticated(): boolean {
    return this.currentUserSubject.value !== null;
  }

  // --- LOGIN ---
  public async login(email: string, password: string): Promise<UserSession> {
    if (this.firebaseService.isFirebaseEnabled && this.firebaseService.auth) {
      const credential = await signInWithEmailAndPassword(this.firebaseService.auth, email, password);
      const user = credential.user;
      const session: UserSession = {
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || 'Atleta',
        profileComplete: this.checkIfLocalProfileExists(user.uid)
      };
      this.currentUserSubject.next(session);
      return session;
    } else {
      // Autenticação Local (Fallback)
      const usersStr = localStorage.getItem('sporthub_users') || '[]';
      const users = JSON.parse(usersStr) as any[];
      const foundUser = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);

      if (!foundUser) {
        throw new Error('E-mail ou senha incorretos.');
      }

      const session: UserSession = {
        uid: foundUser.uid,
        email: foundUser.email,
        displayName: foundUser.displayName,
        profileComplete: this.checkIfLocalProfileExists(foundUser.uid)
      };

      localStorage.setItem('sporthub_current_user', JSON.stringify(session));
      this.currentUserSubject.next(session);
      return session;
    }
  }

  // --- CADASTRO ---
  public async register(name: string, email: string, password: string): Promise<UserSession> {
    if (this.firebaseService.isFirebaseEnabled && this.firebaseService.auth) {
      const credential = await createUserWithEmailAndPassword(this.firebaseService.auth, email, password);
      const user = credential.user;
      
      // Atualizar o nome do perfil no Firebase
      await updateProfile(user, { displayName: name });

      const session: UserSession = {
        uid: user.uid,
        email: user.email || '',
        displayName: name,
        profileComplete: false
      };
      this.currentUserSubject.next(session);
      return session;
    } else {
      // Cadastro Local (Fallback)
      const usersStr = localStorage.getItem('sporthub_users') || '[]';
      const users = JSON.parse(usersStr) as any[];

      const userExists = users.some(u => u.email.toLowerCase() === email.toLowerCase());
      if (userExists) {
        throw new Error('Este e-mail já está cadastrado.');
      }

      const uid = 'local_uid_' + Math.random().toString(36).substr(2, 9);
      const newUser = {
        uid,
        displayName: name,
        email: email,
        password
      };

      users.push(newUser);
      localStorage.setItem('sporthub_users', JSON.stringify(users));

      const session: UserSession = {
        uid,
        email,
        displayName: name,
        profileComplete: false
      };

      localStorage.setItem('sporthub_current_user', JSON.stringify(session));
      this.currentUserSubject.next(session);
      return session;
    }
  }

  // --- RECUPERAÇÃO DE SENHA ---
  public async recoverPassword(email: string): Promise<void> {
    if (this.firebaseService.isFirebaseEnabled && this.firebaseService.auth) {
      await sendPasswordResetEmail(this.firebaseService.auth, email);
    } else {
      // Simulação Local
      const usersStr = localStorage.getItem('sporthub_users') || '[]';
      const users = JSON.parse(usersStr) as any[];
      const userExists = users.some(u => u.email.toLowerCase() === email.toLowerCase());

      if (!userExists) {
        throw new Error('E-mail não encontrado no sistema.');
      }
      
      // Apenas simula sucesso
      console.log(`SportHub Local Auth: E-mail de recuperação simulado enviado para ${email}`);
    }
  }

  // --- LOGOUT ---
  public async logout(): Promise<void> {
    if (this.firebaseService.isFirebaseEnabled && this.firebaseService.auth) {
      await signOut(this.firebaseService.auth);
    } else {
      localStorage.removeItem('sporthub_current_user');
      this.currentUserSubject.next(null);
    }
  }

  // Atualiza dinamicamente o status da completude do perfil
  public setProfileComplete(uid: string, name: string) {
    const current = this.currentUserSubject.value;
    if (current && current.uid === uid) {
      const updated: UserSession = {
        ...current,
        displayName: name,
        profileComplete: true
      };
      if (!this.firebaseService.isFirebaseEnabled) {
        localStorage.setItem('sporthub_current_user', JSON.stringify(updated));
      }
      this.currentUserSubject.next(updated);
    }
  }
}
