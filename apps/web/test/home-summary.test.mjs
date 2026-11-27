import test from 'node:test';
import assert from 'node:assert/strict';
import { daySummary, formatDuration } from '../src/home-summary.ts';

const appointment = (id, first, start, end, status = 'CONFIRMED') => ({
  id, startsAt: '', endsAt: '', start, end, status,
  patient: { id: 'p' + id, firstName: first, lastName: 'Demo' }, service: { id: 's', name: 'Limpieza', durationMinutes: 30 },
});
const day = {
  date: '2026-11-27', timezone: 'Europe/Madrid', professionals: [
    { id: 'a', name: 'Clara Montoro', services: [], schedule: [{ startMinute: 540, endMinute: 840 }], appointments: [appointment('2', 'Julia', '09:45', '10:00', 'SCHEDULED'), appointment('1', 'Leo', '09:15', '09:45')], timeOff: [], freeSlots: [{ startMinute: 540, endMinute: 555 }, { startMinute: 600, endMinute: 840 }] },
    { id: 'b', name: 'Marta Sánchez', services: [], schedule: [{ startMinute: 540, endMinute: 840 }], appointments: [], timeOff: [{ start: '09:00', end: '14:00', reason: 'Formación' }], freeSlots: [] },
    { id: 'c', name: 'Nuria Herrera', services: [], schedule: [], appointments: [], timeOff: [], freeSlots: [] },
  ],
};

test('daySummary counts appointments, free time and absences, with a sorted timeline', () => {
  const summary = daySummary(day, 0);
  assert.equal(summary.total, 2);
  assert.deepEqual(summary.timeline.map(item => [item.start, item.patient, item.professional, item.past]), [
    ['09:15', 'Leo Demo', 'Clara Montoro', false], ['09:45', 'Julia Demo', 'Clara Montoro', false],
  ]);
  assert.equal(summary.freeMinutes, 255);
  assert.equal(summary.freeProfessionals, 1);
  assert.deepEqual(summary.absences, [{ name: 'Marta Sánchez', reason: 'Formación' }]);
  assert.equal(summary.next?.patient, 'Leo Demo');
});

test('daySummary marks past appointments and picks the next one still to start', () => {
  const summary = daySummary(day, 9 * 60 + 30);
  assert.deepEqual(summary.timeline.map(item => item.past), [false, false]);
  assert.equal(summary.next?.patient, 'Julia Demo');
  const later = daySummary(day, 10 * 60);
  assert.deepEqual(later.timeline.map(item => item.past), [true, true]);
  assert.equal(later.next, null);
});

test('formatDuration writes hours and minutes in Spanish', () => {
  assert.equal(formatDuration(0), '0 min');
  assert.equal(formatDuration(45), '45 min');
  assert.equal(formatDuration(60), '1 h');
  assert.equal(formatDuration(255), '4 h 15 min');
});
