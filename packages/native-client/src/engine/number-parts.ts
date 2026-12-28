/**
 * What `Intl.NumberFormat.prototype.formatToParts` does for a plain number,
 * which is all the engine needs to find out the separators of a language.
 * React Native does not have it on iOS.
 */
export function numberToParts(
  format: Intl.NumberFormat,
  value: number,
): Intl.NumberFormatPart[] {
  const text = format.format(value);
  const { minimumFractionDigits = 0, maximumFractionDigits = 0 } =
    format.resolvedOptions();
  // With a digit before and after it, whatever is between is the decimal sign
  const decimal =
    maximumFractionDigits > 0 || minimumFractionDigits > 0
      ? format.format(1.5).match(/\p{Nd}(\P{Nd}+)\p{Nd}/u)?.[1]
      : undefined;

  const parts: Intl.NumberFormatPart[] = [];
  const pieces = text.match(/\p{Nd}+|[-\u2212]|[^\p{Nd}\-\u2212]+/gu) ?? [];
  let hasDigits = false;
  let isFraction = false;
  pieces.forEach((piece, index) => {
    if (/\p{Nd}/u.test(piece)) {
      hasDigits = true;
      parts.push({ type: isFraction ? 'fraction' : 'integer', value: piece });
    } else if (/[-\u2212]/.test(piece)) {
      parts.push({ type: 'minusSign', value: piece });
    } else if (index === pieces.length - 1 || !hasDigits) {
      parts.push({ type: 'literal', value: piece });
    } else if (piece === decimal) {
      isFraction = true;
      parts.push({ type: 'decimal', value: piece });
    } else {
      parts.push({ type: 'group', value: piece });
    }
  });
  return parts;
}
