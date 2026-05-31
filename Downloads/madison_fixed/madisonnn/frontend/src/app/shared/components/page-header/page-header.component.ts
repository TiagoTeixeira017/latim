import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-xl font-semibold text-text-main">{{ title }}</h1>
        <p *ngIf="subtitle" class="text-sm text-text-muted mt-0.5">{{ subtitle }}</p>
      </div>
      <ng-content select="[actions]"></ng-content>
    </div>
  `,
})
export class PageHeaderComponent {
  @Input({ required: true }) title = '';
  @Input() subtitle = '';
}
