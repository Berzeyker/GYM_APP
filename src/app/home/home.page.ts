import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonIcon } from '@ionic/angular';
import { Router } from '@angular/router';
import { addIcons } from 'ionicons';
import {
  personCircleOutline,
  statsChartOutline,
  barbellOutline,
  scaleOutline,
  checkmarkOutline,
  logOutOutline,
  flameOutline,
  calendarOutline,
  timeOutline,
  playOutline,
  trendingUpOutline,
  locationOutline,
  cloudOfflineOutline,
} from 'ionicons/icons';
import { AuthApiService } from '../services/auth-api.service';
import { GymApiService } from '../services/gym-api.service';
import { HomePayload, StatsSummary } from '../services/gym.models';
import { NetworkService } from '../services/network.service';
import { OfflineSyncService } from '../services/offline-sync.service';
import { LocationContextService } from '../services/location-context.service';
import { ApiCacheService } from '../services/api-cache.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonIcon],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class HomePage implements OnInit {
  home: HomePayload | null = null;
  summary: StatsSummary | null = null;
  currentWeight = '';
  isLoading = false;
  isSavingWeight = false;
  successMessage = '';
  errorMessage = '';
  offlineNotice = '';
  currentUser = 'User';

  readonly network = inject(NetworkService);
  readonly sync = inject(OfflineSyncService);
  readonly location = inject(LocationContextService);
  private readonly cache = inject(ApiCacheService);

  constructor(
    private readonly authApiService: AuthApiService,
    private readonly gymApi: GymApiService,
    private readonly router: Router,
  ) {
    addIcons({
      personCircleOutline,
      statsChartOutline,
      barbellOutline,
      scaleOutline,
      checkmarkOutline,
      logOutOutline,
      flameOutline,
      calendarOutline,
      timeOutline,
      playOutline,
      trendingUpOutline,
      locationOutline,
      cloudOfflineOutline,
    });
  }

  async ngOnInit() {
    const user = await this.authApiService.getCurrentUser();
    this.currentUser = user?.username || 'User';
    await this.refresh();
  }

  ionViewWillEnter() {
    void this.refresh();
  }

  async refresh(): Promise<void> {
    this.errorMessage = '';
    this.offlineNotice = '';
    try {
      const homeRes = await this.cache.getHome();
      this.home = homeRes.data;
      this.currentWeight = this.home.bodyweight ? String(this.home.bodyweight.weight) : '';
      if (homeRes.fromCache) this.offlineNotice = `Showing cached data${homeRes.cachedAt ? ' from ' + new Date(homeRes.cachedAt).toLocaleString() : ''}.`;
    } catch (e: any) {
      this.errorMessage = e?.message || 'Could not connect to the server.';
    }
    try {
      const statsRes = await this.cache.getStats();
      this.summary = statsRes.data.summary;
    } catch { /* optional */ }
    if (this.location.gymLocation()) void this.location.refreshContext();
  }

  onWeightInput(event: any) {
    this.currentWeight = event.target.value;
  }

  async saveWeight() {
    const weight = Number(this.currentWeight);
    if (!this.currentWeight || !Number.isFinite(weight) || weight <= 0) {
      this.errorMessage = 'Enter a valid weight.';
      this.successMessage = '';
      return;
    }
    this.isSavingWeight = true;
    this.successMessage = '';
    this.errorMessage = '';
    try {
      const d = new Date();
      const weighedOn = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      const res = await this.cache.saveBodyweight(weight, weighedOn);
      this.successMessage = res.queued ? 'Weight saved locally. It will sync when you are back online.' : 'Weight saved successfully!';
      await this.refresh();
      setTimeout(() => (this.successMessage = ''), 3000);
    } catch (error: any) {
      this.errorMessage = error?.error?.message || error?.message || 'Could not save the weight.';
    } finally {
      this.isSavingWeight = false;
    }
  }

  async startRoutine(routineId?: string) {
    try {
      if (!routineId && this.home?.activeWorkout) { this.router.navigateByUrl('/tabs/start'); return; }
      if (this.home?.activeWorkout) { this.router.navigateByUrl('/tabs/start'); return; }
      if (!this.network.online()) { this.errorMessage = 'Starting a new session requires an internet connection. You can continue an active session offline.'; return; }
      await this.gymApi.startWorkout(routineId ?? null);
      this.router.navigateByUrl('/tabs/start');
    } catch (error: any) {
      if (error?.error?.workout || error?.status === 409) { this.router.navigateByUrl('/tabs/start'); return; }
      this.errorMessage = error?.error?.message || 'Could not start the session.';
    }
  }

  async saveGymLocation() {
    const ok = await this.location.saveGymLocation('My gym', 150);
    if (ok) {
      this.successMessage = 'Gym location saved. Context-aware features are now active.';
      setTimeout(() => (this.successMessage = ''), 3000);
    } else if (this.location.lastError()) {
      this.errorMessage = this.location.lastError() || 'Could not save location.';
    }
  }

  async refreshContext() {
    await this.location.refreshContext();
    if (!this.location.gymLocation()) this.errorMessage = 'Set your gym location first to enable distance context.';
  }

  contextMessage(): string {
    const online = this.network.online();
    const loc = this.location.state();
    const dist = this.location.distanceM();
    const distText = dist != null ? ` (~${Math.round(dist)}m away)` : '';
    if (loc === 'at-gym' || loc === 'near-gym') return `${online ? 'Online' : 'Offline'} and ${loc === 'at-gym' ? 'at your gym' : 'near your gym'}${distText}. Ready for a quick workout start.`;
    if (loc === 'away') return `${online ? 'Online' : 'Offline'} and away from your saved gym${distText}. You can still review your plan and log progress.`;
    if (loc === 'denied') return 'Location permission denied. App works normally; grant location to enable gym-distance context.';
    if (loc === 'unavailable') return 'Location unavailable on this device/browser. Core tracking still works.';
    return online ? 'Online. Set your gym location to enable context-aware workout suggestions.' : 'Offline. Cached data is available; changes will sync when back online.';
  }

  continueSession() { this.router.navigateByUrl('/tabs/start'); }
  goToPlan() { this.router.navigateByUrl('/tabs/plan'); }
  goToLibrary() { this.router.navigateByUrl('/tabs/exercises'); }
  openContextDetails() { this.router.navigateByUrl('/tabs/context'); }

  lastDuration(): string {
    const w = this.home?.lastWorkout;
    if (!w?.durationSec) return '';
    const min = Math.round(w.durationSec / 60);
    return min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`;
  }

  lastVolume(): number {
    const w = this.home?.lastWorkout;
    if (!w) return 0;
    return w.entries.reduce((v, en) => v + en.rows.filter((r) => r.phase !== 'warmup').reduce((s, r) => s + r.w * r.r, 0), 0);
  }

  async switchUser() {
    await this.authApiService.logout();
    this.router.navigateByUrl('/login');
  }
}

