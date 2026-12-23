// NYSE session clock in America/New_York, including the Dec 24 early close.
const RACE_DAYS = {
  '2026-12-23': { open: '09:30', close: '16:00' },
  '2026-12-24': { open: '09:30', close: '13:00' }, // early close
  '2026-12-28': { open: '09:30', close: '16:00' },
  '2026-12-29': { open: '09:30', close: '16:00' },
  '2026-12-30': { open: '09:30', close: '16:00' },
};
function nyParts(now = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
  const p = Object.fromEntries(fmt.formatToParts(now).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}
const toMin = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
export function sessionState(now = new Date(), skipOpenMin = 20, flattenBeforeCloseMin = 15) {
  const { date, minutes } = nyParts(now);
  const day = RACE_DAYS[date];
  if (!day) return { phase: 'closed', date };
  const open = toMin(day.open), close = toMin(day.close);
  if (minutes < open) return { phase: 'preopen', date, minutesToOpen: open - minutes };
  if (minutes < open + skipOpenMin) return { phase: 'opening-noise', date };
  if (minutes >= close - flattenBeforeCloseMin && minutes < close) return { phase: 'flatten', date };
  if (minutes >= close) return { phase: 'closed', date };
  return { phase: 'trade', date, minutesToClose: close - minutes };
}
