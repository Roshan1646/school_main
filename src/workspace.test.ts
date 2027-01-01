import { describe, expect, it } from 'vitest'
import { seed, validateRows, saveDraft, publishBatch, visibleResults, calculatePercentage } from './workspace-data'

describe('mock school result workflow', () => {
  it('rejects an unknown student, invalid marks and duplicate IDs', () => {
    const db = seed()
    const rows = [
      ['A001', 110, 80, 70, 90, 90],
      ['UNKNOWN', 70, 80, 70, 90, 90],
      ['A001', 80, 80, 70, 90, 90],
    ]
    expect(validateRows(db, 'half', rows).every(r => r.errors.length > 0)).toBe(true)
  })
  it('keeps draft results hidden until published, and restricts to linked children', () => {
    const db = seed()
    const rows = validateRows(db, 'half', [['A001', 99, 80, 70, 90, 90]])
    const draft = saveDraft(db, 'half', rows)
    expect(visibleResults(draft, 'A001').find(r => r.examId === 'half')?.marks.tamil).toBe(90)
    const published = publishBatch(draft, draft.batches[0].id)
    expect(visibleResults(published, 'A001').find(r => r.examId === 'half')?.marks.tamil).toBe(99)
    expect(visibleResults(published, 'A003')).toEqual([])
  })
  it('preserves absent and missing scores rather than treating them as zero', () => {
    const row = validateRows(seed(), 'half', [['A001', 0, 'AB', '', 70, 80]])[0]
    expect(row.marks.tamil).toBe(0)
    expect(row.marks.english).toBe('AB')
    expect(row.marks.maths).toBe(null)
    expect(calculatePercentage(row.marks, 100)).toBe(null)
  })
})
