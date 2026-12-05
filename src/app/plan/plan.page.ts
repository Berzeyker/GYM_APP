import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonIcon, IonSpinner } from '@ionic/angular';
import { Router } from '@angular/router';
import { addIcons } from 'ionicons';
import {
  calendarOutline, addOutline, trashOutline, copyOutline, sparklesOutline, closeOutline,
  checkmarkOutline, barbellOutline, chevronForwardOutline, swapVerticalOutline,
} from 'ionicons/icons';
import { GymApiService } from '../services/gym-api.service';
import { ApiCacheService } from '../services/api-cache.service';
import { NetworkService } from '../services/network.service';
import { Routine } from '../services/gym.models';

interface StarterOption { id: string; label: string; description: string; days: number; }
const DAY_KEYS = [1, 2, 3, 4, 5, 6, 7];

@Component({
  selector: 'app-plan',
  templateUrl: './plan.page.html',
  styleUrls: ['./plan.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonIcon, IonSpinner],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class PlanPage implements OnInit {
  routines: Routine[] = [];
  week: Record<string, string[]> = {};
  dayNames: Record<string, string> = { 1: 'Monday', 2: 'Tuesday', 3: 'Wednesday', 4: 'Thursday', 5: 'Friday', 6: 'Saturday', 7: 'Sunday' };
  dayShort: Record<number, string> = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat', 7: 'Sun' };
  dayKeys = DAY_KEYS;
  todayDay = 1;
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  offlineNotice = '';
  sheetOpen = false;
  starterOpen = false;
  selectedDay: number | null = null;
  starterPlans: StarterOption[] = [
    { id: 'ppl', label: 'Push / Pull / Legs', description: '3 days · push, pull and legs', days: 3 },
    { id: 'upper-lower', label: 'Upper / Lower', description: '4 days · alternating upper body and legs', days: 4 },
    { id: 'full-body', label: 'Full Body', description: '3 days · full body', days: 3 },
    { id: '5x5', label: '5x5 Strength', description: '3 days · barbell basics', days: 3 },
  ];

  readonly network = inject(NetworkService);
  private readonly cache = inject(ApiCacheService);

  constructor(private readonly gymApi: GymApiService, private readonly router: Router) {
    addIcons({ calendarOutline, addOutline, trashOutline, copyOutline, sparklesOutline, closeOutline, checkmarkOutline, barbellOutline, chevronForwardOutline, swapVerticalOutline });
  }

  ngOnInit() { const js = new Date().getDay(); this.todayDay = js === 0 ? 7 : js; void this.load(); }
  ionViewWillEnter() { void this.load(); }

  async load() {
    this.isLoading = !this.routines.length;
    this.errorMessage = ''; this.offlineNotice = '';
    try {
      const res = await this.cache.getRoutines();
      this.routines = res.data.routines;
      this.week = res.data.week || {};
      if (res.fromCache) this.offlineNotice = 'Showing cached plan. Changes that modify routines require connection in this version.';
    } catch (error: any) {
      this.errorMessage = error?.error?.message || error?.message || 'Could not load the plan.';
    } finally { this.isLoading = false; }
  }

  routinesForDay(day: number): Routine[] { const ids = this.week[String(day)] || []; return ids.map((id) => this.routines.find((r) => r.id === id)).filter((r): r is Routine => !!r); }
  isAssigned(day: number, routineId: string): boolean { return (this.week[String(day)] || []).includes(routineId); }

  openDaySheet(day: number) { this.selectedDay = day; this.sheetOpen = true; }
  closeSheet() { this.sheetOpen = false; this.selectedDay = null; }

  async toggleAssignment(day: number, routineId: string) {
    if (!this.network.online()) { this.errorMessage = 'Editing week plan requires internet connection.'; return; }
    const key = String(day);
    const ids = [...(this.week[key] || [])];
    const idx = ids.indexOf(routineId);
    if (idx >= 0) ids.splice(idx, 1); else ids.push(routineId);
    this.week = { ...this.week, [key]: ids };
    try { await this.gymApi.saveWeek(this.week); await this.cache.getWeek(); } catch (error: any) { this.errorMessage = error?.error?.message || 'Could not save the change.'; await this.load(); }
  }

  newRoutine() { if (!this.network.online()) { this.errorMessage = 'Creating routines requires internet connection.'; return; } this.router.navigateByUrl('/routine-edit/new'); }
  editRoutine(id: string) { this.router.navigateByUrl(`/routine-edit/${id}`); }

  async duplicateRoutine(routine: Routine, event: Event) {
    event.stopPropagation();
    if (!this.network.online()) { this.errorMessage = 'Duplicating routines requires internet connection.'; return; }
    try {
      await this.gymApi.createRoutine(`${routine.name} (copy)`, routine.emoji, routine.exercises.map((e) => ({ ...e })));
      this.flash('Routine duplicated.');
      await this.load();
    } catch (error: any) { this.errorMessage = error?.error?.message || 'Could not duplicate the routine.'; }
  }

  async deleteRoutine(routine: Routine, event: Event) {
    event.stopPropagation();
    if (!this.network.online()) { this.errorMessage = 'Deleting routines requires internet connection.'; return; }
    if (!window.confirm(`Delete "${routine.name}"? This will also remove it from the week.`)) return;
    try { await this.gymApi.deleteRoutine(routine.id); this.flash('Routine deleted.'); await this.load(); }
    catch (error: any) { this.errorMessage = error?.error?.message || 'Could not delete the routine.'; }
  }

  openStarterSheet() { this.starterOpen = true; }
  closeStarterSheet() { this.starterOpen = false; }

  async cargarStarter(planId: string) {
    if (!this.network.online()) { this.errorMessage = 'Loading starter plans requires internet connection.'; return; }
    try {
      await this.gymApi.loadStarterPlan(planId as any);
      this.starterOpen = false;
      this.flash('Starter plan loaded. You can edit it to your liking.');
      await this.load();
    } catch (error: any) { this.errorMessage = error?.error?.message || 'Could not load the starter plan.'; }
  }

  routineSummary(routine: Routine): string { const sets = routine.exercises.reduce((s, e) => s + (e.sets || 0), 0); return `${routine.exercises.length} exercises · ${sets} sets`; }
  private flash(msg: string) { this.successMessage = msg; setTimeout(() => (this.successMessage = ''), 2500); }
}
