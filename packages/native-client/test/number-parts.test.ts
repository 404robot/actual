import { numberToParts } from '../src/engine/number-parts';

describe('numberToParts', () => {
  it.each(['en-US', 'de-DE', 'fr-FR', 'de-CH', 'en-IN', 'ar-EG'])(
    'finds the same parts as the built-in function in %s',
    locale => {
      const format = new Intl.NumberFormat(locale);
      for (const value of [1_000_000.23, -1234.5, 12, 0]) {
        expect(
          numberToParts(format, value).filter(({ type }) => type !== 'literal'),
        ).toEqual(
          format.formatToParts(value).filter(({ type }) => type !== 'literal'),
        );
      }
    },
  );
});
