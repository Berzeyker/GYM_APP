import { Injectable, signal, computed } from '@angular/core';
import { Geolocation, PermissionStatus } from '@capacitor/geolocation';
import { StorageService } from './storage';

export interface GymLocation {
  lat: number;
  lng: number;
  label?: string;
  radiusM: number;
  savedAt: string;
}

export type LocationState = 'unknown' | 'at-gym' | 'near-gym' | 'away' | 'denied' | 'unavailable';

@Injectable({ providedIn: 'root' })
export class LocationContextService {
  readonly gymLocation = signal<GymLocation | null>(null);
  readonly currentLat = signal<number | null>(null);
  readonly currentLng = signal<number | null>(null);
  readonly accuracyM = signal<number | null>(null);
  readonly distanceM = signal<number | null>(null);
  readonly state = signal<LocationState>('unknown');
  readonly permission = signal<PermissionStatus['location'] | 'unknown'>('unknown');
  readonly lastError = signal<string | null>(null);
  readonly watching = signal(false);
  private watchId: string | null = null;
  private readonly key = 'gym_location_v1';

  readonly isAtGym = computed(() => this.state() === 'at-gym' || this.state() === 'near-gym');

  constructor(private readonly storage: StorageService) {}

  async init(): Promise<void> {
    const saved = await this.storage.get(this.key);
    if (saved && typeof saved.lat === 'number' && typeof saved.lng === 'number') {
      this.gymLocation.set({
        lat: saved.lat,
        lng: saved.lng,
        label: saved.label || 'My gym',
        radiusM: Number(saved.radiusM) > 0 ? Number(saved.radiusM) : 150,
        savedAt: saved.savedAt || new Date().toISOString(),
      });
    }
    await this.refreshPermission();
  }

  async refreshPermission(): Promise<void> {
    try {
      const p = await Geolocation.checkPermissions();
      this.permission.set(p.location);
    } catch {
      this.permission.set('unknown');
    }
  }

  async requestPermission(): Promise<boolean> {
    this.lastError.set(null);
    try {
      const p = await Geolocation.requestPermissions();
      this.permission.set(p.location);
      return p.location === 'granted' || p.location === 'prompt-with-rationale';
    } catch (e: any) {
      this.lastError.set(e?.message || 'Location permission failed.');
      this.state.set('unavailable');
      return false;
    }
  }

  async captureCurrentLocation(): Promise<{ lat: number; lng: number; accuracy: number } | null> {
    this.lastError.set(null);
    const ok = await this.requestPermission();
    if (!ok && this.permission() === 'denied') {
      this.state.set('denied');
      this.lastError.set('Location permission denied. Enable it in system settings.');
      return null;
    }
    try {
      const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 10000 });
      this.currentLat.set(pos.coords.latitude);
      this.currentLng.set(pos.coords.longitude);
      this.accuracyM.set(pos.coords.accuracy ?? null);
      this.updateDistance();
      return { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy ?? 0 };
    } catch (e: any) {
      this.lastError.set(e?.message || 'Could not get current location.');
      if ((e?.message || '').toLowerCase().includes('denied')) this.state.set('denied');
      else this.state.set('unavailable');
      return null;
    }
  }

  async saveGymLocation(label = 'My gym', radiusM = 150): Promise<boolean> {
    const pos = await this.captureCurrentLocation();
    if (!pos) return false;
    const loc: GymLocation = { lat: pos.lat, lng: pos.lng, label, radiusM, savedAt: new Date().toISOString() };
    this.gymLocation.set(loc);
    await this.storage.set(this.key, loc);
    this.updateDistance();
    return true;
  }

  async clearGymLocation(): Promise<void> {
    this.gymLocation.set(null);
    await this.storage.remove(this.key);
    this.distanceM.set(null);
    this.state.set('unknown');
  }

  async refreshContext(): Promise<void> {
    if (!this.gymLocation()) { this.state.set('unknown'); return; }
    await this.captureCurrentLocation();
  }

  private updateDistance(): void {
    const gym = this.gymLocation();
    const lat = this.currentLat();
    const lng = this.currentLng();
    if (!gym || lat == null || lng == null) return;
    const d = this.haversine(lat, lng, gym.lat, gym.lng);
    this.distanceM.set(d);
    if (d <= gym.radiusM) this.state.set('at-gym');
    else if (d <= gym.radiusM * 2) this.state.set('near-gym');
    else this.state.set('away');
  }

  private haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371000;
    const toRad = (v: number) => (v * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
}
