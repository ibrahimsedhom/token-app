/* Fictional map simulation for structured addresses. No map service is called; coordinates live in a small box around Haram (Giza).
   In production a real map SDK and geocoder replace this; location is read only when the user asks, never tracked. */
import type { Address } from '../types'

export const BOX = { n: 30.0, s: 29.97, w: 31.12, e: 31.17 }
export const CENTER = { lat: 29.985, lng: 31.145 }
export interface Place { id: string; name: string; lat: number; lng: number; governorate: string; city: string; district: string; street: string }
/** fictional places (names are illustrative only) */
export const PLACES: Place[] = [
  { id: 'pl-church', name: 'كنيسة القديسة دميانة (الموقع التجريبي)', lat: 29.9862, lng: 31.1448, governorate: 'الجيزة', city: 'الهرم', district: 'الطالبية', street: 'شارع الكنيسة' },
  { id: 'pl-school', name: 'مدرسة النور (تجريبي)', lat: 29.9905, lng: 31.1375, governorate: 'الجيزة', city: 'الهرم', district: 'الطالبية', street: 'شارع المدارس' },
  { id: 'pl-square', name: 'ميدان الزهور (تجريبي)', lat: 29.9811, lng: 31.1532, governorate: 'الجيزة', city: 'الهرم', district: 'العريش', street: 'ميدان الزهور' },
  { id: 'pl-market', name: 'سوق الحي (تجريبي)', lat: 29.9768, lng: 31.1401, governorate: 'الجيزة', city: 'الهرم', district: 'المريوطية', street: 'شارع السوق' },
  { id: 'pl-club', name: 'النادي الرياضي (تجريبي)', lat: 29.9931, lng: 31.1597, governorate: 'الجيزة', city: 'الهرم', district: 'فيصل', street: 'شارع النادي' },
  { id: 'pl-metro', name: 'محطة المترو (تجريبي)', lat: 29.9958, lng: 31.1462, governorate: 'الجيزة', city: 'الهرم', district: 'فيصل', street: 'شارع المحطة' },
  { id: 'pl-garden', name: 'حديقة الأسرة (تجريبي)', lat: 29.9792, lng: 31.1295, governorate: 'الجيزة', city: 'الهرم', district: 'المنشية', street: 'شارع الحديقة' },
]
export const STREETS = [
  { name: 'شارع الكنيسة', from: [29.986, 31.122], to: [29.986, 31.168] }, { name: 'شارع المدارس', from: [29.99, 31.122], to: [29.99, 31.168] },
  { name: 'شارع السوق', from: [29.977, 31.122], to: [29.977, 31.168] }, { name: 'شارع النادي', from: [29.971, 31.137], to: [29.999, 31.137] },
  { name: 'شارع المحطة', from: [29.971, 31.146], to: [29.999, 31.146] }, { name: 'شارع الحديقة', from: [29.971, 31.158], to: [29.999, 31.158] },
]
export const inBox = (lat: number, lng: number) => lat <= BOX.n && lat >= BOX.s && lng >= BOX.w && lng <= BOX.e
export const toXY = (lat: number, lng: number, w: number, h: number) => ({ x: ((lng - BOX.w) / (BOX.e - BOX.w)) * w, y: ((BOX.n - lat) / (BOX.n - BOX.s)) * h })
export const fromXY = (x: number, y: number, w: number, h: number) => ({ lat: +(BOX.n - (y / h) * (BOX.n - BOX.s)).toFixed(5), lng: +(BOX.w + (x / w) * (BOX.e - BOX.w)).toFixed(5) })
export const search = (q: string) => q.trim().length < 2 ? [] : PLACES.filter((p) => p.name.includes(q.trim()) || p.street.includes(q.trim()) || p.district.includes(q.trim()))
export const nearest = (lat: number, lng: number) => PLACES.reduce((a, p) => (Math.hypot(p.lat - lat, p.lng - lng) < Math.hypot(a.lat - lat, a.lng - lng) ? p : a), PLACES[0])
/** accepts a pasted maps link or "lat,lng" / geo: URI; returns null when it can't be read */
export function parseLink(s: string): { lat: number; lng: number; placeId?: string } | null {
  const t = s.trim()
  const m = t.match(/[?&](?:q|query|ll)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/) ?? t.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/) ?? t.match(/^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/) ?? t.match(/^(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/)
  if (!m) return null
  const lat = +m[1], lng = +m[2]; if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null
  const pid = t.match(/place_id[:=]([A-Za-z0-9_-]+)/)?.[1]
  return { lat, lng, placeId: pid }
}
export const mapsLink = (lat: number, lng: number) => `https://www.google.com/maps?q=${lat},${lng}`
export function addressLine(a?: Address) {
  if (!a) return ''
  return [a.street, a.building && 'عمارة ' + a.building, a.floor && 'دور ' + a.floor, a.apartment && 'شقة ' + a.apartment, a.district, a.city, a.governorate].filter(Boolean).join('، ')
}
export function addressIssues(a: Partial<Address>) {
  const out: string[] = []
  if (!a.governorate?.trim()) out.push('المحافظة')
  if (!a.city?.trim()) out.push('المدينة')
  if (!a.district?.trim()) out.push('الحي')
  if (!a.street?.trim()) out.push('الشارع')
  if ((a.lat === undefined) !== (a.lng === undefined)) out.push('الإحداثيات ناقصة')
  return out
}
