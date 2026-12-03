import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { ConnectionStatus, Network } from '@capacitor/network';
import { INetworkService, PingResponse } from '@trailence/services/network/network.interface';
import { getLogger } from '@trailence/utils/console';

const logger = getLogger('rastrox-capacitor-network.service');

/**
 * Android connectivity is supplied by Capacitor's device network plugin.
 * This class deliberately does not ping Trailence or any other remote host.
 * A connected Wi-Fi/cellular link does not guarantee working Internet access.
 */
@Injectable({
  providedIn: 'root'
})
export class NetworkService implements INetworkService, OnDestroy {

  private readonly _server$ = new BehaviorSubject<PingResponse | null>(null);
  private readonly _internet$: BehaviorSubject<boolean>;
  private networkListener?: {remove: () => Promise<void>};
  private destroyed = false;

  private readonly updateBrowserStatus = () => {
    this.setInternet(globalThis.navigator.onLine);
  };

  constructor() {
    this._internet$ = new BehaviorSubject<boolean>(globalThis.navigator.onLine);
    globalThis.addEventListener('online', this.updateBrowserStatus);
    globalThis.addEventListener('offline', this.updateBrowserStatus);

    void Network.getStatus()
      .then(status => this.updateStatus(status))
      .catch(error => logger.warn('Could not read Android connectivity status; using WebView status.', error));

    void Network.addListener('networkStatusChange', status => this.updateStatus(status))
      .then(listener => {
        if (this.destroyed) {
          void listener.remove();
        } else {
          this.networkListener = listener;
        }
      })
      .catch(error => logger.warn('Could not subscribe to Android connectivity changes; using WebView events.', error));
  }

  get server(): PingResponse | null { return this._server$.value; }
  get server$(): Observable<PingResponse | null> { return this._server$; }

  get internet(): boolean { return this._internet$.value; }
  get internet$(): Observable<boolean> { return this._internet$; }

  ngOnDestroy(): void {
    this.destroyed = true;
    globalThis.removeEventListener('online', this.updateBrowserStatus);
    globalThis.removeEventListener('offline', this.updateBrowserStatus);
    const listener = this.networkListener;
    this.networkListener = undefined;
    if (listener) {
      void listener.remove().catch(error => logger.warn('Could not remove Android connectivity listener.', error));
    }
  }

  private updateStatus(status: ConnectionStatus): void {
    this.setInternet(status.connected);
  }

  private setInternet(connected: boolean): void {
    if (!this.destroyed && this._internet$.value !== connected) {
      logger.info('Android device connectivity changed', connected);
      this._internet$.next(connected);
    }
  }

}
