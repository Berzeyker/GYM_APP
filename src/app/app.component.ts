import { ChangeDetectionStrategy, Component, OnInit, effect, inject } from '@angular/core';
import { IonApp, IonRouterOutlet, IonIcon } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { SileoToaster } from 'sileo-angular';
import { addIcons } from 'ionicons';
import { cloudOfflineOutline, cloudDoneOutline, syncOutline, locationOutline } from 'ionicons/icons';
import { NetworkService } from './services/network.service';
import { OfflineSyncService } from './services/offline-sync.service';
import { ApiCacheService } from './services/api-cache.service';
import { LocationContextService } from './services/location-context.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [IonApp, IonRouterOutlet, IonIcon, SileoToaster, CommonModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <ion-app>
      <div class="app-status-bar" *ngIf="!network.online() || sync.pendingCount() > 0 || sync.syncing()">
        <div class="status-pill" [class.offline]="!network.online()" [class.syncing]="sync.syncing()">
          <ion-icon [name]="!network.online() ? 'cloud-offline-outline' : sync.syncing() ? 'sync-outline' : 'cloud-done-outline'"></ion-icon>
          <span *ngIf="!network.online()">Offline mode - changes will sync when connection returns</span>
          <span *ngIf="network.online() && sync.syncing()">Syncing pending changes...</span>
          <span *ngIf="network.online() && !sync.syncing() && sync.pendingCount() > 0">{{ sync.pendingCount() }} change(s) pending sync</span>
        </div>
      </div>
      <sileo-toaster position="top-center" theme="dark" />
      <ion-router-outlet></ion-router-outlet>
    </ion-app>
  `,
  styles: [`
    .app-status-bar { position: fixed; top: env(safe-area-inset-top, 0); left: 0; right: 0; z-index: 9999; display:flex; justify-content:center; padding: 8px 12px; pointer-events:none; }
    .status-pill { pointer-events:auto; display:flex; align-items:center; gap:8px; padding:8px 14px; border-radius: 999px; font-size:12px; font-weight:600; backdrop-filter: blur(14px); background: rgba(20,30,50,0.78); color:#e2e8f0; border:1px solid rgba(255,255,255,0.12); box-shadow:0 8px 24px rgba(0,0,0,0.25); }
    .status-pill.offline { background: rgba(120,53,15,0.82); color:#fff7ed; border-color: rgba(251,191,36,0.35); }
    .status-pill.syncing ion-icon { animation: spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0)} to{transform:rotate(360deg)} }
  `]
})
export class AppComponent implements OnInit {
  readonly network = inject(NetworkService);
  readonly sync = inject(OfflineSyncService);
  private readonly cache = inject(ApiCacheService);
  private readonly location = inject(LocationContextService);
  private wasOnline = true;

  constructor() {
    addIcons({ cloudOfflineOutline, cloudDoneOutline, syncOutline, locationOutline });
    effect(() => {
      const online = this.network.online();
      if (online && !this.wasOnline) {
        void this.sync.flush();
      }
      this.wasOnline = online;
    });
  }

  async ngOnInit(): Promise<void> {
    await this.network.init();
    await this.cache.init();
    await this.location.init();
    this.wasOnline = this.network.online();
    if (this.wasOnline) void this.sync.flush();
  }
}

