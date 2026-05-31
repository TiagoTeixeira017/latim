import { Component, Input, Output, EventEmitter, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MessageService } from 'primeng/api';
import { SidePanelComponent } from '../../../shared/components/side-panel/side-panel.component';
import { RoomFormComponent } from '../room-form/room-form.component';
import { RoomService } from '../../../core/services/room.service';
import { Room } from '../../../core/models/room.model';

@Component({
  selector: 'app-room-side-panel',
  standalone: true,
  imports: [CommonModule, SidePanelComponent, RoomFormComponent],
  template: `
    <app-side-panel [title]="room ? 'Editar Sala' : 'Nova Sala'"
      [(visible)]="visible" [saving]="saving"
      (visibleChange)="visibleChange.emit($event)" (saved)="save()" (closed)="closed.emit()">
      @if (visible) { <app-room-form #formRef [room]="room" /> }
    </app-side-panel>
  `,
})
export class RoomSidePanelComponent {
  @Input() room: Room | null = null;
  @Input()  visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() saved  = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();
  @ViewChild('formRef') formRef!: RoomFormComponent;

  saving = false;
  private readonly svc = inject(RoomService);
  private readonly ms  = inject(MessageService);

  save(): void {
    const value = this.formRef?.getValue(); if (!value) return;
    this.saving = true;
    const req = this.room ? this.svc.update(this.room.id, value) : this.svc.create(value);
    req.subscribe({
      next: () => {
        this.saving = false; this.visible = false; this.visibleChange.emit(false);
        this.ms.add({ severity: 'success', summary: 'Sucesso', detail: 'Sala guardada com sucesso' });
        this.saved.emit();
      },
      error: () => { this.saving = false; },
    });
  }
}
