import { isValidCoordinates, parseSharedLocation } from './saved-destinations.utils';

describe('RastroX saved destinations utilities', () => {
  it('validates geographic coordinate ranges', () => {
    expect(isValidCoordinates(-34.6037, -58.3816)).toBeTrue();
    expect(isValidCoordinates(90, 180)).toBeTrue();
    expect(isValidCoordinates(91, 0)).toBeFalse();
    expect(isValidCoordinates(0, -181)).toBeFalse();
    expect(isValidCoordinates(Number.NaN, 0)).toBeFalse();
  });

  it('reads a geo URI', () => {
    expect(parseSharedLocation('geo:-34.6037,-58.3816')).toEqual({
      latitude: -34.6037,
      longitude: -58.3816,
    });
  });

  it('reads coordinates from a Google Maps camera URL', () => {
    expect(parseSharedLocation('https://www.google.com/maps/@-34.6037,-58.3816,15z')).toEqual({
      latitude: -34.6037,
      longitude: -58.3816,
    });
  });

  it('reads coordinates embedded in a Google Maps place URL', () => {
    expect(parseSharedLocation('https://www.google.com/maps/place/place/!3d-34.6037!4d-58.3816')).toEqual({
      latitude: -34.6037,
      longitude: -58.3816,
    });
  });

  it('reads query coordinates and plain coordinate pairs', () => {
    expect(parseSharedLocation('https://maps.google.com/?q=-34.6037%2C-58.3816')).toEqual({
      latitude: -34.6037,
      longitude: -58.3816,
    });
    expect(parseSharedLocation('-34.6037, -58.3816')).toEqual({
      latitude: -34.6037,
      longitude: -58.3816,
    });
  });

  it('does not guess coordinates from short links or place names', () => {
    expect(parseSharedLocation('https://maps.app.goo.gl/example')).toBeUndefined();
    expect(parseSharedLocation('Cerro Catedral, Bariloche')).toBeUndefined();
  });
});
