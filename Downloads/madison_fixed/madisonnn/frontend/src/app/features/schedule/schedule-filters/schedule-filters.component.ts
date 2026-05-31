import { Component, Input, Output, EventEmitter, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { RoomService } from '../../../core/services/room.service';
import { DoctorService } from '../../../core/services/doctor.service';
import { Room } from '../../../core/models/room.model';
import { Doctor } from '../../../core/models/doctor.model';

export interface ScheduleFilterValues {
  date: Date | null;
  roomId: string | null;
  doctorId: string | null;
}

@Component({
  selector: 'app-schedule-filters',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePickerModule, SelectModule, ButtonModule],
  template: `
    <div class="flex flex-wrap items-center gap-3 mb-5 p-4 bg-surface rounded-md border border-border">
      <div class="flex items-center gap-2">
        <label class="text-xs font-medium text-text-muted whitespace-nowrap">Data</label>
        <p-datepicker
          [(ngModel)]="filters.date"
          dateFormat="dd/mm/yy"
          [showIcon]="true"
          placeholder="Hoje"
          styleClass="w-36"
          (ngModelChange)="emit()"
        />
      </div>

      <div class="flex items-center gap-2">
        <label class="text-xs font-medium text-text-muted">Sala</label>
        <p-select
          [(ngModel)]="filters.roomId"
          [options]="rooms"
          optionLabel="name"
          optionValue="id"
          placeholder="Todas"
          [showClear]="true"
          styleClass="w-36"
          (ngModelChange)="emit()"
        />
      </div>

      <div class="flex items-center gap-2">
        <label class="text-xs font-medium text-text-muted">Médico</label>
        <p-select
          [(ngModel)]="filters.doctorId"
          [options]="doctors"
          optionLabel="name"
          optionValue="id"
          placeholder="Todos"
          [showClear]="true"
          styleClass="w-44"
          (ngModelChange)="emit()"
        />
      </div>

      <p-button
        label="Limpar"
        severity="secondary"
        [outlined]="true"
        size="small"
        icon="pi pi-times"
        (onClick)="clear()"
      />
    </div>
  `,
})
export class ScheduleFiltersComponent implements OnInit {
  @Output() filtersChange = new EventEmitter<ScheduleFilterValues>();

  private readonly roomService   = inject(RoomService);
  private readonly doctorService = inject(DoctorService);

  filters: ScheduleFilterValues = { date: new Date(), roomId: null, doctorId: null };
  rooms:   Room[]   = [];
  doctors: Doctor[] = [];

  ngOnInit(): void {
    this.roomService.getAllUnpaged().subscribe(r => { this.rooms = r.data; });
    this.doctorService.getAll({ page: 1, pageSize: 100 }).subscribe(r => { this.doctors = r.data; });
    this.emit();
  }

  emit(): void { this.filtersChange.emit({ ...this.filters }); }

  clear(): void {
    this.filters = { date: new Date(), roomId: null, doctorId: null };
    this.emit();
  }
}
