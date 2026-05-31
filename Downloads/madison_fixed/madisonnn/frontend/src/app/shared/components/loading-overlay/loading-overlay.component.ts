import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProgressSpinnerModule } from 'primeng/progressspinner';

@Component({
  selector: 'app-loading-overlay',
  standalone: true,
  imports: [CommonModule, ProgressSpinnerModule],
  template: `
    @if (loading) {
      <div class="loading-overlay">
        <p-progressspinner styleClass="w-10 h-10" strokeWidth="3" />
      </div>
    }
  `,
})
export class LoadingOverlayComponent {
  @Input() loading = false;
}
