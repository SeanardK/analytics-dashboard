import { ObjectId, type Db, type Document } from 'mongodb';
import { eventsCollection } from '../events/eventRepository.js';
import type { BreakdownQuery, Interval, SeriesQuery, TotalQuery } from './metricsQuery.js';

interface Scope {
  type: string;
  dim: Record<string, string>;
}

function matchStage(ownerId: string, scope: Scope, from: Date, to: Date): Document {
  const dimensions = Object.fromEntries(
    Object.entries(scope.dim).map(([key, value]) => [`dimensions.${key}`, value]),
  );
  return {
    $match: { ownerId: new ObjectId(ownerId), type: scope.type, occurredAt: { $gte: from, $lt: to }, ...dimensions },
  };
}

export interface TotalResult {
  value: number;
  previous: { value: number };
}

export async function totals(db: Db, ownerId: string, query: TotalQuery): Promise<TotalResult> {
  const span = query.to.getTime() - query.from.getTime();
  const previousFrom = new Date(query.from.getTime() - span);
  const rows = await eventsCollection(db)
    .aggregate<{ _id: 'current' | 'previous'; value: number }>([
      matchStage(ownerId, query, previousFrom, query.to),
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
): Promise<SeriesPoint[]> {
  const timezone = query.tz;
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
      matchStage(ownerId, query, query.from, query.to),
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

export interface BreakdownItem {
  key: string;
  value: number;
}

export async function breakdown(db: Db, ownerId: string, query: BreakdownQuery): Promise<BreakdownItem[]> {
  const rows = await eventsCollection(db)
    .aggregate<{ items: BreakdownItem[] }>([
      matchStage(ownerId, query, query.from, query.to),
      {
        $group: {
          _id: { $ifNull: [`$dimensions.${query.dimension}`, '(none)'] },
          value: query.agg === 'count' ? { $sum: 1 } : { $sum: '$value' },
        },
      },
      { $sort: { value: -1, _id: 1 } },
      { $group: { _id: null, items: { $push: { key: '$_id', value: { $round: ['$value', 2] } } } } },
      {
        $set: {
          top: { $slice: ['$items', query.limit] },
          rest: { $slice: ['$items', query.limit, 1_000_000] },
        },
      },
      {
        $project: {
          _id: 0,
          items: {
            $concatArrays: [
              '$top',
              {
                $cond: [
                  { $gt: [{ $size: '$rest' }, 0] },
                  [{ key: 'Other', value: { $round: [{ $sum: '$rest.value' }, 2] } }],
                  [],
                ],
              },
            ],
          },
        },
      },
    ])
    .toArray();
  return rows[0]?.items ?? [];
}

export interface Meta {
  types: string[];
  dimensions: Record<string, string[]>;
}

const META_VALUES_PER_KEY = 50;

export async function meta(db: Db, ownerId: string): Promise<Meta> {
  const owner = new ObjectId(ownerId);
  const since = new Date(Date.now() - 366 * 86_400_000);
  const events = eventsCollection(db);
  const types = (await events.distinct('type', { ownerId: owner, occurredAt: { $gte: since } })).sort();
  const rows = await events
    .aggregate<{ _id: string; values: string[] }>([
      { $match: { ownerId: owner, occurredAt: { $gte: since } } },
      { $project: { pairs: { $objectToArray: '$dimensions' } } },
      { $unwind: '$pairs' },
      { $group: { _id: { key: '$pairs.k', value: '$pairs.v' }, n: { $sum: 1 } } },
      { $sort: { n: -1, '_id.value': 1 } },
      { $group: { _id: '$_id.key', values: { $push: '$_id.value' } } },
      {
        $project: {
          values: { $sortArray: { input: { $slice: ['$values', META_VALUES_PER_KEY] }, sortBy: 1 } },
        },
      },
    ])
    .toArray();
  return {
    types,
    dimensions: Object.fromEntries(rows.sort((a, b) => a._id.localeCompare(b._id)).map((row) => [row._id, row.values])),
  };
}
