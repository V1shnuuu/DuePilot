import { z } from 'zod'
import type { Model } from '../domain/predict'
import { validDate } from '../domain/core'

const count = z.number().int().nonnegative()
const rate = z.number().min(0).max(1)
const interval = z.tuple([z.number(), z.number()]).refine(([a,b]) => a <= b)
const date = z.string().refine(validDate)
const result = z.object({
  selected: count.positive(), tp: count, precision: rate, recall: rate,
  exposurePaise: z.string().regex(/^\d+$/),
})
const workload = z.object({
  days: count.positive(), candidates: count.positive(), positives: count.positive(),
  stats: z.object({calendar: result, history: result, model: result}),
}).refine(b => b.positives <= b.candidates && Object.values(b.stats).every(s =>
  s.selected === b.stats.model.selected && s.selected <= b.candidates &&
  s.tp / s.selected === s.precision && s.tp / b.positives === s.recall))
const comparison = z.object({
  budget: z.object({'5+':workload}), dayCI: interval, historyCI: interval,
})
const numeric = z.object({
  brier: rate, ap: rate.nullable(),
  bins: z.array(z.tuple([count.min(1).max(5), count.positive(), rate, rate])),
})
const evaluation = z.object({
  policy: comparison,
  test: comparison.extend({
    budget: z.object({'5+':workload, '3+':workload, '1+':workload, '5':workload}),
    counts: z.object({issued:count, mature:count, covered:count, unseenBuyersCovered:count, unseenInvoicesCovered:count}),
    coveredPositive: count, buyers: count, blockCI: interval,
    numeric: z.object({model:numeric, history:numeric, prevalence:numeric}),
    errors: z.array(z.object({
      ref:z.string(), review:date, issue:date, due:date, amount:count,
      place:count.positive(), pool:count.min(6), y:count.max(1),
    }).refine(e => e.place <= e.pool && (e.place <= 5) === (e.y === 0))),
  }),
  config: z.object({
    windows: z.object({prior:date, train:date, select:date, policy:date, test:date}),
    decision: z.object({minDays:count.positive(), minCovered:count.positive()}),
  }),
  parameters:z.object({seed:count}),
  stress:z.record(z.enum(['replicate','drift','terms','gaps','thin','delayed','low_delay']),comparison),
})

// Never enable a ranking when the supporting report is incomplete or contradicts the decision.
export function supportsModel(raw: unknown, model: Model) {
  const r = evaluation.parse(raw)
  const {windows,decision} = r.config
  if (r.parameters.seed !== model.seed || Object.entries(windows).some(([k,v]) => v !== model.windows[k])) return false
  if (!model.enabled) return true
  return [r.policy,r.test,r.stress.replicate].every(group => {
    const {days,candidates,positives,stats} = group.budget['5+']
    return days >= decision.minDays && candidates >= decision.minCovered &&
      positives < candidates && stats.model.selected === days * 5 &&
      group.dayCI[0] > 0 && stats.model.precision > stats.calendar.precision &&
      stats.model.precision >= stats.history.precision
  })
}
