import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { DurationPipe } from '../../../shared/pipes/duration.pipe';
import { SurgerySidePanelComponent } from '../surgery-side-panel/surgery-side-panel.component';
import { SurgeryService } from '../../../core/services/surgery.service';
import { Surgery, SurgeryStatus, SurgeryType } from '../../../core/models/surgery.model';
import { SPECIALTY_LABELS, SPECIALTIES, Specialty } from '../../../core/models/room.model';

@Component({
  selector: 'app-surgery-list-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, TableModule, TagModule, SelectModule, InputTextModule, TooltipModule,
    PageHeaderComponent, StatusBadgeComponent, DurationPipe,
    SurgerySidePanelComponent,
  ],
  template: `
    <div class="p-6">
      <app-page-header title="Cirurgias" subtitle="Gestão e agendamento de cirurgias">
        <div actions class="flex gap-2">
          <p-button label="Limpar filtros" severity="secondary" [outlined]="true"
            icon="pi pi-times" size="small" (onClick)="clearFilters()" />
          <p-button label="Nova Cirurgia" icon="pi pi-plus" (onClick)="openCreate()" />
        </div>
      </app-page-header>

      <div class="bg-surface rounded-2xl border border-border overflow-hidden relative shadow-sm">
        <p-table
          [value]="rows()"
          [lazy]="true"
          [loading]="loading()"
          [totalRecords]="total()"
          [rows]="pageSize"
          [first]="(page() - 1) * pageSize"
          [paginator]="true"
          [rowsPerPageOptions]="[10,20,50]"
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
          currentPageReportTemplate="{first}–{last} de {totalRecords}"
          [showCurrentPageReport]="true"
          (onLazyLoad)="onLazyLoad($event)"
          styleClass="p-datatable-sm"
        >
          <!-- Column headers with filter row -->
          <ng-template pTemplate="header">
            <tr>
              <th>Paciente</th>
              <th>Especialidade</th>
              <th>Tipo</th>
              <th>Urgência</th>
              <th>Duração</th>
              <th>Status</th>
              <th>Hora</th>
              <th>Médico</th>
              <th>Sala</th>
              <th style="width:90px">Acções</th>
            </tr>
            <tr class="filter-row">
              <th>
                <input pInputText [(ngModel)]="f.patient" (ngModelChange)="onFilterChange()"
                  placeholder="Nome…" class="w-full text-xs p-1" />
              </th>
              <th>
                <p-select [(ngModel)]="f.specialty" [options]="specialtyOpts"
                  optionLabel="label" optionValue="value"
                  placeholder="Todas" [showClear]="true" styleClass="w-full text-xs"
                  (ngModelChange)="onFilterChange()" />
              </th>
              <th>
                <p-select [(ngModel)]="f.type" [options]="typeOpts"
                  optionLabel="label" optionValue="value"
                  placeholder="Todos" [showClear]="true" styleClass="w-full text-xs"
                  (ngModelChange)="onFilterChange()" />
              </th>
              <th>
                <p-select [(ngModel)]="f.urgency" [options]="urgencyOpts"
                  optionLabel="label" optionValue="value"
                  placeholder="Todos" [showClear]="true" styleClass="w-full text-xs"
                  (ngModelChange)="onFilterChange()" />
              </th>
              <th></th>
              <th>
                <p-select [(ngModel)]="f.status" [options]="statusOpts"
                  optionLabel="label" optionValue="value"
                  placeholder="Todos" [showClear]="true" styleClass="w-full text-xs"
                  (ngModelChange)="onFilterChange()" />
              </th>
              <th></th>
              <th>
                <input pInputText [(ngModel)]="f.doctor" (ngModelChange)="onFilterChange()"
                  placeholder="Médico…" class="w-full text-xs p-1" />
              </th>
              <th>
                <input pInputText [(ngModel)]="f.room" (ngModelChange)="onFilterChange()"
                  placeholder="Sala…" class="w-full text-xs p-1" />
              </th>
              <th></th>
            </tr>
          </ng-template>

          <ng-template pTemplate="body" let-s>
            <tr>
              <td class="font-medium">{{ s.patient?.name ?? '—' }}</td>
              <td>{{ specialtyLabel(s.specialty) }}</td>
              <td>
                <span [class]="s.type === 'URGENT'
                  ? 'text-danger font-semibold'
                  : 'text-text-muted'">
                  {{ s.type === 'URGENT' ? 'Urgente' : 'Electiva' }}
                </span>
              </td>
              <td>
                <div class="flex items-center gap-1">
                  <div class="w-12 h-1.5 rounded-full bg-border overflow-hidden">
                    <div class="h-full rounded-full bg-primary transition-all"
                         [style.width.%]="s.urgencyLevel * 10"></div>
                  </div>
                  <span class="text-xs">{{ s.urgencyLevel }}/10</span>
                </div>
              </td>
              <td>{{ s.duration | duration }}</td>
              <td><app-status-badge [status]="s.status" /></td>
              <td>
                @if (s.scheduledStart) {
                  <div class="flex flex-col gap-0.5">
                    <span class="text-xs font-medium text-text-main">{{ formatDate(s.scheduledStart) }}</span>
                    <span class="text-xs text-primary font-semibold">{{ formatTime(s.scheduledStart) }}
                      @if (s.scheduledEnd) { <span class="text-text-muted font-normal">→ {{ formatTime(s.scheduledEnd) }}</span> }
                    </span>
                    @if (s.isFixed) {
                      <span class="inline-flex items-center gap-0.5 text-[10px] text-amber-600 font-medium">
                        <i class="pi pi-lock text-[9px]"></i> Fixada
                      </span>
                    }
                  </div>
                } @else {
                  <span class="text-text-muted text-xs">—</span>
                }
              </td>
              <td>{{ s.doctor?.name ?? '—' }}</td>
              <td>{{ s.room?.name ?? '—' }}</td>
              <td>
                <div class="flex items-center gap-1">
                  <p-button icon="pi pi-pencil" [rounded]="true" severity="secondary" size="small"
                    [text]="true" (onClick)="openEdit(s)" pTooltip="Editar" />
                  <p-button icon="pi pi-trash" [rounded]="true" severity="danger" size="small"
                    [text]="true" (onClick)="confirmDelete(s)" pTooltip="Eliminar" />
                </div>
              </td>
            </tr>
          </ng-template>

          <ng-template pTemplate="emptymessage">
            <tr><td colspan="10" class="text-center py-12 text-text-muted">
              <i class="pi pi-inbox text-3xl block mb-2"></i>Sem cirurgias
            </td></tr>
          </ng-template>
        </p-table>
      </div>
    </div>

    <!-- Delete confirm -->
    @if (deleteTarget()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
        <div class="bg-surface rounded-2xl shadow-xl p-6 max-w-sm w-full mx-4">
          <div class="flex items-start gap-3 mb-5">
            <i class="pi pi-exclamation-triangle text-warning text-xl mt-0.5"></i>
            <div>
              <p class="font-semibold text-text-main mb-1">Eliminar cirurgia</p>
              <p class="text-sm text-text-muted">Esta acção não pode ser revertida.</p>
            </div>
          </div>
          <div class="flex justify-end gap-3">
            <p-button label="Cancelar" severity="secondary" [outlined]="true" (onClick)="deleteTarget.set(null)" />
            <p-button label="Eliminar" severity="danger" [loading]="deleting()" (onClick)="doDelete()" />
          </div>
        </div>
      </div>
    }

    <app-surgery-side-panel
      [visible]="panelVisible()"
      [surgery]="editTarget()"
      (visibleChange)="panelVisible.set($event)"
      (saved)="load()"
      (closed)="editTarget.set(null)"
    />
  `,
  styles: [`
    .filter-row th {
      padding: 4px 8px;
      background: #f8fafc;
      border-top: 1px solid #D0DFF0;
    }
    :host ::ng-deep .p-select { width: 100%; }
    :host ::ng-deep .p-select .p-select-label { font-size: 12px; padding: 4px 6px; }
    :host ::ng-deep .p-inputtext.text-xs { font-size: 12px; }
  `],
})
export class SurgeryListPageComponent {
  private readonly svc = inject(SurgeryService);
  private readonly ms  = inject(MessageService);

  rows     = signal<Surgery[]>([]);
  total    = signal(0);
  loading  = signal(false);
  page     = signal(1);
  pageSize = 20;

  panelVisible = signal(false);
  editTarget   = signal<Surgery | null>(null);
  deleteTarget = signal<Surgery | null>(null);
  deleting     = signal(false);

  f: {
    patient: string; specialty: string | null; type: SurgeryType | null;
    status: SurgeryStatus | null; urgency: number | null; doctor: string; room: string;
  } = { patient: '', specialty: null, type: null, status: null, urgency: null, doctor: '', room: '' };

  private filterTimer: ReturnType<typeof setTimeout> | null = null;

  specialtyOpts = SPECIALTIES.map(s => ({ label: SPECIALTY_LABELS[s], value: s }));
  typeOpts    = [{ label: 'Electiva', value: 'ELECTIVE' }, { label: 'Urgente', value: 'URGENT' }];
  statusOpts  = [
    { label: 'Pendente',  value: 'PENDING'   },
    { label: 'Agendada',  value: 'SCHEDULED' },
    { label: 'Cancelada', value: 'CANCELLED' },
  ];
  urgencyOpts = [1,2,3,4,5,6,7,8,9,10].map(n => ({ label: `≥ ${n}`, value: n }));

  constructor() { this.load(); }

  onFilterChange(): void {
    if (this.filterTimer) clearTimeout(this.filterTimer);
    this.filterTimer = setTimeout(() => { this.page.set(1); this.load(); }, 350);
  }

  clearFilters(): void {
    this.f = { patient: '', specialty: null, type: null, status: null, urgency: null, doctor: '', room: '' };
    this.page.set(1);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.svc.getAll({ page: this.page(), pageSize: this.pageSize }).subscribe({
      next: r => {
        let data = r.data ?? [];
        if (this.f.patient)   data = data.filter(s => s.patient?.name?.toLowerCase().includes(this.f.patient.toLowerCase()));
        if (this.f.specialty) data = data.filter(s => s.specialty === this.f.specialty);
        if (this.f.type)      data = data.filter(s => s.type === this.f.type);
        if (this.f.status)    data = data.filter(s => s.status === this.f.status);
        if (this.f.urgency)   data = data.filter(s => s.urgencyLevel >= this.f.urgency!);
        if (this.f.doctor)    data = data.filter(s => s.doctor?.name?.toLowerCase().includes(this.f.doctor.toLowerCase()));
        if (this.f.room)      data = data.filter(s => s.room?.name?.toLowerCase().includes(this.f.room.toLowerCase()));
        this.rows.set(data);
        this.total.set(r.meta?.total ?? data.length);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onLazyLoad(e: { first?: number | null; rows?: number | null }): void {
    const first = e.first ?? 0;
    const rows  = e.rows  ?? this.pageSize;
    this.page.set(Math.floor(first / rows) + 1);
    this.load();
  }

  openCreate(): void { this.editTarget.set(null); this.panelVisible.set(true); }
  openEdit(s: Surgery): void { this.editTarget.set(s); this.panelVisible.set(true); }
  confirmDelete(s: Surgery): void { this.deleteTarget.set(s); }

  doDelete(): void {
    const t = this.deleteTarget();
    if (!t) return;
    this.deleting.set(true);
    this.svc.remove(t.id).subscribe({
      next: () => {
        this.deleting.set(false); this.deleteTarget.set(null);
        this.ms.add({ severity: 'success', summary: 'Sucesso', detail: 'Cirurgia eliminada' });
        this.load();
      },
      error: () => this.deleting.set(false),
    });
  }

  specialtyLabel(s: string): string {
    return SPECIALTY_LABELS[s as Specialty] ?? s;
  }

  formatDate(iso: string): string {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  formatTime(iso: string): string {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
  }
}
