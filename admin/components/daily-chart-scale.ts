// Picks a round, whole-number axis maximum whose half is also whole, such as 10, 20 or 50.
export function readAxisMaximum(largestValue: number) {
  if (largestValue <= 2) return 2;
  const magnitude = 10 ** Math.floor(Math.log10(largestValue));
  const step = [1, 2, 4, 6, 8, 10].find((candidate) => candidate * magnitude >= largestValue) ?? 10;
  // A single-digit "1" never reaches here, so every returned maximum is even.
  return step * magnitude;
}
