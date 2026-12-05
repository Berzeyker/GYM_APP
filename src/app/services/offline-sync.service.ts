import { Injectable, signal } from '@angular/core';
import { StorageService } from './storage';
import { NetworkService } from './network.service';

export type SyncOpType =
  | 'bodyweight.save'
  | 'bodyweight.delete'
  | 'workout.save'
  | 'workout.finish'
  | 'workout.delete'
  | 'routine.create'
  | 'routine.update'
  | 'routine.delete'
  | 'week.save';

export interface SyncOp {
  id: string;
  type: SyncOpType;
  payload: any;
  createdAt: string;
  attempts: number;
  lastError?: string;
}

@Injectable({ providedIn: 'root' })
export class OfflineSyncService {
  readonly pendingCount = signal(0);
  readonly syncing = signal(false);
  readonly lastSyncAt = signal<string | null>(null);
  readonly lastError = signal<string | null>(null);
  private readonly queueKey = 'offline_sync_queue_v1';
  private flushPromise: Promise<void> | null = null;
  private handler?: (op: SyncOp) => Promise<void>;

  constructor(
    private readonly storage: StorageService,
    private readonly network: NetworkService,
  ) {}

  setHandler(handler: (op: SyncOp) => Promise<void>): void {
    this.handler = handler;
  }

  async init(): Promise<void> {
    await this.refreshCount();
  }

  async enqueue(type: SyncOpType, payload: any): Promise<SyncOp> {
    const queue = await this.getQueue();
    const op: SyncOp = {
      id: this.makeId(),
      type,
      payload,
      createdAt: new Date().toISOString(),
      attempts: 0,
    };
    queue.push(op);
    await this.saveQueue(queue);
    this.pendingCount.set(queue.length);
    return op;
  }

  async getQueue(): Promise<SyncOp[]> {
    const q = await this.storage.get(this.queueKey);
    return Array.isArray(q) ? q : [];
  }

  async clear(): Promise<void> {
    await this.storage.set(this.queueKey, []);
    this.pendingCount.set(0);
  }

  async refreshCount(): Promise<void> {
    const q = await this.getQueue();
    this.pendingCount.set(q.length);
  }

  async flush(): Promise<void> {
    if (this.flushPromise) return this.flushPromise;
    this.flushPromise = this.doFlush().finally(() => {
      this.flushPromise = null;
    });
    return this.flushPromise;
  }

  private async doFlush(): Promise<void> {
    if (!this.handler) return;
    if (!(await this.network.isOnline())) return;
    const queue = await this.getQueue();
    if (queue.length === 0) {
      this.pendingCount.set(0);
      return;
    }
    this.syncing.set(true);
    this.lastError.set(null);
    const remaining: SyncOp[] = [];
    for (let i = 0; i < queue.length; i++) {
      const op = queue[i];
      try {
        await this.handler(op);
      } catch (err: any) {
        op.attempts += 1;
        op.lastError = err?.message || 'Sync failed';
        remaining.push(op, ...queue.slice(i + 1));
        this.lastError.set(op.lastError ?? 'Sync failed');
        break;
      }
    }
    await this.saveQueue(remaining);
    this.pendingCount.set(remaining.length);
    this.syncing.set(false);
    if (remaining.length === 0) this.lastSyncAt.set(new Date().toISOString());
  }

  private async saveQueue(queue: SyncOp[]): Promise<void> {
    await this.storage.set(this.queueKey, queue);
  }

  private makeId(): string {
    return `sync_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}
