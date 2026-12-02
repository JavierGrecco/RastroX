import { NetworkService } from './network.service';

describe('NetworkService device connectivity status', () => {
  let service: NetworkService;
  let deviceOnline: boolean;

  beforeEach(() => {
    deviceOnline = true;
    spyOnProperty(globalThis.navigator, 'onLine', 'get').and.callFake(() => deviceOnline);
    spyOn(globalThis, 'fetch');
    service = new NetworkService();
  });

  afterEach(() => {
    service.ngOnDestroy();
  });

  it('uses the device connectivity state without probing a remote host', () => {
    expect(service.internet).toBeTrue();
    expect(service.server).toBeNull();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('updates connectivity when Android reports offline and online events', () => {
    deviceOnline = false;
    globalThis.dispatchEvent(new Event('offline'));
    expect(service.internet).toBeFalse();

    deviceOnline = true;
    globalThis.dispatchEvent(new Event('online'));
    expect(service.internet).toBeTrue();

    expect(service.server).toBeNull();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('starts offline when the device reports no active network', () => {
    service.ngOnDestroy();
    deviceOnline = false;
    service = new NetworkService();

    expect(service.internet).toBeFalse();
    expect(service.server).toBeNull();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});
