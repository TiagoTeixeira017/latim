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
import { RoomSidePanelComponent } from '../room-side-panel/room-side-panel.component';
import { RoomService } from '../../../core/services/room.service';
import { Room, SPECIALTY_LABELS, SPECIALTIES, Specialty } from '../../../core/models/room.model';

@Component({
  selector: 'app-room-list-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, TableModule, SelectModule, InputTextModule, TooltipModule,
    PageHeaderComponent, RoomSidePanelComponent,
  ],
  styles: [`
    .filter-row th { padding: 4px 8px; background: #f8fafc; border-top: 1px solid #D0DFF0; }
    :host ::ng-deep .p-select { width: 100%; }
    :host ::ng-deep .p-select .p-select-label { font-size: 12px; padding: 4px 6px; }
  `],
  template: `
    <div class="p-6">
      <app-page-header title="Salas" subtitle="Gestão dos blocos operatórios">
        <div actions class="flex gap-2">
          <p-button label="Limpar filtros" severity="secondary" [outlined]="true"
            icon="pi pi-times" size="small" (onClick)="clearFilters()" />
          <p-button label="Nova Sala" icon="pi pi-plus" (onClick)="openCreate()" />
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
              <th>Especialidades</th>
              <th>Disponível</th>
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
                <p-select [(ngModel)]="f.available" [options]="availableOpts"
                  optionLabel="label" optionValue="value"
                  placeholder="Todas" [showClear]="true" (ngModelChange)="onFilterChange()" />
              </th>
              <th></th>
            </tr>
          </ng-template>

          <ng-template pTemplate="body" let-r>
            <tr>
              <td class="font-medium">{{ r.name }}</td>
              <td>
                <div class="flex flex-wrap gap-1">
                  @for (sp of r.supportedSpecialties; track sp) {
                    <span class="inline-flex items-center px-1.5 py-0.5 rounded text-xs bg-primary-light text-primary font-medium">
                      {{ specialtyLabel(sp) }}
                    </span>
                  }
                </div>
              </td>
              <td>
                @if (r.available) {
                  <span class="inline-flex items-center gap-1 text-success text-xs font-medium">
                    <i class="pi pi-check-circle"></i> Disponível
                  </span>
                } @else {
                  <span class="inline-flex items-center gap-1 text-danger text-xs font-medium">
                    <i class="pi pi-times-circle"></i> Indisponível
                  </span>
                }
              </td>
              <td>
                <div class="flex gap-1">
                  <p-button icon="pi pi-pencil" [rounded]="true" severity="secondary" size="small"
                    [text]="true" (onClick)="openEdit(r)" pTooltip="Editar" />
                  <p-button icon="pi pi-trash" [rounded]="true" severity="danger" size="small"
                    [text]="true" (onClick)="confirmDelete(r)" pTooltip="Eliminar" />
                </div>
              </td>
            </tr>
          </ng-template>

          <ng-template pTemplate="emptymessage">
            <tr><td colspan="4" class="text-center py-12 text-text-muted">
              <i class="pi pi-building text-3xl block mb-2"></i>Sem salas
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
              <p class="font-semibold text-text-main mb-1">Eliminar sala</p>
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

    <app-room-side-panel
      [visible]="panelVisible()" [room]="editTarget()"
      (visibleChange)="panelVisible.set($event)"
      (saved)="load()" (closed)="editTarget.set(null)"
    />
  `,
})
export class RoomListPageComponent {
  private readonly svc = inject(RoomService);
  private readonly ms  = inject(MessageService);

  rows = signal<Room[]>([]); total = signal(0);
  loading = signal(false); page = signal(1); pageSize = 20;
  panelVisible = signal(false); editTarget = signal<Room | null>(null);
  deleteTarget = signal<Room | null>(null); deleting = signal(false);

  f: { name: string; specialty: string | null; available: boolean | null } =
    { name: '', specialty: null, available: null };

  private filterTimer: ReturnType<typeof setTimeout> | null = null;

  specialtyOpts = SPECIALTIES.map(s => ({ label: SPECIALTY_LABELS[s], value: s }));
  availableOpts = [
    { label: 'Disponível',   value: true  },
    { label: 'Indisponível', value: false },
  ];

  constructor() { this.load(); }

  onFilterChange(): void {
    if (this.filterTimer) clearTimeout(this.filterTimer);
    this.filterTimer = setTimeout(() => { this.page.set(1); this.load(); }, 350);
  }

  clearFilters(): void {
    this.f = { name: '', specialty: null, available: null };
    this.page.set(1); this.load();
  }

  load(): void {
    this.loading.set(true);
    this.svc.getAll({ page: this.page(), pageSize: this.pageSize }).subscribe({
      next: r => {
        let data = r.data ?? [];
        if (this.f.name)            data = data.filter(r => r.name.toLowerCase().includes(this.f.name.toLowerCase()));
        if (this.f.specialty)       data = data.filter(r => r.supportedSpecialties.includes(this.f.specialty as Specialty));
        if (this.f.available !== null) data = data.filter(r => r.available === this.f.available);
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
  openEdit(r: Room): void { this.editTarget.set(r); this.panelVisible.set(true); }
  confirmDelete(r: Room): void { this.deleteTarget.set(r); }

  doDelete(): void {
    const t = this.deleteTarget(); if (!t) return;
    this.deleting.set(true);
    this.svc.remove(t.id).subscribe({
      next: () => {
        this.deleting.set(false); this.deleteTarget.set(null);
        this.ms.add({ severity: 'success', summary: 'Sucesso', detail: 'Sala eliminada' });
        this.load();
      },
      error: () => this.deleting.set(false),
    });
  }

  specialtyLabel(s: string): string { return SPECIALTY_LABELS[s as Specialty] ?? s; }
}
