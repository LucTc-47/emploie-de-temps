export const zone = 'Africa/Douala';
export function instant(local: string): number { return Date.parse(local.length === 16 ? `${local}:00+01:00` : `${local}+01:00`); }
export function localISO(value: number): string { return new Date(value + 3600000).toISOString().slice(0, 16); }
export function addHours(local: string, hours: number): string { return localISO(instant(local) + hours * 3600000); }
export function time(local: string): string { return local.slice(11, 16); }
export function dateLabel(local: string): string { return new Intl.DateTimeFormat('fr-FR', { timeZone: zone, day: '2-digit', month: 'long', year: 'numeric' }).format(instant(local)); }
export function dayIndex(local: string): number { return (new Date(instant(local) + 3600000).getUTCDay() + 6) % 7; }
export function hour(local: string): number { return Number(local.slice(11, 13)) + Number(local.slice(14, 16)) / 60; }
export function monday(local: string): string { return localISO(instant(local.slice(0, 10) + 'T00:00') - dayIndex(local) * 86400000).slice(0, 10); }
export function dayDate(week: string, day: number): string { return localISO(instant(week + 'T00:00') + day * 86400000).slice(0, 10); }
