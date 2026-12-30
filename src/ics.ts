import { dayText, kst } from './calendar.ts';
import { low, type Body } from './body.ts';
import type { Place } from './places.ts';
import { office } from './text.ts';

const stamp = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');
const safe = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
/** 덜 졸린 회의 시간과, 돌아온 뒤 사흘 동안 빛을 볼 때를 담는다. */
export function ics(p: Place, b: Body, first: number, day: number, hour: number, url: string): string {
  const event = (id: string, from: number, min: number, title: string, note: string, alarm: number) =>
    ['BEGIN:VEVENT', `UID:${id}-${p.slug}-${first}@jireongi`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(from)}`, `DTEND:${stamp(from + min * 60000)}`, `SUMMARY:${safe(title)}`, `DESCRIPTION:${safe(note)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${safe(title)}`, `TRIGGER:-PT${alarm}M`, 'END:VALARM', 'END:VEVENT'];
  const list = [event('meet', kst(day, hour), 60, `덜 졸린 회의 시간 (${p.name} 다녀온 뒤)`, `${dayText(day)} ${office(hour)}\n${url}`, 30)];
  list.push(event('eve', kst(first - 1, 20), 15, '내일 회의록이 지렁이가 될 시간 다시 보기', url, 0));
  if (Math.abs(b.adapted) >= 1.5) for (let n = 0; n < 3; n++) {
    const h = b.adapted < 0 ? Math.min(17, Math.max(8, Math.ceil(low(b, first + n)))) : 16;
    list.push(event(`light${n}`, kst(first + n, h), 30, '밖에 나가 햇빛 쬐기', b.adapted < 0 ? '이 시각 전에는 센 빛을 피하세요. 몸 시계를 당기는 시간이에요.' : '해 질 무렵 빛이 몸 시계를 서울로 늦춰 줘요.', 5));
  }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//jireongi//KO', 'CALSCALE:GREGORIAN', ...list.flat(), 'END:VCALENDAR'].join('\r\n');
}
