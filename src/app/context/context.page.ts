import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonHeader, IonToolbar, IonTitle, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cloudOutline, locationOutline, phonePortraitOutline, shieldCheckmarkOutline } from 'ionicons/icons';
import { NetworkService } from '../services/network.service';
import { OfflineSyncService } from '../services/offline-sync.service';
import { LocationContextService } from '../services/location-context.service';
import { MotionSensorService } from '../services/motion-sensor.service';

@Component({
  selector: 'app-context',
  standalone: true,
  imports: [CommonModule, IonContent, IonHeader, IonToolbar, IonTitle, IonIcon],
  templateUrl: './context.page.html',
  styleUrls: ['./context.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class ContextPage {
  readonly network = inject(NetworkService);
  readonly sync = inject(OfflineSyncService);
  readonly location = inject(LocationContextService);
  readonly motion = inject(MotionSensorService);

  constructor() {
    addIcons({ cloudOutline, locationOutline, phonePortraitOutline, shieldCheckmarkOutline });
  }

  async saveGym() { await this.location.saveGymLocation(); }
  async refresh() { await this.location.refreshContext(); }
  async clearGym() { await this.location.clearGymLocation(); }
  async syncNow() { await this.sync.flush(); }
  async requestMotion() { await this.motion.requestPermission(); }
}
