import { ObjectId, type Db, type Document } from 'mongodb';
import { eventsCollection } from '../events/eventRepository.js';
import type { Interval, SeriesQuery, TotalQuery } from './metricsQuery.js';

export interface TotalResult {
  value: number;
  previous: { value: number };
}

export async function totals(db: Db, ownerId: string, query: TotalQuery): Promise<TotalResult> {
  const span = query.to.getTime() - query.from.getTime();
  const previousFrom = new Date(query.from.getTime() - span);
  const rows = await eventsCollection(db)
    .aggregate<{ _id: 'current' | 'previous'; value: number }>([
      {
        $match: {
          ownerId: new ObjectId(ownerId),
          type: query.type,
          occurredAt: { $gte: previousFrom, $lt: query.to },
        },
      },
      {
        $group: {
          _id: { $cond: [{ $gte: ['$occurredAt', query.from] }, 'current', 'previous'] },
          value: query.agg === 'count' ? { $sum: 1 } : { $sum: '$value' },
        },
      },
      { $project: { value: { $round: ['$value', 2] } } },
    ])
    .toArray();
  const pick = (key: 'current' | 'previous'): number => rows.find((row) => row._id === key)?.value ?? 0;
  return { value: pick('current'), previous: { value: pick('previous') } };
}

const UNIT_MS: Record<Interval, number> = {
  hour: 3_600_000,
  day: 86_400_000,
  week: 7 * 86_400_000,
  month: 28 * 86_400_000,
};

export interface SeriesPoint {
  t: string;
  value: number;
}

function truncExpression(date: unknown, interval: Interval, timezone: string): Document {
  return {
    $dateTrunc: { date, unit: interval, timezone, ...(interval === 'week' ? { startOfWeek: 'monday' } : {}) },
  };
}

export async function series(
  db: Db,
  ownerId: string,
  query: SeriesQuery,
  timezone = 'UTC',
): Promise<SeriesPoint[]> {
  const span = query.to.getTime() - query.from.getTime();
  const buckets = Math.ceil(span / UNIT_MS[query.interval]) + 2;

  const boundaries = await db
    .aggregate<{ t: Date }>([
      { $documents: [{ from: query.from }] },
      { $set: { start: truncExpression('$from', query.interval, timezone) } },
      {
        $set: {
          t: {
            $map: {
              input: { $range: [0, buckets] },
              as: 'i',
              in: {
                $dateAdd: { startDate: '$start', unit: query.interval, amount: '$$i', timezone },
              },
            },
          },
        },
      },
      { $unwind: '$t' },
      { $match: { t: { $lt: query.to } } },
      { $project: { _id: 0, t: 1 } },
    ])
    .toArray();

  const rows = await eventsCollection(db)
    .aggregate<{ _id: Date; value: number }>([
      {
        $match: {
          ownerId: new ObjectId(ownerId),
          type: query.type,
          occurredAt: { $gte: query.from, $lt: query.to },
        },
      },
      {
        $group: {
          _id: truncExpression('$occurredAt', query.interval, timezone),
          value: query.agg === 'count' ? { $sum: 1 } : { $sum: '$value' },
        },
      },
      { $project: { value: { $round: ['$value', 2] } } },
    ])
    .toArray();

  const byBucket = new Map(rows.map((row) => [row._id.getTime(), row.value]));
  return boundaries.map(({ t }) => ({ t: t.toISOString(), value: byBucket.get(t.getTime()) ?? 0 }));
}
