import { Component } from '@angular/core';

@Component({
  selector: 'app-topbar',
  standalone: true,
  template: `
    <header class="h-14 bg-surface shadow-sm border-b border-border flex items-center px-6 shrink-0 z-20">
      <div class="flex items-center gap-3">
        <div class="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-sm">
          <i class="pi pi-heart-fill text-white text-sm"></i>
        </div>
        <div class="flex flex-col leading-none">
          <span class="text-primary font-bold text-base tracking-tight">CirurgIA</span>
          <span class="text-text-muted text-[10px] font-medium tracking-wide uppercase">Bloco Operatório</span>
        </div>
      </div>
    </header>
  `,
})
export class TopbarComponent {}
