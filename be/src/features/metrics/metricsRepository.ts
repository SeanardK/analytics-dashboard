import { ObjectId, type Db } from 'mongodb';
import { eventsCollection } from '../events/eventRepository.js';
import type { TotalQuery } from './metricsQuery.js';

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
