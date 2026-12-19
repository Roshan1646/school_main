export const demoSubjects = [
  { subject: 'tamil', marks: 90, quarterly: 80, unit: 75, color: 'violet' },
  { subject: 'english', marks: 85, quarterly: 76, unit: 70, color: 'blue' },
  { subject: 'maths', marks: 65, quarterly: 55, unit: 45, color: 'amber' },
  { subject: 'science', marks: 92, quarterly: 84, unit: 80, color: 'mint' },
  { subject: 'social', marks: 88, quarterly: 85, unit: 80, color: 'pink' },
] as const

export type Assessment = 'unit' | 'quarterly' | 'half'
export const assessments: Assessment[] = ['unit', 'quarterly', 'half']
export const scoreFor = (s: typeof demoSubjects[number], a: Assessment) => a === 'half' ? s.marks : s[a]
export const averageFor = (a: Assessment) => demoSubjects.reduce((sum, s) => sum + scoreFor(s, a), 0) / demoSubjects.length

export const demoClasses = [
  { grade: '5', students: 38, average: 78, published: 3 },
  { grade: '6', students: 42, average: 81, published: 3 },
  { grade: '7', students: 40, average: 75, published: 3 },
] as const
