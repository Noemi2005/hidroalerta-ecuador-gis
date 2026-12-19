import { Injectable, inject } from '@angular/core';
import { ToastController } from '@ionic/angular';

/** Toasts abajo al centro: normal (#2A1F44) y de error (#9B2226). */
@Injectable({ providedIn: 'root' })
export class AvisoService {
  private readonly toasts = inject(ToastController);

  ok(mensaje: string): void {
    void this.mostrar(mensaje, 'toast-normal');
  }

  error(mensaje: string): void {
    void this.mostrar(mensaje, 'toast-error');
  }

  private async mostrar(message: string, cssClass: string): Promise<void> {
    const toast = await this.toasts.create({
      message,
      cssClass,
      duration: 3500,
      position: 'bottom',
    });
    await toast.present();
  }
}
