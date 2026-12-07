// Dezelfde berekening als cv() in presentation/trajectories.py.
// mle is de TOTALE lengteverandering; averageLength en mle gebruiken dezelfde eenheid.
function cvLength(time, cf, fts, mle, averageLength) {
  if (!(cf > 0 && fts > 0 && fts < 1 && mle >= 0)) {
    throw new RangeError('Gebruik cf > 0, 0 < FTS < 1 en MLE >= 0.');
  }
  const period = 1 / cf;
  const cycleTime = ((time % period) + period) % period;
  const shorteningTime = fts / cf;
  const lengtheningTime = (1 - fts) / cf;
  if (cycleTime < shorteningTime) {
    return averageLength + mle / 2 - mle / shorteningTime * cycleTime;
  }
  return averageLength - mle / 2 + mle / lengtheningTime * (cycleTime - shorteningTime);
}
