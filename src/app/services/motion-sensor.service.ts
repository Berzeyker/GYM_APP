import { Injectable, signal } from '@angular/core';
import { Motion, AccelListenerEvent } from '@capacitor/motion';
import { PluginListenerHandle } from '@capacitor/core';

export type MotionPermissionState = 'unknown' | 'granted' | 'denied' | 'unsupported';

@Injectable({ providedIn: 'root' })
export class MotionSensorService {
  readonly supported = signal(true);
  readonly permission = signal<MotionPermissionState>('unknown');
  readonly listening = signal(false);
  readonly lastShakeAt = signal<number>(0);
  readonly lastError = signal<string | null>(null);
  private handle?: PluginListenerHandle;
  private lastMagnitude = 0;
  private lastTrigger = 0;
  private onShakeCb?: () => void;

  async requestPermission(): Promise<boolean> {
    this.lastError.set(null);
    try {
      const anyMotion = Motion as any;
      if (typeof anyMotion.requestPermissions === 'function') {
        const res = await anyMotion.requestPermissions();
        const granted = res?.accel === 'granted' || res?.motion === 'granted' || res === 'granted';
        this.permission.set(granted ? 'granted' : 'denied');
        return granted;
      }
      // Android/web usually no explicit permission needed
      this.permission.set('granted');
      return true;
    } catch (e: any) {
      this.lastError.set(e?.message || 'Motion permission failed.');
      this.permission.set('denied');
      return false;
    }
  }

  async startShakeDetection(onShake: () => void, threshold = 18): Promise<boolean> {
    if (this.listening()) return true;
    this.onShakeCb = onShake;
    this.lastError.set(null);
    const ok = await this.requestPermission();
    if (!ok) return false;
    try {
      this.handle = await Motion.addListener('accel', (event: AccelListenerEvent) => {
        const a = event.accelerationIncludingGravity || event.acceleration;
        if (!a) return;
        const x = a.x ?? 0, y = a.y ?? 0, z = a.z ?? 0;
        const mag = Math.sqrt(x * x + y * y + z * z);
        const delta = Math.abs(mag - this.lastMagnitude);
        this.lastMagnitude = mag;
        const now = Date.now();
        if (delta > threshold && now - this.lastTrigger > 1500) {
          this.lastTrigger = now;
          this.lastShakeAt.set(now);
          this.onShakeCb?.();
        }
      });
      this.listening.set(true);
      this.supported.set(true);
      return true;
    } catch (e: any) {
      this.lastError.set(e?.message || 'Accelerometer unavailable.');
      this.supported.set(false);
      this.listening.set(false);
      return false;
    }
  }

  async stop(): Promise<void> {
    try { await this.handle?.remove(); } catch {}
    this.handle = undefined;
    this.listening.set(false);
    this.onShakeCb = undefined;
  }
}
