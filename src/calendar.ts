import type { UserState } from './model'
import { sessions, trip } from './trip'
import { departure, validTime } from './planning'

const escapeText = (value:string) => value.replace(/\\/g,'\\\\').replace(/\r\n|\n|\r/g,'\\n').replace(/[;,]/g,'\\$&')
const encoder = new TextEncoder()
// RFC 5545 §3.1 以 UTF-8 字节折行，续行开头空格也计入 75 字节。
export function fold(line:string) {
  let bytes=0, result=''
  for (const ch of line) {
    const n=encoder.encode(ch).length
    if (bytes+n>75) { result+='\r\n '; bytes=1 }
    bytes+=n
    result+=ch
  }
  return result
}

export function calendar(state: UserState, now = new Date()) {
  const date=trip.date.replaceAll('-','')
  const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
  const events=sessions.filter(s=>state.shows[s.id].watch && validTime(state.shows[s.id].at))
    .sort((a,b)=>state.shows[a.id].at.localeCompare(state.shows[b.id].at))
  if (!events.length) return ''
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Disneyland Pocket//Private Trip//ZH',
    'CALSCALE:GREGORIAN','X-WR-CALNAME:上海迪士尼游园提醒','X-WR-TIMEZONE:'+trip.zone,
    'BEGIN:VTIMEZONE','TZID:'+trip.zone,'BEGIN:STANDARD','DTSTART:19920101T000000',
    'TZOFFSETFROM:+0800','TZOFFSETTO:+0800','TZNAME:CST','END:STANDARD','END:VTIMEZONE']
  for (const s of events) {
    const {at,lead}=state.shows[s.id]
    const note=departure(at,lead)+' 前出发 · '+s.name+' · '+s.venue
    lines.push('BEGIN:VEVENT','UID:'+date+'-'+s.id+'@disneyland-pocket.local','DTSTAMP:'+stamp,
      'DTSTART;TZID='+trip.zone+':'+date+'T'+at.replace(':','')+'00',
      'SUMMARY:'+escapeText(s.name),'LOCATION:'+escapeText(s.venue),
      'DESCRIPTION:'+escapeText(note+'\n个人填写的开场时间，请以当日官方 App 为准。'),
      'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-PT'+lead+'M','DESCRIPTION:'+escapeText(note),
      'END:VALARM','END:VEVENT')
  }
  return [...lines,'END:VCALENDAR'].map(fold).join('\r\n')+'\r\n'
}
