import { describe, expect, it } from 'vitest';
import { dashboardInputSchema } from './dashboardSchemas.js';
import { demoDashboard } from './demoDashboard.js';

describe('demoDashboard', () => {
  it('passes the same validation as a user saved dashboard', () => {
    expect(dashboardInputSchema.safeParse(demoDashboard).success).toBe(true);
  });

  it('keeps every widget inside the 12 column grid without overlap', () => {
    const cells = new Set<string>();
    for (const { layout } of demoDashboard.widgets) {
      expect(layout.x + layout.w).toBeLessThanOrEqual(12);
      for (let x = layout.x; x < layout.x + layout.w; x += 1) {
        for (let y = layout.y; y < layout.y + layout.h; y += 1) {
          const key = `${x}:${y}`;
          expect(cells.has(key)).toBe(false);
          cells.add(key);
        }
      }
    }
  });
});
