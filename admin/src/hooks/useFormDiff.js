import { useMemo } from 'react';

/**
 * Compare two flat-ish form objects and return a list of human-readable differences.
 * @param {Object} original  — the form state when it was first loaded
 * @param {Object} current   — the current live form state
 * @param {Object} labels    — map of field key → human-readable label
 * @param {Array}  skip      — fields to ignore (e.g. complex objects handled separately)
 * @returns {Array<{ key, label, from, to }>}
 */
export function useFormDiff(original, current, labels = {}, skip = []) {
  return useMemo(() => {
    if (!original || !current) return [];

    const changes = [];
    const allKeys = new Set([...Object.keys(original), ...Object.keys(current)]);

    for (const key of allKeys) {
      if (skip.includes(key)) continue;

      const from = original[key];
      const to = current[key];

      // Skip complex objects/arrays (they need custom handling)
      if (typeof from === 'object' && from !== null && !Array.isArray(from)) continue;
      if (typeof to === 'object' && to !== null && !Array.isArray(to)) continue;

      // Stringify for comparison, handle arrays by joining
      const fromStr = Array.isArray(from) ? from.join(', ') : String(from ?? '');
      const toStr = Array.isArray(to) ? to.join(', ') : String(to ?? '');

      if (fromStr !== toStr) {
        changes.push({
          key,
          label: labels[key] || key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()),
          from: fromStr,
          to: toStr,
        });
      }
    }

    return changes;
  }, [original, current, labels, skip]);
}
