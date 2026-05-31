import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { DoctorSidePanelComponent } from '../doctor-side-panel/doctor-side-panel.component';
import { DoctorService } from '../../../core/services/doctor.service';
import { Doctor, ExperienceLevel } from '../../../core/models/doctor.model';
import { SPECIALTY_LABELS, SPECIALTIES, Specialty } from '../../../core/models/room.model';

const EXP_LABEL: Record<ExperienceLevel, string> = { HIGH: 'Alto', MEDIUM: 'Médio', LOW: 'Baixo' };
const EXP_CLASS: Record<ExperienceLevel, string> = {
  HIGH:   'bg-green-50 text-success border border-green-200',
  MEDIUM: 'bg-yellow-50 text-warning border border-yellow-200',
  LOW:    'bg-red-50 text-danger border border-red-200',
};

@Component({
  selector: 'app-doctor-list-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, TableModule, SelectModule, InputTextModule, TooltipModule,
    PageHeaderComponent, DoctorSidePanelComponent,
  ],
  styles: [`
    .filter-row th { padding: 4px 8px; background: #f8fafc; border-top: 1px solid #D0DFF0; }
    :host ::ng-deep .p-select { width: 100%; }
    :host ::ng-deep .p-select .p-select-label { font-size: 12px; padding: 4px 6px; }
  `],
  template: `
    <div class="p-6">
      <app-page-header title="Médicos" subtitle="Gestão do corpo médico">
        <div actions class="flex gap-2">
          <p-button label="Limpar filtros" severity="secondary" [outlined]="true"
            icon="pi pi-times" size="small" (onClick)="clearFilters()" />
          <p-button label="Novo Médico" icon="pi pi-plus" (onClick)="openCreate()" />
        </div>
      </app-page-header>

      <div class="bg-surface rounded-md border border-border overflow-hidden">
        <p-table [value]="rows()" [lazy]="true" [loading]="loading()" [totalRecords]="total()"
          [rows]="pageSize" [first]="(page()-1)*pageSize" [paginator]="true"
          [rowsPerPageOptions]="[10,20,50]"
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
          currentPageReportTemplate="{first}–{last} de {totalRecords}" [showCurrentPageReport]="true"
          (onLazyLoad)="onLazyLoad($event)" styleClass="p-datatable-sm">

          <ng-template pTemplate="header">
            <tr>
              <th>Nome</th>
              <th>Especialidade</th>
              <th>Experiência</th>
              <th style="width:90px">Acções</th>
            </tr>
            <tr class="filter-row">
              <th>
                <input pInputText [(ngModel)]="f.name" (ngModelChange)="onFilterChange()"
                  placeholder="Nome…" class="w-full text-xs p-1" />
              </th>
              <th>
                <p-select [(ngModel)]="f.specialty" [options]="specialtyOpts"
                  optionLabel="label" optionValue="value"
                  placeholder="Todas" [showClear]="true" (ngModelChange)="onFilterChange()" />
              </th>
              <th>
                <p-select [(ngModel)]="f.experienceLevel" [options]="expOpts"
                  optionLabel="label" optionValue="value"
                  placeholder="Todos" [showClear]="true" (ngModelChange)="onFilterChange()" />
              </th>
              <th></th>
            </tr>
          </ng-template>

          <ng-template pTemplate="body" let-d>
            <tr>
              <td class="font-medium">{{ d.name }}</td>
              <td>{{ specialtyLabel(d.specialty) }}</td>
              <td>
                <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium"
                      [ngClass]="expClass(d.experienceLevel)">
                  {{ expLabel(d.experienceLevel) }}
                </span>
              </td>
              <td>
                <div class="flex gap-1">
                  <p-button icon="pi pi-pencil" [rounded]="true" severity="secondary" size="small"
                    [text]="true" (onClick)="openEdit(d)" pTooltip="Editar" />
                  <p-button icon="pi pi-trash" [rounded]="true" severity="danger" size="small"
                    [text]="true" (onClick)="confirmDelete(d)" pTooltip="Eliminar" />
                </div>
              </td>
            </tr>
          </ng-template>

          <ng-template pTemplate="emptymessage">
            <tr><td colspan="4" class="text-center py-12 text-text-muted">
              <i class="pi pi-id-card text-3xl block mb-2"></i>Sem médicos
            </td></tr>
          </ng-template>
        </p-table>
      </div>
    </div>

    @if (deleteTarget()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
        <div class="bg-surface rounded-lg shadow-xl p-6 max-w-sm w-full mx-4">
          <div class="flex items-start gap-3 mb-5">
            <i class="pi pi-exclamation-triangle text-warning text-xl mt-0.5"></i>
            <div>
              <p class="font-semibold text-text-main mb-1">Eliminar médico</p>
              <p class="text-sm text-text-muted">Tem a certeza? Esta acção não pode ser revertida.</p>
            </div>
          </div>
          <div class="flex justify-end gap-3">
            <p-button label="Cancelar" severity="secondary" [outlined]="true" (onClick)="deleteTarget.set(null)" />
            <p-button label="Eliminar" severity="danger" [loading]="deleting()" (onClick)="doDelete()" />
          </div>
        </div>
      </div>
    }

    <app-doctor-side-panel
      [visible]="panelVisible()" [doctor]="editTarget()"
      (visibleChange)="panelVisible.set($event)"
      (saved)="load()" (closed)="editTarget.set(null)"
    />
  `,
})
export class DoctorListPageComponent {
  private readonly svc = inject(DoctorService);
  private readonly ms  = inject(MessageService);

  rows = signal<Doctor[]>([]); total = signal(0);
  loading = signal(false); page = signal(1); pageSize = 20;
  panelVisible = signal(false); editTarget = signal<Doctor | null>(null);
  deleteTarget = signal<Doctor | null>(null); deleting = signal(false);

  f: { name: string; specialty: string | null; experienceLevel: ExperienceLevel | null } =
    { name: '', specialty: null, experienceLevel: null };

  private filterTimer: ReturnType<typeof setTimeout> | null = null;

  specialtyOpts = SPECIALTIES.map(s => ({ label: SPECIALTY_LABELS[s], value: s }));
  expOpts = [
    { label: 'Alto',  value: 'HIGH'   as ExperienceLevel },
    { label: 'Médio', value: 'MEDIUM' as ExperienceLevel },
    { label: 'Baixo', value: 'LOW'    as ExperienceLevel },
  ];

  constructor() { this.load(); }

  onFilterChange(): void {
    if (this.filterTimer) clearTimeout(this.filterTimer);
    this.filterTimer = setTimeout(() => { this.page.set(1); this.load(); }, 350);
  }

  clearFilters(): void {
    this.f = { name: '', specialty: null, experienceLevel: null };
    this.page.set(1); this.load();
  }

  load(): void {
    this.loading.set(true);
    this.svc.getAll({ page: this.page(), pageSize: this.pageSize }).subscribe({
      next: r => {
        let data = r.data ?? [];
        if (this.f.name)            data = data.filter(d => d.name.toLowerCase().includes(this.f.name.toLowerCase()));
        if (this.f.specialty)       data = data.filter(d => d.specialty === this.f.specialty);
        if (this.f.experienceLevel) data = data.filter(d => d.experienceLevel === this.f.experienceLevel);
        this.rows.set(data); this.total.set(r.meta?.total ?? data.length); this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onLazyLoad(e: { first?: number | null; rows?: number | null }): void {
    const first = e.first ?? 0; const rows = e.rows ?? this.pageSize;
    this.page.set(Math.floor(first / rows) + 1); this.load();
  }

  openCreate(): void { this.editTarget.set(null); this.panelVisible.set(true); }
  openEdit(d: Doctor): void { this.editTarget.set(d); this.panelVisible.set(true); }
  confirmDelete(d: Doctor): void { this.deleteTarget.set(d); }

  doDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.deleting.set(true);
    this.svc.remove(t.id).subscribe({
      next: () => {
        this.deleting.set(false); this.deleteTarget.set(null);
        this.ms.add({ severity: 'success', summary: 'Sucesso', detail: 'Médico eliminado' });
        this.load();
      },
      error: () => this.deleting.set(false),
    });
  }

  specialtyLabel(s: string): string { return SPECIALTY_LABELS[s as Specialty] ?? s; }
  expLabel(e: ExperienceLevel): string { return EXP_LABEL[e] ?? e; }
  expClass(e: ExperienceLevel): string { return EXP_CLASS[e] ?? ''; }
}
