import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonIcon, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  flameOutline, barbellOutline, trendingUpOutline, scaleOutline, calendarOutline,
  trophyOutline, checkmarkCircleOutline, refreshOutline, trashOutline,
} from 'ionicons/icons';
import { GymApiService } from '../services/gym-api.service';
import { ApiCacheService } from '../services/api-cache.service';
import { NetworkService } from '../services/network.service';
import { OfflineSyncService } from '../services/offline-sync.service';
import { StatsSummary, Workout, SetRow } from '../services/gym.models';

@Component({
  selector: 'app-stats',
  templateUrl: './stats.page.html',
  styleUrls: ['./stats.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonIcon, IonSpinner],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class StatsPage implements OnInit {
  summary: StatsSummary | null = null;
  recentWorkouts: Workout[] = [];
  isLoading = false;
  isSavingWeight = false;
  errorMessage = '';
  successMessage = '';
  offlineNotice = '';
  newWeight = '';

  private readonly cache = inject(ApiCacheService);
  readonly network = inject(NetworkService);
  readonly sync = inject(OfflineSyncService);

  constructor(private readonly gymApi: GymApiService) {
    addIcons({ flameOutline, barbellOutline, trendingUpOutline, scaleOutline, calendarOutline, trophyOutline, checkmarkCircleOutline, refreshOutline, trashOutline });
  }

  ngOnInit() { void this.refresh(); }
  ionViewWillEnter() { void this.refresh(); }

  async refresh() {
    this.isLoading = !this.summary;
    this.errorMessage = '';
    this.offlineNotice = '';
    try {
      const res = await this.cache.getStats();
      this.summary = res.data.summary;
      this.recentWorkouts = res.data.recentWorkouts || [];
      if (res.fromCache) this.offlineNotice = 'Showing cached stats. Connect to refresh latest data.';
    } catch (error: any) {
      this.errorMessage = error?.error?.message || error?.message || 'Could not load the stats.';
    } finally {
      this.isLoading = false;
    }
  }

  private workRows(w: Workout) {
    const rows: SetRow[] = [];
    w.entries.forEach((en) => en.rows.forEach((r) => { if (r.phase !== 'warmup') rows.push(r); }));
    return rows;
  }

  workoutVolume(w: Workout): number { return this.workRows(w).reduce((v, r) => v + (Number(r.w) || 0) * (Number(r.r) || 0), 0); }
  workoutSets(w: Workout): number { return this.workRows(w).length; }
  volHeight(vol: number): number { if (!this.summary) return 0; const max = Math.max(1, ...this.summary.weeklyVolume.map((w) => w.volume)); return Math.round((vol / max) * 100); }
  shortVol(vol: number): string { if (vol >= 1000) return `${(vol / 1000).toFixed(1)}k`; return String(Math.round(vol)); }
  weekLabel(iso: string): string { const d = new Date(iso); return `${d.getDate()}/${d.getMonth() + 1}`; }

  private bwPoints(): { id?: string; weighedOn: string; weight: number }[] {
    if (!this.summary) return [];
    const pts = (this.summary.bodyweightSeries || []).map((p: any) => ({ ...p }));
    const cur = this.summary.bodyweight;
    if (cur && !pts.some((p) => p.weighedOn === cur.weighedOn)) pts.push({ id: cur.id, weighedOn: cur.weighedOn, weight: cur.weight });
    pts.sort((a, b) => a.weighedOn.localeCompare(b.weighedOn));
    return pts;
  }
  bodyweightRecent() { return [...this.bwPoints()].reverse().slice(0, 8); }
  bwHeight(weight: number): number { const pts = this.bwPoints(); if (pts.length === 0) return 0; const vals = pts.map((p) => p.weight); const min = Math.min(...vals); const max = Math.max(...vals); const span = max - min || 1; return 20 + Math.round(((weight - min) / span) * 80); }
  bwDelta(): number | null { const pts = this.bwPoints(); if (pts.length < 2) return null; return Math.round((pts[pts.length - 1].weight - pts[0].weight) * 10) / 10; }

  async saveWeight() {
    const weight = parseFloat(this.newWeight);
    if (!weight || weight <= 0 || weight > 500) { this.errorMessage = 'Enter a valid weight.'; return; }
    this.isSavingWeight = true; this.errorMessage = ''; this.successMessage = '';
    try {
      const d = new Date();
      const weighedOn = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      const res = await this.cache.saveBodyweight(weight, weighedOn);
      this.newWeight = '';
      this.successMessage = res.queued ? 'Weight saved locally and queued for sync.' : 'Weight saved.';
      await this.refresh();
      setTimeout(() => (this.successMessage = ''), 3000);
    } catch (error: any) {
      this.errorMessage = error?.error?.message || error?.message || 'Could not save the weight.';
    } finally { this.isSavingWeight = false; }
  }

  async deleteWeight(entry: any) {
    if (!entry?.id) return;
    try {
      await this.cache.deleteBodyweight(entry.id);
      this.successMessage = 'Entry removed.';
      await this.refresh();
      setTimeout(() => (this.successMessage = ''), 2000);
    } catch (error: any) {
      this.errorMessage = error?.error?.message || error?.message || 'Could not delete the entry.';
    }
  }

  fmtDate(iso: string | null): string {
    if (!iso) return '';
    const d = new Date(iso.includes('T') ? iso : iso + 'T00:00:00');
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  }
  fmtDuration(sec: number | null): string {
    if (!sec) return '-';
    const m = Math.floor(sec / 60);
    return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`;
  }
}
