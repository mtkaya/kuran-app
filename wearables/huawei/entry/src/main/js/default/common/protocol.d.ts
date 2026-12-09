export interface PrayerDay { date: string; offset: number; times: [number, number, number, number, number, number] }
export interface PrayerSchedule { v: 1; kind: 'schedule'; id: string; rev: number; source: 'diyanet'; zone: 'Europe/Istanbul'; city: { id: number; name: string }; days: PrayerDay[] }
export interface ScheduleView { status: 'missing' | 'stale' | 'ready'; day: PrayerDay | null; next: { index: number; day: PrayerDay; tomorrow: boolean } | null; remaining: number | null }
export const PRAYER_KEYS: string[];
export const MAX_MESSAGE_BYTES: number;
export function utf8Length(text: string): number;
export function validDate(value: unknown): value is string;
export function isSchedule(value: unknown): value is PrayerSchedule;
export function scheduleView(schedule: unknown, now: number): ScheduleView;
export function clockTime(day: PrayerDay | null, index: number): string;
export function countdown(seconds: number | null): string;
export function isStoredAck(value: unknown, schedule: PrayerSchedule): boolean;
