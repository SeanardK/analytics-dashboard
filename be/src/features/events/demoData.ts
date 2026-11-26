import type { EventInput } from './eventSchemas.js';

type Weighted<T extends string> = readonly (readonly [T, number])[];

const COUNTRIES: Weighted<string> = [
  ['ID', 40],
  ['US', 20],
  ['SG', 12],
  ['IN', 10],
  ['DE', 10],
  ['BR', 8],
];
const DEVICES: Weighted<string> = [
  ['mobile', 58],
  ['desktop', 36],
  ['tablet', 6],
];
const SOURCES: Weighted<string> = [
  ['organic', 42],
  ['direct', 28],
  ['referral', 18],
  ['social', 12],
];
const PLANS: Weighted<string> = [
  ['free', 70],
  ['pro', 25],
  ['team', 5],
];
const HOUR_WEIGHT = [
  1, 1, 1, 1, 1, 2, 3, 5, 7, 8, 9, 9, 9, 8, 9, 9, 8, 7, 6, 6, 5, 4, 3, 2,
];

export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(random: () => number, options: Weighted<string>): string {
  const total = options.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = random() * total;
  for (const [value, weight] of options) {
    roll -= weight;
    if (roll < 0) return value;
  }
  return options[0]?.[0] ?? '';
}

function hourOf(random: () => number): number {
  const total = HOUR_WEIGHT.reduce((sum, weight) => sum + weight, 0);
  let roll = random() * total;
  for (let hour = 0; hour < HOUR_WEIGHT.length; hour += 1) {
    roll -= HOUR_WEIGHT[hour] ?? 0;
    if (roll < 0) return hour;
  }
  return 12;
}

export function generateDemoEvents(now: Date, days: number, seed = 42): EventInput[] {
  const random = createRandom(seed);
  const events: EventInput[] = [];
  const endDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const dayStart = endDay - offset * 86_400_000;
    const weekday = new Date(dayStart).getUTCDay();
    const weekendDip = weekday === 0 || weekday === 6 ? 0.65 : 1;
    const growth = 1 + ((days - 1 - offset) / days) * 0.5;
    const views = Math.round(330 * weekendDip * growth * (0.85 + random() * 0.3));

    for (let i = 0; i < views; i += 1) {
      const occurredAt = new Date(
        dayStart + hourOf(random) * 3_600_000 + Math.floor(random() * 3_600_000),
      );
      if (occurredAt.getTime() > now.getTime()) continue;
      const country = pick(random, COUNTRIES);
      const device = pick(random, DEVICES);
      events.push({
        type: 'page_view',
        value: 1,
        dimensions: { country, device, source: pick(random, SOURCES) },
        occurredAt,
      });
      const roll = random();
      if (roll < 0.03) {
        events.push({
          type: 'signup',
          value: 1,
          dimensions: { country, device, plan: pick(random, PLANS) },
          occurredAt: new Date(occurredAt.getTime() + 60_000 * (1 + Math.floor(random() * 20))),
        });
      } else if (roll > 0.992) {
        const plan = pick(random, PLANS);
        const base = plan === 'free' ? 9 : plan === 'pro' ? 29 : 99;
        events.push({
          type: 'purchase',
          value: Math.round((base + random() * base * 0.4) * 100) / 100,
          dimensions: { country, device, plan },
          occurredAt: new Date(occurredAt.getTime() + 60_000 * (5 + Math.floor(random() * 40))),
        });
      }
    }
  }
  return events.filter((event) => event.occurredAt.getTime() <= now.getTime());
}
