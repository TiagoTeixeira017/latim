import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex flex-col items-center justify-center py-16 text-center">
      <i class="pi {{ icon }} text-4xl text-text-muted mb-4"></i>
      <p class="text-text-main font-medium mb-1">{{ message }}</p>
      <p *ngIf="hint" class="text-sm text-text-muted">{{ hint }}</p>
    </div>
  `,
})
export class EmptyStateComponent {
  @Input() icon    = 'pi-inbox';
  @Input() message = 'Sem dados';
  @Input() hint    = '';
}
