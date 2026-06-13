import { Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

export const routes: Routes = [
  {
    path: '',
    component: TabsPage,
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('../pages/dashboard/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'workouts',
        loadComponent: () =>
          import('../pages/workouts/workouts.page').then((m) => m.WorkoutsPage),
      },
      {
        path: 'events',
        loadComponent: () =>
          import('../pages/events/events.page').then((m) => m.EventsPage),
      },
      {
        path: 'stats',
        loadComponent: () =>
          import('../pages/stats/stats.page').then((m) => m.StatsPage),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('../pages/profile/profile.page').then((m) => m.ProfilePage),
      },
      {
        path: '',
        redirectTo: '/tabs/dashboard',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    redirectTo: '/tabs/dashboard',
    pathMatch: 'full',
  },
];
