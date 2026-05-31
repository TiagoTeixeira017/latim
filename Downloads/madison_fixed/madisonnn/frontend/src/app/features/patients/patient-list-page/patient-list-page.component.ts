import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { TooltipModule } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { PatientSidePanelComponent } from '../patient-side-panel/patient-side-panel.component';
import { PatientService } from '../../../core/services/patient.service';
import { Patient, Sex } from '../../../core/models/patient.model';

const SEX_LABEL: Record<string, string> = { MALE: 'Masculino', FEMALE: 'Feminino', OTHER: 'Outro' };

@Component({
  selector: 'app-patient-list-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, TableModule, SelectModule, InputTextModule, InputNumberModule, TooltipModule,
    PageHeaderComponent, PatientSidePanelComponent,
  ],
  styles: [`
    .filter-row th { padding: 4px 8px; background: #f8fafc; border-top: 1px solid #D0DFF0; }
    :host ::ng-deep .p-select { width: 100%; }
    :host ::ng-deep .p-select .p-select-label { font-size: 12px; padding: 4px 6px; }
  `],
  template: `
    <div class="p-6">
      <app-page-header title="Pacientes" subtitle="Registo e gestão de pacientes">
        <div actions class="flex gap-2">
          <p-button label="Limpar filtros" severity="secondary" [outlined]="true"
            icon="pi pi-times" size="small" (onClick)="clearFilters()" />
          <p-button label="Novo Paciente" icon="pi pi-plus" (onClick)="openCreate()" />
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
              <th>Idade</th>
              <th>Sexo</th>
              <th style="width:90px">Acções</th>
            </tr>
            <tr class="filter-row">
              <th>
                <input pInputText [(ngModel)]="f.name" (ngModelChange)="onFilterChange()"
                  placeholder="Nome…" class="w-full text-xs p-1" />
              </th>
              <th>
                <div class="flex items-center gap-1">
                  <p-inputnumber [(ngModel)]="f.ageMin" (ngModelChange)="onFilterChange()"
                    [min]="0" [max]="130" placeholder="Min" styleClass="w-16 text-xs" inputStyleClass="p-1 text-xs" />
                  <span class="text-text-muted text-xs">–</span>
                  <p-inputnumber [(ngModel)]="f.ageMax" (ngModelChange)="onFilterChange()"
                    [min]="0" [max]="130" placeholder="Máx" styleClass="w-16 text-xs" inputStyleClass="p-1 text-xs" />
                </div>
              </th>
              <th>
                <p-select [(ngModel)]="f.sex" [options]="sexOpts"
                  optionLabel="label" optionValue="value"
                  placeholder="Todos" [showClear]="true" (ngModelChange)="onFilterChange()" />
              </th>
              <th></th>
            </tr>
          </ng-template>

          <ng-template pTemplate="body" let-p>
            <tr>
              <td class="font-medium">{{ p.name }}</td>
              <td>{{ p.age }} anos</td>
              <td>{{ sexLabel(p.sex) }}</td>
              <td>
                <div class="flex gap-1">
                  <p-button icon="pi pi-pencil" [rounded]="true" severity="secondary" size="small"
                    [text]="true" (onClick)="openEdit(p)" pTooltip="Editar" />
                  <p-button icon="pi pi-trash" [rounded]="true" severity="danger" size="small"
                    [text]="true" (onClick)="confirmDelete(p)" pTooltip="Eliminar" />
                </div>
              </td>
            </tr>
          </ng-template>

          <ng-template pTemplate="emptymessage">
            <tr><td colspan="4" class="text-center py-12 text-text-muted">
              <i class="pi pi-users text-3xl block mb-2"></i>Sem pacientes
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
              <p class="font-semibold text-text-main mb-1">Eliminar paciente</p>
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

    <app-patient-side-panel
      [visible]="panelVisible()" [patient]="editTarget()"
      (visibleChange)="panelVisible.set($event)"
      (saved)="load()" (closed)="editTarget.set(null)"
    />
  `,
})
export class PatientListPageComponent {
  private readonly svc = inject(PatientService);
  private readonly ms  = inject(MessageService);

  rows = signal<Patient[]>([]); total = signal(0);
  loading = signal(false); page = signal(1); pageSize = 20;
  panelVisible = signal(false); editTarget = signal<Patient | null>(null);
  deleteTarget = signal<Patient | null>(null); deleting = signal(false);

  f: { name: string; sex: Sex | null; ageMin: number | null; ageMax: number | null } =
    { name: '', sex: null, ageMin: null, ageMax: null };

  private filterTimer: ReturnType<typeof setTimeout> | null = null;

  sexOpts = [
    { label: 'Masculino', value: 'MALE'   as Sex },
    { label: 'Feminino',  value: 'FEMALE' as Sex },
    { label: 'Outro',     value: 'OTHER'  as Sex },
  ];

  constructor() { this.load(); }

  onFilterChange(): void {
    if (this.filterTimer) clearTimeout(this.filterTimer);
    this.filterTimer = setTimeout(() => { this.page.set(1); this.load(); }, 350);
  }

  clearFilters(): void {
    this.f = { name: '', sex: null, ageMin: null, ageMax: null };
    this.page.set(1); this.load();
  }

  load(): void {
    this.loading.set(true);
    this.svc.getAll({ page: this.page(), pageSize: this.pageSize }).subscribe({
      next: r => {
        let data = r.data ?? [];
        if (this.f.name)                  data = data.filter(p => p.name.toLowerCase().includes(this.f.name.toLowerCase()));
        if (this.f.sex)                   data = data.filter(p => p.sex === this.f.sex);
        if (this.f.ageMin !== null)        data = data.filter(p => p.age >= this.f.ageMin!);
        if (this.f.ageMax !== null)        data = data.filter(p => p.age <= this.f.ageMax!);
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
  openEdit(p: Patient): void { this.editTarget.set(p); this.panelVisible.set(true); }
  confirmDelete(p: Patient): void { this.deleteTarget.set(p); }

  doDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.deleting.set(true);
    this.svc.remove(t.id).subscribe({
      next: () => {
        this.deleting.set(false); this.deleteTarget.set(null);
        this.ms.add({ severity: 'success', summary: 'Sucesso', detail: 'Paciente eliminado' });
        this.load();
      },
      error: () => this.deleting.set(false),
    });
  }

  sexLabel(s: string): string { return SEX_LABEL[s] ?? s; }
}
