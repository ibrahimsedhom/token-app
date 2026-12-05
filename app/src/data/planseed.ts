/* fictional reading plans: a daily family plan (إعدادي) with optional questions, and a weekly class plan (أولى ثانوي بنين) */
import type { ReadingPlan, PlanProgress, Member } from '../types'
import { itemDates } from '../engine/plans'

export function planSeed(today: string, members: Member[] = []) {
  const back = (n: number) => { const x = new Date(today + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - n); return x.toISOString().slice(0, 10) }
  const refs = ['يوحنا 1: 1-18', 'يوحنا 1: 19-51', 'يوحنا 2', 'يوحنا 3: 1-21', 'يوحنا 3: 22-36', 'يوحنا 4: 1-26', 'يوحنا 4: 27-54', 'يوحنا 5: 1-18', 'يوحنا 5: 19-47', 'يوحنا 6: 1-21', 'يوحنا 6: 22-40', 'يوحنا 6: 41-71', 'يوحنا 7: 1-24', 'يوحنا 7: 25-53']
  const d1 = itemDates('daily', back(3), refs.length)
  const p1: ReadingPlan = {
    id: 'pl1', title: 'رحلة مع إنجيل يوحنا', desc: 'أسبوعين مع إنجيل يوحنا — إصحاح أو جزء كل يوم.', period: 'daily', familyIds: ['fe'], classIds: [], from: d1[0], to: d1[d1.length - 1],
    items: refs.map((ref, i) => ({ id: 'pl1i' + (i + 1), date: d1[i], ref, ...(i % 3 === 0 ? { question: { text: i === 0 ? 'في البدء كان …' : i === 3 ? 'مين اللي جه ليسوع ليلًا؟' : i === 6 ? 'المعجزة دي حصلت لابن مين؟' : i === 9 ? 'كام رغيف كان مع الولد؟' : 'مين قال «لم يتكلم قط إنسان هكذا»؟', options: (i === 0 ? ['الكلمة', 'النور', 'الحق'] : i === 3 ? ['نيقوديموس', 'زكا', 'بطرس'] : i === 6 ? ['خادم الملك', 'يايرس', 'قائد المئة'] : i === 9 ? ['5', '7', '12'] : ['الخدام', 'الفريسيين', 'التلاميذ']).map((t, k) => ({ id: `pl1i${i + 1}o${k + 1}`, text: t })), correct: [`pl1i${i + 1}o1`] } } : {}) })),
    reminders: { on: true, time: '20:00' }, reward: true, status: 'active', by: 'a1', at: back(4) + 'T10:00', log: [{ at: back(4) + 'T10:00', by: 'a1', what: 'اتعملت' }],
  }
  const d2 = itemDates('weekly', back(7), 6)
  const p2: ReadingPlan = {
    id: 'pl2', title: 'سفر الأمثال كل أسبوع', period: 'weekly', familyIds: [], classIds: ['c7'], from: d2[0], to: d2[5],
    items: ['أمثال 1-3', 'أمثال 4-6', 'أمثال 7-9', 'أمثال 10-12', 'أمثال 13-15', 'أمثال 16-18'].map((ref, i) => ({ id: 'pl2i' + (i + 1), date: d2[i], ref })),
    reminders: { on: false, time: '19:00' }, reward: true, status: 'active', by: 's7a', at: back(8) + 'T10:00', log: [{ at: back(8) + 'T10:00', by: 's7a', what: 'اتعملت' }],
  }
  const planProgress: PlanProgress[] = [
    { planId: 'pl1', itemId: 'pl1i1', memberId: 'mar', at: d1[0] + 'T21:00', answer: ['pl1i1o1'], correct: true, tokens: 0 },
    { planId: 'pl1', itemId: 'pl1i2', memberId: 'mar', at: d1[1] + 'T21:10', tokens: 0 },
  ]
  // fictional progress so the review screens look like a real week: most members keep up, a few fall behind
  const due = p1.items.filter((it) => it.date < today)
  members.filter((m) => ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].includes(m.classId) && m.id !== 'mar').forEach((m, k) => {
    const n = k % 5 === 0 ? 0 : k % 5 === 1 ? Math.max(0, due.length - 2) : due.length
    due.slice(0, n).forEach((it) => planProgress.push({ planId: 'pl1', itemId: it.id, memberId: m.id, at: it.date + 'T21:00', ...(it.question ? { answer: [...it.question.correct], correct: true } : {}), tokens: 0 }))
  })
  return { plans: [p1, p2], planProgress }
}
