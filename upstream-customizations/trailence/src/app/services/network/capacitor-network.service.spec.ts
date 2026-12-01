import { ConnectionStatus, Network } from '@capacitor/network';
import { NetworkService } from '../../../../capacitor/services/network/network.service';

describe('RastroX Android NetworkService', () => {
  let service: NetworkService;
  let statusListener: ((status: ConnectionStatus) => void) | undefined;
  let removeListener: jasmine.Spy;

  beforeEach(() => {
    statusListener = undefined;
    removeListener = jasmine.createSpy('removeListener').and.returnValue(Promise.resolve());
    spyOn(Network, 'getStatus').and.returnValue(Promise.resolve({
      connected: true,
      connectionType: 'wifi',
    }));
    spyOn(Network, 'addListener').and.callFake((_eventName, listenerFunc) => {
      statusListener = listenerFunc as (status: ConnectionStatus) => void;
      return Promise.resolve({remove: removeListener} as any);
    });
    spyOn(globalThis, 'fetch');
    service = new NetworkService();
  });

  afterEach(() => {
    service.ngOnDestroy();
  });

  it('uses Capacitor device status without calling the remote Trailence ping', async () => {
    await Promise.resolve();
    expect(service.internet).toBeTrue();
    expect(service.server).toBeNull();
    expect(Network.getStatus).toHaveBeenCalledTimes(1);
    expect(Network.addListener).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('updates connectivity from native network status changes', () => {
    expect(statusListener).toBeDefined();
    statusListener?.({connected: false, connectionType: 'none'});
    expect(service.internet).toBeFalse();

    statusListener?.({connected: true, connectionType: 'wifi'});
    expect(service.internet).toBeTrue();
    expect(service.server).toBeNull();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('also accepts WebView online/offline events and removes listeners on destroy', async () => {
    globalThis.dispatchEvent(new Event('offline'));
    expect(service.internet).toBeFalse();

    globalThis.dispatchEvent(new Event('online'));
    expect(service.internet).toBeTrue();

    await Promise.resolve();
    service.ngOnDestroy();
    expect(removeListener).toHaveBeenCalledTimes(1);
  });
});
