import { Component, inject } from '@angular/core';
import { CommonModule, AsyncPipe } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';
import { TopbarComponent } from '../topbar/topbar.component';
import { TabNavComponent } from '../tab-nav/tab-nav.component';
import { LoadingService } from '../../core/services/loading.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [
    CommonModule,
    AsyncPipe,
    RouterOutlet,
    ToastModule,
    ButtonModule,
    TopbarComponent,
    TabNavComponent,
  ],
  providers: [MessageService],
  template: `
    <div class="flex flex-col h-screen overflow-hidden bg-background">
      <app-topbar />
      <app-tab-nav />

      <main class="flex-1 overflow-auto">
        <router-outlet />
      </main>
    </div>

    <!-- Global toast — top-right -->
    <p-toast
      position="top-right"
      [breakpoints]="{ '768px': { width: '100%', right: '0', left: '0' } }"
    />

    <!-- Global loading bar -->
    @if (loading$ | async) {
      <div class="fixed top-0 left-0 right-0 h-0.5 z-50 overflow-hidden bg-primary-light">
        <div class="h-full bg-primary animate-pulse w-3/4 rounded-r-full"></div>
      </div>
    }
  `,
})
export class MainLayoutComponent {
  readonly loading$ = inject(LoadingService).loading$;
}
