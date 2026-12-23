import type { PanelAction, PanelLoad, SqlDatabase } from '@hark/sdk';

const BUYER_TYPES = ['retail', 'wholesale', 'export', 'import'];
const VARIETIES = ['Mazafati', 'Piarom', 'Rabbi', 'Zahedi', 'Kabkab', 'Shahani', 'Medjool', 'Sukkari', 'Ajwa', 'Barhi'];
const GRADES = ['A+', 'A', 'B', 'unsure', ''];
const UNITS = ['kg', 'ton', 'container', ''];

function text(v: unknown, max: number): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : typeof v === 'number' ? String(v).slice(0, max) : '';
}

function listRequests(db: SqlDatabase) {
  const rows = db.query(
    `SELECT id, created_at, name, company, country, phone, email, buyer_type, varieties, grade,
            quantity, unit, packaging, destination, message, lang
       FROM requests ORDER BY created_at DESC, rowid DESC`
  ) as Array<Record<string, string>>;
  return rows.map((r) => {
    let varieties: string[] = [];
    try {
      const parsed = JSON.parse(r.varieties || '[]');
      if (Array.isArray(parsed)) varieties = parsed.filter((x) => typeof x === 'string');
    } catch {
      varieties = [];
    }
    return { ...r, varieties };
  });
}

export const load: PanelLoad = (db, hark) => {
  const actor = hark.run.actor();
  const isOwner = actor.kind === 'owner';
  return {
    isOwner,
    anonymous: actor.kind === 'anonymous',
    requests: isOwner ? listRequests(db) : [],
  };
};

const submitRequest: PanelAction = (db, input, hark) => {
  const data = (input || {}) as Record<string, unknown>;
  const id = text(data.id, 64);
  if (!/^[a-z0-9-]{8,64}$/.test(id)) return hark.run.refuse('This request could not be read. Reload the page and try again.');

  const name = text(data.name, 120);
  const phone = text(data.phone, 60);
  const email = text(data.email, 160);
  if (!name) return hark.run.refuse('Add your name so we know who to contact. / نام خود را وارد کنید.');
  if (!phone && !email) return hark.run.refuse('Add a phone/WhatsApp number or an email. / شماره تماس یا ایمیل را وارد کنید.');

  const buyerType = text(data.buyer_type, 20);
  const grade = text(data.grade, 10);
  const unit = text(data.unit, 20);
  const rawVarieties = Array.isArray(data.varieties) ? data.varieties : [];
  const varieties = VARIETIES.filter((v) => rawVarieties.includes(v));

  db.run(
    `INSERT OR IGNORE INTO requests
       (id, created_at, name, company, country, phone, email, buyer_type, varieties, grade,
        quantity, unit, packaging, destination, message, lang)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    new Date().toISOString(),
    name,
    text(data.company, 160),
    text(data.country, 80),
    phone,
    email,
    BUYER_TYPES.includes(buyerType) ? buyerType : '',
    JSON.stringify(varieties),
    GRADES.includes(grade) ? grade : '',
    text(data.quantity, 30),
    UNITS.includes(unit) ? unit : '',
    text(data.packaging, 40),
    text(data.destination, 160),
    text(data.message, 2000),
    text(data.lang, 2) === 'en' ? 'en' : 'fa'
  );
};

export const actions = {
  submit_request: submitRequest,
};
