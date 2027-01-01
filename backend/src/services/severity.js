// Rule-based initial severity score (IM-02, S2-4). Points for the incident type, the number of
// people affected, reported injuries and how hard the area is to reach add up to 0-100.
const TYPE_POINTS = { earthquake: 20, flood: 15, fire: 15, displacement: 10, other: 5 };
const REMOTENESS_POINTS = { urban: 0, semi_urban: 5, rural: 10, remote: 20 };
const INJURY_POINTS = 20;
// [people at least, points]
const POPULATION_POINTS = [
  [5000, 40],
  [1000, 30],
  [500, 20],
  [100, 10],
  [0, 0],
];
// [score at least, level]
const LEVELS = [
  [80, 'critical'],
  [55, 'high'],
  [40, 'medium'],
  [0, 'low'],
];

const TYPE_LABELS = { earthquake: 'Earthquake', flood: 'Flood', fire: 'Fire', displacement: 'Displacement', other: 'Other incident' };
const REMOTENESS_LABELS = { urban: 'Urban area', semi_urban: 'Semi-urban area', rural: 'Rural area', remote: 'Remote area, hard to reach' };

function pick(table, value) {
  return table.find(([min]) => value >= min)[1];
}

function scoreSeverity({ type, affectedPopulation, injuriesReported, remoteness }) {
  const factors = [
    { label: `Incident type: ${TYPE_LABELS[type]}`, points: TYPE_POINTS[type] },
    { label: `People affected: ${affectedPopulation.toLocaleString('en-US')}`, points: pick(POPULATION_POINTS, affectedPopulation) },
    { label: injuriesReported ? 'Injuries reported' : 'No injuries reported', points: injuriesReported ? INJURY_POINTS : 0 },
    { label: `Access: ${REMOTENESS_LABELS[remoteness]}`, points: REMOTENESS_POINTS[remoteness] },
  ];
  const value = factors.reduce((sum, f) => sum + f.points, 0);
  const level = pick(LEVELS, value);
  return { value, level, computedLevel: level, factors };
}

module.exports = { scoreSeverity, TYPE_LABELS };
