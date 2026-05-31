import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { Router, NavigationEnd, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TabsModule } from 'primeng/tabs';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

interface NavItem { label: string; icon: string; route: string; }

@Component({
  selector: 'app-tab-nav',
  standalone: true,
  imports: [CommonModule, RouterModule, TabsModule],
  template: `
    <nav class="bg-surface border-b border-border shrink-0">
      <p-tabs [value]="activeRoute" styleClass="border-none bg-transparent">
        <p-tablist>
          @for (item of items; track item.route) {
            <p-tab [value]="item.route" (click)="navigate(item.route)" styleClass="px-5 py-3.5 text-sm font-medium">
              <i [class]="item.icon + ' mr-2 text-sm'"></i>{{ item.label }}
            </p-tab>
          }
        </p-tablist>
      </p-tabs>
    </nav>
  `,
  styles: [`:host ::ng-deep .p-tabs,.p-tablist,.p-tablist-tab-list{background:transparent}
    :host ::ng-deep .p-tablist{border-bottom:none}
    :host ::ng-deep .p-tab{color:#6B7C93;border-bottom:2px solid transparent;transition:all .2s;cursor:pointer}
    :host ::ng-deep .p-tab:not(.p-disabled):hover{color:#2E6DA4;background:transparent}
    :host ::ng-deep .p-tab.p-tab-active{color:#2E6DA4 !important;font-weight:600;border-bottom-color:#2E6DA4 !important}`],
})
export class TabNavComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private sub?: Subscription;

  items: NavItem[] = [
    { label: 'Agenda',      icon: 'pi pi-calendar',     route: '/schedule'  },
    { label: 'Cirurgias',   icon: 'pi pi-heart',        route: '/surgeries' },
    { label: 'Pacientes',   icon: 'pi pi-user',         route: '/patients'  },
    { label: 'Médicos',     icon: 'pi pi-id-card',      route: '/doctors'   },
    { label: 'Salas',       icon: 'pi pi-building',     route: '/rooms'     },
    { label: 'Optimizador', icon: 'pi pi-microchip-ai', route: '/optimizer' },
  ];

  activeRoute = '/schedule';

  ngOnInit(): void {
    this.activeRoute = this.resolveActive(this.router.url);
    this.sub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(e => { this.activeRoute = this.resolveActive(e.urlAfterRedirects); });
  }
  ngOnDestroy(): void { this.sub?.unsubscribe(); }
  navigate(route: string): void { this.router.navigateByUrl(route); }
  private resolveActive(url: string): string {
    return this.items.find(i => url.startsWith(i.route))?.route ?? this.items[0].route;
  }
}
