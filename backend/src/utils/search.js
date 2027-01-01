// Helpers for the search and filter endpoints.
function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function contains(text) {
  return new RegExp(escapeRegex(text), 'i');
}

// Matches the start of any word: "ri" finds "Rice 10 kg" and "Basmati rice", not "Electric lamp".
function wordPrefix(text) {
  return new RegExp(`(^|\\s)${escapeRegex(text)}`, 'i');
}

function dateRange(from, to) {
  if (!from && !to) return undefined;
  return { ...(from && { $gte: from }), ...(to && { $lte: to }) };
}

const dateRangeRules = {
  from: { type: 'date', label: 'From date' },
  to: { type: 'date', label: 'To date' },
};

module.exports = { escapeRegex, contains, wordPrefix, dateRange, dateRangeRules };
