/**
 * Datetime utilities for Asia/Tokyo (JST) and UTC handling.
 */

export function getNowTimestamps(date = new Date()): {
  purchased_at_utc: string;
  purchased_at_jst: string;
} {
  const purchased_at_utc = date.toISOString();

  const jstFormatter = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = jstFormatter.formatToParts(date);
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  const purchased_at_jst = `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}:${map.second}`;

  return { purchased_at_utc, purchased_at_jst };
}

/**
 * Generate unique human-readable Order ID using JST date/time.
 * Example: ORD-20261211-124501-001-8392
 */
let orderSeq = 1;
export function generateOrderId(date = new Date()): string {
  const pad = (n: number, width = 2) => String(n).padStart(width, '0');
  const parts = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  const dStr = `${map.year}${map.month}${map.day}`;
  const tStr = `${map.hour}${map.minute}${map.second}`;
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const seq = pad(orderSeq++, 3);
  return `ORD-${dStr}-${tStr}-${seq}-${randomSuffix}`;
}

export function generateItemId(orderId: string, itemIndex: number): string {
  return `${orderId}-ITM${String(itemIndex + 1).padStart(2, '0')}`;
}

export function generateToppingId(itemId: string, toppingIndex: number): string {
  return `${itemId}-TOP${String(toppingIndex + 1).padStart(2, '0')}`;
}

/**
 * Extract JST Date string 'YYYY-MM-DD' from a JST or UTC string.
 */
export function getJstDateString(jstOrUtcString: string): string {
  if (jstOrUtcString.includes('T')) {
    const d = new Date(jstOrUtcString);
    const jstFormatter = new Intl.DateTimeFormat('ja-JP', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = jstFormatter.formatToParts(d);
    const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
    return `${map.year}-${map.month}-${map.day}`;
  }
  return jstOrUtcString.slice(0, 10);
}

/**
 * Extract 1-hour slot string 'HH:00 - HH:59' in JST.
 */
export function getJst1HourSlot(jstOrUtcString: string): string {
  if (!jstOrUtcString.includes('T')) {
    const [, timePart] = jstOrUtcString.split(' ');
    const [h] = (timePart || '00:00:00').split(':').map(Number);
    return `${String(h).padStart(2, '0')}:00 - ${String(h).padStart(2, '0')}:59`;
  }

  const date = new Date(jstOrUtcString);
  const jstHourFormatter = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    hour: '2-digit',
    hour12: false,
  });
  const hour = jstHourFormatter.format(date).padStart(2, '0');
  return `${hour}:00 - ${hour}:59`;
}

/**
 * Extract 30-min slot string 'HH:00 - HH:29' or 'HH:30 - HH:59' in JST.
 */
export function getJst30MinSlot(jstOrUtcString: string): string {
  let h = 0;
  let min = 0;

  if (jstOrUtcString.includes('T')) {
    const date = new Date(jstOrUtcString);
    const parts = new Intl.DateTimeFormat('ja-JP', {
      timeZone: 'Asia/Tokyo',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
    h = Number(map.hour);
    min = Number(map.minute);
  } else {
    const [, timePart] = jstOrUtcString.split(' ');
    const [hourVal, minVal] = (timePart || '00:00:00').split(':').map(Number);
    h = hourVal;
    min = minVal;
  }

  const hStr = String(h).padStart(2, '0');
  if (min < 30) {
    return `${hStr}:00 - ${hStr}:29`;
  } else {
    return `${hStr}:30 - ${hStr}:59`;
  }
}
