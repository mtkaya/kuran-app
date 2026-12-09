// Shared by the phone, server and Lite Wearable. No network, Intl or DOM APIs.
export const PRAYER_KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const MAX_MESSAGE_BYTES = 1024;

export function utf8Length(text) {
  var size = 0;
  for (var i = 0; i < text.length; i++) {
    var code = text.charCodeAt(i);
    if (code < 128) size++;
    else if (code < 2048) size += 2;
    else if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length && text.charCodeAt(i + 1) >= 0xdc00 && text.charCodeAt(i + 1) <= 0xdfff) { size += 4; i++; }
    else size += 3;
  }
  return size;
}

function object(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }
function integer(value) { return typeof value === 'number' && isFinite(value) && Math.floor(value) === value; }
function keys(value, expected) { return Object.keys(value).sort().join(',') === expected.slice().sort().join(','); }
export function validDate(value) {
  if (typeof value !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(value)) return false;
  var millis = Date.parse(value + 'T00:00:00Z');
  return isFinite(millis) && new Date(millis).toISOString().slice(0, 10) === value;
}

export function isSchedule(value) {
  if (!object(value) || !keys(value, ['v','kind','id','rev','source','zone','city','days'])) return false;
  if (value.v !== 1 || value.kind !== 'schedule' || value.source !== 'diyanet' || value.zone !== 'Europe/Istanbul') return false;
  if (typeof value.id !== 'string' || !/^[a-zA-Z0-9-]{16,64}$/.test(value.id) || !integer(value.rev) || value.rev < 946684800000 || value.rev > 4102444800000) return false;
  if (!object(value.city) || !keys(value.city, ['id','name']) || !integer(value.city.id) || value.city.id < 1 || value.city.id > 2147483647) return false;
  if (typeof value.city.name !== 'string' || !value.city.name.trim() || /[\u0000-\u001f\u007f]/.test(value.city.name) || utf8Length(value.city.name) > 160) return false;
  if (!Array.isArray(value.days) || value.days.length < 1 || value.days.length > 7) return false;
  var previous = '';
  for (var i = 0; i < value.days.length; i++) {
    var day = value.days[i];
    if (!object(day) || !keys(day, ['date','offset','times']) || !validDate(day.date)) return false;
    if (previous && Date.parse(day.date + 'T00:00:00Z') - Date.parse(previous + 'T00:00:00Z') !== 86400000) return false;
    previous = day.date;
    if (day.offset !== 180 || !Array.isArray(day.times) || day.times.length !== 6) return false;
    for (var j = 0; j < 6; j++) {
      var time = day.times[j];
      if (!integer(time) || time < 946684800 || time > 4102444800 || (j > 0 && time <= day.times[j-1])) return false;
      if (new Date((time + day.offset * 60) * 1000).toISOString().slice(0,10) !== day.date) return false;
    }
  }
  return utf8Length(JSON.stringify(value)) <= MAX_MESSAGE_BYTES;
}

export function scheduleView(schedule, now) {
  var empty = { status: schedule ? 'stale' : 'missing', day: null, next: null, remaining: null };
  if (!isSchedule(schedule) || !isFinite(now)) return empty;
  var today = -1;
  for (var i = 0; i < schedule.days.length; i++) {
    var localDate = new Date(now + schedule.days[i].offset * 60000).toISOString().slice(0,10);
    if (localDate === schedule.days[i].date) { today = i; break; }
  }
  if (today < 0) return empty;
  var result = { status: 'ready', day: schedule.days[today], next: null, remaining: null };
  for (var d = today; d < schedule.days.length; d++) {
    for (var p = 0; p < 6; p++) {
      if (schedule.days[d].times[p] * 1000 > now) {
        result.next = { index: p, day: schedule.days[d], tomorrow: d > today };
        result.remaining = Math.ceil((schedule.days[d].times[p] * 1000 - now) / 1000);
        return result;
      }
    }
  }
  return result;
}

export function clockTime(day, index) {
  return day ? new Date((day.times[index] + day.offset * 60) * 1000).toISOString().slice(11,16) : '—:—';
}

export function countdown(seconds) {
  if (seconds === null || !isFinite(seconds) || seconds < 0) return '—';
  var pad = function (v) { return v < 10 ? '0' + v : String(v); };
  return pad(Math.floor(seconds / 3600)) + ':' + pad(Math.floor(seconds / 60) % 60) + ':' + pad(seconds % 60);
}

export function isStoredAck(value, schedule) {
  return object(value) && keys(value, ['v','kind','id','rev','status']) && value.v === 1 && value.kind === 'ack' && value.id === schedule.id && value.rev === schedule.rev && value.status === 'stored';
}
