import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';

const app = new Hono();
const courses = new Set(['브런치 중심', '식사 중심', '구성 상담']);
const seoulDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });

app.use('/api/*', async (c, next) => {
  c.header('Cache-Control', 'no-store');
  await next();
});

app.post('/api/reservation-inquiries', bodyLimit({ maxSize: 8192, onError: (c) => c.json({ error: '요청사항을 조금 줄여 다시 보내 주세요.' }, 413) }), async (c) => {
  if (c.req.header('sec-fetch-site') === 'cross-site') return c.json({ error: '가게 페이지에서 다시 문의해 주세요.' }, 403);
  if (c.req.header('content-type')?.split(';')[0].trim() !== 'application/json') return c.json({ error: '입력 내용을 확인해 주세요.' }, 415);
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) return c.json({ error: '입력 내용을 확인해 주세요.' }, 400);
  const field = (key) => typeof body[key] === 'string' ? body[key].trim() : '';
  const name = field('name');
  const phone = field('phone');
  const date = field('date');
  const time = field('time');
  const guests = field('guests');
  const course = field('course');
  const message = field('message');
  const parsedDate = new Date(date + 'T00:00:00Z');
  const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(+parsedDate) && parsedDate.toISOString().slice(0, 10) === date;
  const issues = {
    name: (!name || name.length > 50) && '예약자 이름을 50자 이내로 적어 주세요.',
    phone: (phone.length > 30 || !/^(?:\+82|0)[\d\s().-]+$/.test(phone) || !/^\d{9,12}$/.test(phone.replace(/\D/g, ''))) && '연락이 가능한 전화번호를 적어 주세요.',
    date: (!dateValid || date < seoulDate.format(new Date())) && '오늘 이후의 희망 날짜를 선택해 주세요.',
    time: !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) && '희망 시간을 선택해 주세요.',
    guests: (!/^\d{1,3}$/.test(guests) || Number(guests) < 2) && '인원은 2명 이상으로 입력해 주세요.',
    course: !courses.has(course) && '희망 구성을 선택해 주세요.',
    message: message.length > 500 && '요청사항은 500자 이내로 적어 주세요.',
    consent: body.consent !== true && '연락처 이용에 동의해 주세요.',
  };
  const errors = Object.fromEntries(Object.entries(issues).filter(([, error]) => error));
  if (Object.keys(errors).length) return c.json({ error: '입력 내용을 확인해 주세요.', fields: errors }, 400);
  if (field('website')) return c.json({ error: '문의가 접수되지 않았어요. 전화로 문의해 주세요.' }, 400);

  const ip = c.req.header('CF-Connecting-IP');
  if (ip && !(await c.env.INQUIRY_LIMIT.limit({ key: ip })).success) {
    return c.json({ error: '문의가 너무 자주 전송됐어요. 잠시 후 다시 시도해 주세요.' }, 429);
  }

  await c.env.DB.prepare(`INSERT INTO reservation_inquiries
    (id, contact_name, phone, visit_date, visit_time, guests, course, message)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(crypto.randomUUID(), name, phone, date, time, Number(guests), course, message).run();
  return c.json({ ok: true }, 201);
});

app.notFound((c) => c.json({ error: '페이지를 찾을 수 없어요.' }, 404));
app.onError((_error, c) => {
  console.error(JSON.stringify({ event: 'inquiry_request_failed' }));
  return c.json({ error: '문의를 접수하지 못했어요. 잠시 후 다시 보내거나 매장으로 전화해 주세요.' }, 500);
});

export default app;
