import {
  Component, Input, Output, EventEmitter, ContentChildren,
  QueryList, TemplateRef, AfterContentInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableModule, TableLazyLoadEvent } from 'primeng/table';
import { SkeletonModule } from 'primeng/skeleton';

export interface TableColumn {
  field: string;
  header: string;
  width?: string;
  sortable?: boolean;
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule, TableModule, SkeletonModule],
  template: `
    <div class="relative bg-surface rounded-md border border-border overflow-hidden">
      <p-table
        [value]="data"
        [columns]="columns"
        [lazy]="true"
        [loading]="loading"
        [totalRecords]="totalRecords"
        [rows]="rows"
        [first]="(page - 1) * rows"
        [paginator]="true"
        [rowsPerPageOptions]="[10, 20, 50]"
        paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
        [showCurrentPageReport]="true"
        currentPageReportTemplate="{first}–{last} de {totalRecords}"
        (onLazyLoad)="onLazyLoad($event)"
        styleClass="p-datatable-sm"
        [tableStyle]="{ 'min-width': '100%' }"
      >
        <ng-template pTemplate="header" let-columns>
          <tr>
            @for (col of columns; track col.field) {
              <th [style.width]="col.width ?? 'auto'" [pSortableColumn]="col.sortable ? col.field : undefined">
                {{ col.header }}
                @if (col.sortable) { <p-sorticon [field]="col.field" /> }
              </th>
            }
          </tr>
        </ng-template>

        <ng-template pTemplate="body" let-row let-columns="columns">
          <ng-container *ngTemplateOutlet="rowTemplate; context: { $implicit: row, columns: columns }"></ng-container>
        </ng-template>

        <ng-template pTemplate="emptymessage">
          <tr>
            <td [attr.colspan]="columns.length" class="text-center py-12 text-text-muted">
              <i class="pi pi-inbox text-3xl block mb-2"></i>
              Sem registos
            </td>
          </tr>
        </ng-template>

        <ng-template pTemplate="loadingbody">
          @for (r of skeletonRows; track r) {
            <tr>
              @for (col of columns; track col.field) {
                <td><p-skeleton height="1.25rem" /></td>
              }
            </tr>
          }
        </ng-template>
      </p-table>
    </div>
  `,
})
export class DataTableComponent {
  @Input({ required: true }) columns: TableColumn[] = [];
  @Input({ required: true }) data: unknown[] = [];
  @Input() totalRecords = 0;
  @Input() loading = false;
  @Input() rows = 20;
  @Input() page = 1;
  @Input({ required: true }) rowTemplate!: TemplateRef<unknown>;

  @Output() pageChange = new EventEmitter<{ page: number; rows: number }>();

  skeletonRows = Array(5).fill(0);

  onLazyLoad(event: TableLazyLoadEvent): void {
    const first = event.first ?? 0;
    const rows  = event.rows  ?? this.rows;
    this.pageChange.emit({ page: Math.floor(first / rows) + 1, rows });
  }
}
