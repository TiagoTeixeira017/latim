import { Component, inject, signal, computed, LOCALE_ID } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DrawerModule } from 'primeng/drawer';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { TooltipModule } from 'primeng/tooltip';
import { ScheduleService, ScheduleFilters } from '../../../core/services/schedule.service';
import { RoomService } from '../../../core/services/room.service';
import { DoctorService } from '../../../core/services/doctor.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { DurationPipe } from '../../../shared/pipes/duration.pipe';
import { Surgery } from '../../../core/models/surgery.model';
import { Room, SPECIALTY_LABELS } from '../../../core/models/room.model';
import { Doctor } from '../../../core/models/doctor.model';

interface CalendarCell {
  date: Date;
  dateStr: string;
  isToday: boolean;
  surgeries: Surgery[];
}

@Component({
  selector: 'app-schedule-page',
  standalone: true,
  imports: [
    CommonModule, DatePipe, FormsModule,
    ButtonModule, DrawerModule, SelectModule, DatePickerModule, TooltipModule,
    StatusBadgeComponent, DurationPipe,
  ],
  providers: [
    DatePipe,
    { provide: LOCALE_ID, useValue: 'pt' },
  ],
  styles: [`
    .cal-cell { min-height: 120px; }
    .surgery-chip {
      display: block; width: 100%; text-align: left;
      border-radius: 4px; padding: 3px 6px; margin-bottom: 3px;
      font-size: 11px; line-height: 1.35; cursor: pointer;
      border: 1px solid transparent;
      transition: filter 0.15s;
    }
    .surgery-chip:hover { filter: brightness(0.93); }
    .chip-scheduled  { background: #dbeafe; color: #1e40af; border-color: #bfdbfe; }
    .chip-pending    { background: #fef9c3; color: #854d0e; border-color: #fde68a; }
    .chip-cancelled  { background: #fee2e2; color: #991b1b; border-color: #fecaca; text-decoration: line-through; opacity: 0.7; }
    .chip-urgent     { border-left: 3px solid #dc2626 !important; }
    .week-header { background: #F4F8FC; }
    .today-col { background: #eff8ff; }
    .more-badge { font-size:10px; color:#6B7C93; cursor:pointer; padding:2px 4px; }
    .more-badge:hover { text-decoration:underline; }
  `],
  template: `
    <div class="p-6">

      <!-- ── Header ── -->
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 class="text-xl font-semibold text-text-main">Agenda</h1>
          <p class="text-sm text-text-muted mt-0.5">Calendário semanal de cirurgias</p>
        </div>

        <!-- Week navigation -->
        <div class="flex items-center gap-2">
          <p-button icon="pi pi-chevron-left" [rounded]="true" severity="secondary" [outlined]="true"
            pTooltip="Semana anterior" (onClick)="shiftWeek(-1)" />
          <span class="text-sm font-medium text-text-main px-1 whitespace-nowrap">
            {{ weekLabel }}
          </span>
          <p-button icon="pi pi-chevron-right" [rounded]="true" severity="secondary" [outlined]="true"
            pTooltip="Semana seguinte" (onClick)="shiftWeek(1)" />
          <p-button label="Hoje" severity="secondary" [outlined]="true" size="small" (onClick)="goToday()" />
        </div>
      </div>

      <!-- ── Filters ── -->
      <div class="flex flex-wrap items-center gap-3 mb-5 p-4 bg-surface rounded-md border border-border">
        <div class="flex items-center gap-2">
          <label class="text-xs font-medium text-text-muted whitespace-nowrap">Semana</label>
          <p-datepicker [(ngModel)]="pickerDate" dateFormat="dd/mm/yy" [showIcon]="true"
            placeholder="Escolher data" styleClass="w-36" (ngModelChange)="onPickerDate($event)" />
        </div>
        <div class="flex items-center gap-2">
          <label class="text-xs font-medium text-text-muted">Sala</label>
          <p-select [(ngModel)]="filterRoomId" [options]="rooms" optionLabel="name" optionValue="id"
            placeholder="Todas" [showClear]="true" styleClass="w-36" (ngModelChange)="loadWeek()" />
        </div>
        <div class="flex items-center gap-2">
          <label class="text-xs font-medium text-text-muted">Médico</label>
          <p-select [(ngModel)]="filterDoctorId" [options]="doctors" optionLabel="name" optionValue="id"
            placeholder="Todos" [showClear]="true" styleClass="w-44" (ngModelChange)="loadWeek()" />
        </div>
        <div class="flex items-center gap-2">
          <label class="text-xs font-medium text-text-muted">Vista</label>
          <p-select [(ngModel)]="viewMode" [options]="viewOptions" optionLabel="label" optionValue="value"
            styleClass="w-28" (ngModelChange)="loadWeek()" />
        </div>
        <p-button label="Limpar" severity="secondary" [outlined]="true" size="small" icon="pi pi-times"
          (onClick)="clearFilters()" />
      </div>

      <!-- ── Loading ── -->
      @if (loading()) {
        <div class="grid grid-cols-7 gap-px bg-border rounded-md overflow-hidden border border-border animate-pulse">
          @for (d of [1,2,3,4,5,6,7]; track d) {
            <div class="bg-surface p-2">
              <div class="h-4 bg-border rounded w-16 mb-2"></div>
              <div class="h-8 bg-border rounded mb-1"></div>
              <div class="h-8 bg-border rounded"></div>
            </div>
          }
        </div>
      }

      <!-- ── Calendar grid ── -->
      @if (!loading()) {
        <div class="rounded-md border border-border overflow-hidden shadow-sm">

          <!-- Day headers -->
          <div class="grid grid-cols-7 week-header border-b border-border">
            @for (cell of week(); track cell.dateStr) {
              <div class="px-3 py-2 border-r border-border last:border-r-0 text-center"
                   [class.today-col]="cell.isToday">
                <div class="text-xs text-text-muted font-medium uppercase tracking-wide">
                  {{ cell.date | date:'EEE':'':'pt' }}
                </div>
                <div class="text-lg font-semibold mt-0.5"
                     [class.text-primary]="cell.isToday"
                     [class.text-text-main]="!cell.isToday">
                  {{ cell.date | date:'d' }}
                </div>
                <div class="text-xs text-text-muted">{{ cell.date | date:'MMM':'':'pt' }}</div>
                @if (cell.surgeries.length > 0) {
                  <div class="mt-1">
                    <span class="inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-semibold"
                          [class]="cell.surgeries.length > 0 ? 'bg-primary text-white' : 'bg-border text-text-muted'">
                      {{ cell.surgeries.length }}
                    </span>
                  </div>
                }
              </div>
            }
          </div>

          <!-- Surgery chips -->
          <div class="grid grid-cols-7 bg-surface">
            @for (cell of week(); track cell.dateStr) {
              <div class="cal-cell p-2 border-r border-border last:border-r-0 border-t-0"
                   [class.today-col]="cell.isToday">

                @if (cell.surgeries.length === 0) {
                  <p class="text-xs text-text-muted text-center mt-6 opacity-50">—</p>
                }

                @for (s of cell.surgeries.slice(0, maxVisible); track s.id) {
                  <button
                    class="surgery-chip w-full"
                    [class]="chipClass(s)"
                    [pTooltip]="chipTooltip(s)"
                    tooltipPosition="top"
                    (click)="openDetail(s)"
                  >
                    <div class="font-semibold truncate">{{ s.patient?.name ?? '—' }}</div>
                    <div class="opacity-75 truncate">{{ specialtyLabel(s.specialty) }}</div>
                    @if (s.scheduledStart) {
                      <div class="opacity-60">
                        {{ s.scheduledStart | date:'HH:mm' }}
                        @if (s.room) { · {{ s.room.name }} }
                      </div>
                    }
                  </button>
                }

                @if (cell.surgeries.length > maxVisible) {
                  <button class="more-badge" (click)="openDayExpand(cell)">
                    +{{ cell.surgeries.length - maxVisible }} mais
                  </button>
                }
              </div>
            }
          </div>

        </div>

        <!-- Weekly summary -->
        <div class="mt-3 flex items-center gap-4 text-xs text-text-muted">
          <span><i class="pi pi-calendar mr-1"></i>{{ weekTotal }} cirurgia(s) esta semana</span>
          <span class="inline-flex items-center gap-1">
            <span class="inline-block w-3 h-3 rounded chip-scheduled border"></span> Agendada
          </span>
          <span class="inline-flex items-center gap-1">
            <span class="inline-block w-3 h-3 rounded chip-pending border"></span> Pendente
          </span>
          <span class="inline-flex items-center gap-1">
            <span class="inline-block w-3 h-3 rounded chip-cancelled border"></span> Cancelada
          </span>
        </div>
      }

    </div>

    <!-- ── Day expand drawer ── -->
    <p-drawer
      [visible]="dayDrawerVisible()"
      [header]="dayDrawerTitle()"
      position="right"
      [style]="{ width: '380px' }"
      (onHide)="dayDrawerVisible.set(false)"
    >
      <div class="space-y-3">
        @for (s of dayDrawerSurgeries(); track s.id) {
          <button class="w-full text-left rounded-md border border-border p-3 hover:bg-primary-light transition-colors"
            (click)="openDetail(s); dayDrawerVisible.set(false)">
            <div class="flex items-center justify-between mb-1">
              <span class="font-semibold text-sm">{{ s.patient?.name ?? '—' }}</span>
              <app-status-badge [status]="s.status" />
            </div>
            <div class="text-xs text-text-muted">{{ specialtyLabel(s.specialty) }}</div>
            @if (s.scheduledStart) {
              <div class="text-xs text-text-muted mt-1">
                {{ s.scheduledStart | date:'HH:mm' }} – {{ s.scheduledEnd | date:'HH:mm' }}
                · {{ s.duration | duration }}
                @if (s.room) { · {{ s.room.name }} }
              </div>
            }
          </button>
        }
      </div>
    </p-drawer>

    <!-- ── Detail drawer ── -->
    <p-drawer
      [visible]="detailVisible()"
      header="Detalhe da Cirurgia"
      position="right"
      [style]="{ width: '420px' }"
      (onHide)="closeDetail()"
    >
      @if (selectedSurgery()) {
        <div class="space-y-4 text-sm">
          <div class="grid grid-cols-2 gap-4">
            <div><p class="text-xs text-text-muted mb-0.5">Paciente</p>
              <p class="font-medium">{{ selectedSurgery()!.patient?.name ?? '—' }}</p></div>
            <div><p class="text-xs text-text-muted mb-0.5">Status</p>
              <app-status-badge [status]="selectedSurgery()!.status" /></div>
            <div><p class="text-xs text-text-muted mb-0.5">Especialidade</p>
              <p class="font-medium">{{ specialtyLabel(selectedSurgery()!.specialty) }}</p></div>
            <div><p class="text-xs text-text-muted mb-0.5">Tipo</p>
              <p class="font-medium" [class.text-danger]="selectedSurgery()!.type === 'URGENT'">
                {{ selectedSurgery()!.type === 'URGENT' ? 'Urgente' : 'Electiva' }}</p></div>
            <div><p class="text-xs text-text-muted mb-0.5">Médico</p>
              <p class="font-medium">{{ selectedSurgery()!.doctor?.name ?? '—' }}</p></div>
            <div><p class="text-xs text-text-muted mb-0.5">Sala</p>
              <p class="font-medium">{{ selectedSurgery()!.room?.name ?? '—' }}</p></div>
            <div><p class="text-xs text-text-muted mb-0.5">Início</p>
              <p class="font-medium">{{ selectedSurgery()!.scheduledStart | date:'HH:mm' }}</p></div>
            <div><p class="text-xs text-text-muted mb-0.5">Fim</p>
              <p class="font-medium">{{ selectedSurgery()!.scheduledEnd | date:'HH:mm' }}</p></div>
            <div><p class="text-xs text-text-muted mb-0.5">Duração</p>
              <p class="font-medium">{{ selectedSurgery()!.duration | duration }}</p></div>
            <div><p class="text-xs text-text-muted mb-0.5">Urgência</p>
              <p class="font-medium">{{ selectedSurgery()!.urgencyLevel }}/10</p></div>
          </div>
        </div>
      }
    </p-drawer>
  `,
})
export class SchedulePageComponent {
  private readonly scheduleSvc = inject(ScheduleService);
  private readonly roomSvc     = inject(RoomService);
  private readonly doctorSvc   = inject(DoctorService);

  // state
  loading         = signal(false);
  week            = signal<CalendarCell[]>([]);
  selectedSurgery = signal<Surgery | null>(null);
  detailVisible   = signal(false);
  dayDrawerVisible = signal(false);
  dayDrawerTitle   = signal('');
  dayDrawerSurgeries = signal<Surgery[]>([]);

  // filters
  filterRoomId:   string | null = null;
  filterDoctorId: string | null = null;
  pickerDate:     Date | null   = null;
  viewMode = 'week';
  viewOptions = [
    { label: 'Semana', value: 'week' },
    { label: 'Dia',    value: 'day'  },
  ];

  rooms:   Room[]   = [];
  doctors: Doctor[] = [];

  maxVisible = 4;

  private weekStart = this.getMonday(new Date());

  get weekLabel(): string {
    const end = new Date(this.weekStart);
    end.setDate(end.getDate() + 6);
    const fmt = (d: Date) => d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' });
    return `${fmt(this.weekStart)} – ${fmt(end)} ${end.getFullYear()}`;
  }

  get weekTotal(): number {
    return this.week().reduce((acc, c) => acc + c.surgeries.length, 0);
  }

  constructor() {
    this.roomSvc.getAllUnpaged().subscribe(r => { this.rooms = r.data; });
    this.doctorSvc.getAll({ page: 1, pageSize: 200 }).subscribe(r => { this.doctors = r.data; });
    this.loadWeek();
  }

  loadWeek(): void {
    const days = this.viewMode === 'day' ? 1 : 7;
    const cells: CalendarCell[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < days; i++) {
      const d = new Date(this.weekStart);
      d.setDate(d.getDate() + i);
      const isToday = d.toDateString() === today.toDateString();
      cells.push({ date: d, dateStr: this.fmt(d), isToday, surgeries: [] });
    }

    this.loading.set(true);
    this.week.set(cells);

    // fire one request per day in parallel
    let done = 0;
    cells.forEach(cell => {
      const filters: ScheduleFilters = { date: cell.dateStr };
      if (this.filterRoomId)   filters.roomId   = this.filterRoomId;
      if (this.filterDoctorId) filters.doctorId = this.filterDoctorId;

      this.scheduleSvc.getSchedule(filters).subscribe({
        next: res => {
          cell.surgeries = (res.data ?? []).sort((a, b) =>
            (a.scheduledStart ?? '').localeCompare(b.scheduledStart ?? ''));
          done++;
          if (done === cells.length) {
            this.week.set([...cells]);
            this.loading.set(false);
          }
        },
        error: () => { done++; if (done === cells.length) this.loading.set(false); },
      });
    });
  }

  shiftWeek(delta: number): void {
    this.weekStart.setDate(this.weekStart.getDate() + delta * (this.viewMode === 'day' ? 1 : 7));
    this.weekStart = new Date(this.weekStart);
    this.loadWeek();
  }

  goToday(): void {
    this.weekStart = this.getMonday(new Date());
    this.loadWeek();
  }

  onPickerDate(d: Date | null): void {
    if (!d) return;
    this.weekStart = this.getMonday(d);
    this.loadWeek();
  }

  clearFilters(): void {
    this.filterRoomId   = null;
    this.filterDoctorId = null;
    this.pickerDate     = null;
    this.viewMode       = 'week';
    this.weekStart      = this.getMonday(new Date());
    this.loadWeek();
  }

  openDetail(s: Surgery): void {
    this.selectedSurgery.set(s);
    this.detailVisible.set(true);
  }

  closeDetail(): void {
    this.detailVisible.set(false);
    setTimeout(() => this.selectedSurgery.set(null), 300);
  }

  openDayExpand(cell: CalendarCell): void {
    const d = cell.date.toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' });
    this.dayDrawerTitle.set(d.charAt(0).toUpperCase() + d.slice(1));
    this.dayDrawerSurgeries.set(cell.surgeries);
    this.dayDrawerVisible.set(true);
  }

  chipClass(s: Surgery): string {
    const base = s.status === 'SCHEDULED' ? 'chip-scheduled'
               : s.status === 'CANCELLED' ? 'chip-cancelled'
               : 'chip-pending';
    return `surgery-chip ${base}${s.type === 'URGENT' ? ' chip-urgent' : ''}`;
  }

  chipTooltip(s: Surgery): string {
    const start = s.scheduledStart ? new Date(s.scheduledStart).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : '';
    const end   = s.scheduledEnd   ? new Date(s.scheduledEnd).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : '';
    const parts = [
      s.patient?.name ?? '—',
      this.specialtyLabel(s.specialty),
      s.doctor?.name ? `Dr. ${s.doctor.name}` : '',
      s.room?.name ?? '',
      start && end ? `${start} – ${end}` : '',
    ].filter(Boolean);
    return parts.join(' · ');
  }

  specialtyLabel(s: string): string {
    return SPECIALTY_LABELS[s as keyof typeof SPECIALTY_LABELS] ?? s;
  }

  private getMonday(d: Date): Date {
    const day = new Date(d);
    day.setHours(0, 0, 0, 0);
    const dow = day.getDay();
    const diff = dow === 0 ? -6 : 1 - dow;
    day.setDate(day.getDate() + diff);
    return day;
  }

  private fmt(d: Date): string {
    return d.toISOString().split('T')[0];
  }
}
