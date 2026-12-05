import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { StorageService } from './storage';
import { NetworkService } from './network.service';
import { OfflineSyncService, SyncOp } from './offline-sync.service';
import { AuthApiService } from './auth-api.service';
import { HomePayload, StatsSummary, Workout, Routine, BodyweightEntry } from './gym.models';

interface CacheEnvelope<T> { data: T; cachedAt: string; }

@Injectable({ providedIn: 'root' })
export class ApiCacheService {
  private readonly api = environment.apiUrl;

  constructor(
    private readonly http: HttpClient,
    private readonly storage: StorageService,
    private readonly network: NetworkService,
    private readonly sync: OfflineSyncService,
    private readonly auth: AuthApiService,
  ) {
    this.sync.setHandler((op) => this.handleSyncOp(op));
  }

  async init(): Promise<void> {
    await this.sync.init();
    if (await this.network.isOnline()) void this.sync.flush();
  }

  private async userScope(): Promise<string> {
    const u = await this.auth.getCurrentUser();
    return u?.id || u?.username || 'anon';
  }

  private async key(name: string): Promise<string> {
    return `cache_${await this.userScope()}_${name}`;
  }

  async getCached<T>(name: string): Promise<CacheEnvelope<T> | null> {
    const k = await this.key(name);
    const v = await this.storage.get(k);
    if (v && v.data !== undefined) return v as CacheEnvelope<T>;
    return null;
  }

  async setCached<T>(name: string, data: T): Promise<void> {
    const k = await this.key(name);
    await this.storage.set(k, { data, cachedAt: new Date().toISOString() } satisfies CacheEnvelope<T>);
  }

  private async authHeaders(): Promise<Record<string, string> | undefined> {
    const u = await this.auth.getCurrentUser();
    return u?.token ? { Authorization: `Bearer ${u.token}` } : undefined;
  }

  private async getFresh<T>(path: string): Promise<T> {
    const headers = await this.authHeaders();
    return firstValueFrom(this.http.get<T>(`${this.api}${path}`, { headers })) as Promise<T>;
  }

  private async postFresh<T>(path: string, body: any): Promise<T> {
    const headers = await this.authHeaders();
    return firstValueFrom(this.http.post<T>(`${this.api}${path}`, body, { headers })) as Promise<T>;
  }
  private async putFresh<T>(path: string, body: any): Promise<T> {
    const headers = await this.authHeaders();
    return firstValueFrom(this.http.put<T>(`${this.api}${path}`, body, { headers })) as Promise<T>;
  }
  private async deleteFresh<T>(path: string): Promise<T> {
    const headers = await this.authHeaders();
    return firstValueFrom(this.http.delete<T>(`${this.api}${path}`, { headers })) as Promise<T>;
  }

  async fetchWithCache<T>(name: string, path: string, opts?: { allowStale?: boolean }): Promise<{ data: T; fromCache: boolean; cachedAt?: string }> {
    const online = await this.network.isOnline();
    if (online) {
      try {
        const data = await this.getFresh<T>(path);
        await this.setCached(name, data);
        return { data, fromCache: false };
      } catch (e) {
        const cached = await this.getCached<T>(name);
        if (cached && opts?.allowStale !== false) return { data: cached.data, fromCache: true, cachedAt: cached.cachedAt };
        throw e;
      }
    }
    const cached = await this.getCached<T>(name);
    if (cached) return { data: cached.data, fromCache: true, cachedAt: cached.cachedAt };
    throw new Error('Offline and no cached data available yet. Connect once to load this screen.');
  }

  getHome() { return this.fetchWithCache<HomePayload>('home', '/home'); }
  getRoutines() { return this.fetchWithCache<{ routines: Routine[]; week: Record<string, string[]> }>('routines', '/routines'); }
  getWeek() { return this.fetchWithCache<{ week: Record<string, string[]>; dayNames: Record<string, string> }>('week', '/week'); }
  getStats() { return this.fetchWithCache<{ summary: StatsSummary; recentWorkouts: Workout[] }>('stats', '/stats/summary'); }
  getBodyweight() { return this.fetchWithCache<{ entries: BodyweightEntry[] }>('bodyweight', '/bodyweight?limit=90'); }
  getActiveWorkout() { return this.fetchWithCache<{ workout: Workout | null }>('active_workout', '/workouts/active'); }

  async saveBodyweight(weight: number, weighedOn: string): Promise<{ queued: boolean; entry?: BodyweightEntry }> {
    if (await this.network.isOnline()) {
      try {
        const res = await this.postFresh<{ entry: BodyweightEntry }>('/bodyweight', { weight, weighedOn });
        await this.refreshBodyweightCache();
        return { queued: false, entry: res.entry };
      } catch (e) {
        if (!this.isNetworkError(e)) throw e;
      }
    }
    await this.sync.enqueue('bodyweight.save', { weight, weighedOn });
    await this.applyBodyweightLocal({ weight, weighedOn });
    return { queued: true };
  }

  async deleteBodyweight(id: string): Promise<{ queued: boolean }> {
    if (id.startsWith('local_')) {
      await this.removeBodyweightLocal(id);
      return { queued: false };
    }
    if (await this.network.isOnline()) {
      try { await this.deleteFresh(`/bodyweight/${id}`); await this.refreshBodyweightCache(); return { queued: false }; }
      catch (e) { if (!this.isNetworkError(e)) throw e; }
    }
    await this.sync.enqueue('bodyweight.delete', { id });
    await this.removeBodyweightLocal(id);
    return { queued: true };
  }

  private async refreshBodyweightCache(): Promise<void> {
    try { const data = await this.getFresh<{ entries: BodyweightEntry[] }>('/bodyweight?limit=90'); await this.setCached('bodyweight', data); } catch {}
  }

  private async applyBodyweightLocal(entry: { weight: number; weighedOn: string }): Promise<void> {
    const cached = await this.getCached<{ entries: BodyweightEntry[] }>('bodyweight');
    const entries = cached?.data.entries ? [...cached.data.entries] : [];
    const idx = entries.findIndex(e => e.weighedOn === entry.weighedOn);
    const local: BodyweightEntry = { id: idx >= 0 ? entries[idx].id : `local_${Date.now()}`, weighedOn: entry.weighedOn, weight: entry.weight };
    if (idx >= 0) entries[idx] = local; else entries.unshift(local);
    entries.sort((a,b) => b.weighedOn.localeCompare(a.weighedOn));
    await this.setCached('bodyweight', { entries });
  }

  private async removeBodyweightLocal(id: string): Promise<void> {
    const cached = await this.getCached<{ entries: BodyweightEntry[] }>('bodyweight');
    if (!cached) return;
    await this.setCached('bodyweight', { entries: cached.data.entries.filter(e => e.id !== id) });
  }

  private isNetworkError(e: any): boolean {
    const msg = String(e?.message || e?.error?.message || '').toLowerCase();
    return e?.status === 0 || msg.includes('network') || msg.includes('offline') || msg.includes('fetch');
  }

  async handleSyncOp(op: SyncOp): Promise<void> {
    switch (op.type) {
      case 'bodyweight.save':
        await this.postFresh('/bodyweight', op.payload);
        await this.refreshBodyweightCache();
        return;
      case 'bodyweight.delete':
        if (String(op.payload?.id).startsWith('local_')) return;
        await this.deleteFresh(`/bodyweight/${op.payload.id}`);
        await this.refreshBodyweightCache();
        return;
      case 'workout.save':
        await this.putFresh(`/workouts/${op.payload.id}`, op.payload.changes);
        return;
      case 'workout.finish':
        await this.postFresh(`/workouts/${op.payload.id}/finish`, { entries: op.payload.entries });
        return;
      case 'workout.delete':
        await this.deleteFresh(`/workouts/${op.payload.id}`);
        return;
      case 'routine.create':
        await this.postFresh('/routines', op.payload);
        return;
      case 'routine.update':
        await this.putFresh(`/routines/${op.payload.id}`, op.payload.changes);
        return;
      case 'routine.delete':
        await this.deleteFresh(`/routines/${op.payload.id}`);
        return;
      case 'week.save':
        await this.putFresh('/week', { week: op.payload.week });
        return;
    }
  }
}
