/* fictional release history for the update simulation (Shorebird-style code-push patches + store releases) */
import type { Release } from '../types'
export function releaseSeed(T: string): Release[] {
  const d = (n: number) => { const x = new Date(T); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 16) }
  return [
    { id: 'rel-0.10.0', version: '0.10.0', kind: 'store', notes: 'نسخة المتجر: صلاحيات الأفراد، المسابقة المباشرة، خطط القراءة، العناوين، الدعوات.', mandatory: false, status: 'released', rollout: 100, at: d(1), by: 'g1' },
    { id: 'rel-0.9.0-p1', version: '0.9.0', kind: 'patch', notes: 'تحديث سريع: تحسين رسائل التصحيح وسرعة شاشة الحضور.', mandatory: false, status: 'released', rollout: 100, at: d(6), by: 'g1' },
    { id: 'rel-0.9.0', version: '0.9.0', kind: 'store', notes: 'هيكل الأسر وأمين الفصل واعتماد التسجيل وتصحيح الحضور.', mandatory: false, status: 'released', rollout: 100, at: d(20), by: 'g1' },
    { id: 'rel-0.8.0', version: '0.8.0', kind: 'store', notes: 'استثناءات المخدومين.', mandatory: false, status: 'released', rollout: 100, at: d(40), by: 'g1' },
  ]
}
