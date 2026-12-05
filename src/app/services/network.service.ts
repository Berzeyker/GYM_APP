import { Injectable, NgZone, signal } from '@angular/core';
import { Network, ConnectionStatus } from '@capacitor/network';
import { PluginListenerHandle } from '@capacitor/core';

@Injectable({ providedIn: 'root' })
export class NetworkService {
  readonly online = signal<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  readonly connectionType = signal<string>('unknown');
  private handle?: PluginListenerHandle;
  private initialized = false;

  constructor(private readonly zone: NgZone) {}

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    try {
      const status = await Network.getStatus();
      this.apply(status);
      this.handle = await Network.addListener('networkStatusChange', (status) => {
        this.zone.run(() => this.apply(status));
      });
    } catch {
      window.addEventListener('online', () => this.zone.run(() => this.online.set(true)));
      window.addEventListener('offline', () => this.zone.run(() => this.online.set(false)));
      this.online.set(typeof navigator !== 'undefined' ? navigator.onLine : true);
    }
  }

  private apply(status: ConnectionStatus): void {
    this.online.set(status.connected);
    this.connectionType.set(status.connectionType);
  }

  async isOnline(): Promise<boolean> {
    try {
      const status = await Network.getStatus();
      this.apply(status);
      return status.connected;
    } catch {
      return typeof navigator !== 'undefined' ? navigator.onLine : true;
    }
  }

  async destroy(): Promise<void> {
    await this.handle?.remove();
    this.handle = undefined;
    this.initialized = false;
  }
}
