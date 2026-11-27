import { minuteOf, type DayData } from './agenda-grid.ts';

export type TimelineItem = { id: string; start: string; end: string; patient: string; professional: string; service: string; status: string; past: boolean };
export type DaySummary = {
  total: number;
  next: TimelineItem | null;
  freeMinutes: number;
  freeProfessionals: number;
  absences: { name: string; reason: string }[];
  timeline: TimelineItem[];
};

/** Today at a glance from /dashboard/day. `nowMinute` is the clinic's current minute of the day. */
export function daySummary(day: DayData, nowMinute: number): DaySummary {
  const timeline: TimelineItem[] = day.professionals.flatMap(professional => professional.appointments.map(item => ({
    id: item.id, start: item.start, end: item.end, status: item.status,
    patient: `${item.patient.firstName} ${item.patient.lastName}`, professional: professional.name, service: item.service?.name ?? '',
    past: (minuteOf(item.end) || 1440) <= nowMinute,
  }))).sort((a, b) => minuteOf(a.start) - minuteOf(b.start) || a.professional.localeCompare(b.professional, 'es'));
  const freeByProfessional = day.professionals.map(professional => professional.freeSlots.reduce((sum, slot) => sum + Math.max(0, slot.endMinute - slot.startMinute), 0));
  return {
    total: timeline.length,
    next: timeline.find(item => minuteOf(item.start) > nowMinute) ?? null,
    freeMinutes: freeByProfessional.reduce((sum, minutes) => sum + minutes, 0),
    freeProfessionals: freeByProfessional.filter(minutes => minutes > 0).length,
    absences: day.professionals.filter(professional => professional.timeOff.length > 0)
      .map(professional => ({ name: professional.name, reason: professional.timeOff.map(item => item.reason).filter(Boolean).join(', ') })),
    timeline,
  };
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}
