// Checks what the model returns before the page runs it. Anything malformed is dropped.
const num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi;
const text = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

export function makeValidator(peopleIds) {
  const known = new Set(peopleIds);
  const ids = v => (Array.isArray(v) ? [...new Set(v.filter(i => known.has(i)))] : []);
  const days = (v, max) => (Array.isArray(v) ? v.filter(d => Number.isInteger(d) && num(d, 0, max)) : []);

  const checks = {
    add_people: a => ids(a.ids).length && { ids: ids(a.ids), why: text(a.why, 60) || 'Added by request' },
    remove_people: a => ids(a.ids).length && { ids: ids(a.ids) },
    set_optional: a => ids(a.ids).length && typeof a.optional === 'boolean' && { ids: ids(a.ids), optional: a.optional },
    set_length: a => Number.isInteger(a.minutes) && num(a.minutes, 5, 480) && { minutes: a.minutes },
    rename: a => text(a.title, 120) && { title: text(a.title, 120) },
    move: a => {
      const o = {};
      if (a.days != null) { o.days = days(a.days, 9); if (!o.days.length) return null; }
      for (const k of ['at', 'earliest', 'latest']) if (a[k] != null) { if (!num(a[k], 0, 24)) return null; o[k] = a[k]; }
      if (a.soonest === true) o.soonest = true;
      return Object.keys(o).length ? o : null;
    },
    check_time: a => { const c = checks.move(a); return c; },
    check_person: a => known.has(a.id) && { id: a.id },
    add_rule: a => {
      const d = a.days == null ? null : days(a.days, 4);
      if ((d && !d.length) || !text(a.label, 60) || !num(a.from, 0, 24) || !num(a.to, 0, 24) || a.from >= a.to) return null;
      return { label: text(a.label, 60), days: d, from: a.from, to: a.to, always: a.always === true };
    },
    remove_rule: a => ['string', 'number'].includes(typeof a.id) && { id: String(a.id) },
    undo: () => ({}),
    open_send: () => ({}),
  };

  const clean = list => (Array.isArray(list) ? list : []).slice(0, 12).flatMap(a => {
    const c = a && Object.hasOwn(checks, a.type) && checks[a.type](a);
    return c ? [{ type: a.type, ...c }] : [];
  });

  return raw => {
    const options = (Array.isArray(raw?.options) ? raw.options : []).slice(0, 6)
      .map(o => ({ label: text(o?.label, 80), actions: clean(o?.actions) }))
      .filter(o => o.label && o.actions.length);
    return { actions: clean(raw?.actions), reply: text(raw?.reply, 400), options };
  };
}

// The model is told to answer with JSON only; this tolerates a code fence or stray words.
export function parseJson(s) {
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('The model did not return JSON');
  return JSON.parse(s.slice(a, b + 1));
}
