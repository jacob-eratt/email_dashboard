// Sends real requests to the model and checks the actions. Uses your Claude plan or API key.
import fs from 'node:fs';
import { createAgent, MODEL } from '../lib/agent.js';
const db = JSON.parse(fs.readFileSync(new URL('../data/db.json', import.meta.url)));
const state = { title: db.request.title, minutes: 60, invited: db.request.invitees.map(p => p.id + (p.optional ? ' (optional)' : '')),
  selected: { day: 2, start: 11, end: 12, when: 'Wed, Jan 6 at 11 AM', problems: null },
  options: [[2, 11, 'Wed, Jan 6 at 11 AM'], [5, 9.5, 'Mon, Jan 11 at 9:30 AM'], [6, 14, 'Tue, Jan 12 at 2 PM'], [6, 15, 'Tue, Jan 12 at 3 PM']].map(([day, start, when], i) => ({ n: i + 1, day, start, end: start + 1, when, problems: null })),
  rules: [{ id: 'r1', label: 'Keep lunch free (12–1)', on: true, always: true }], canUndo: true };
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const got = (r, t) => r.actions.find(a => a.type === t), quiet = r => !r.actions.length;
const cases = [
  ['add ppl who are under Sam but not contractors', r => { const a = got(r, 'add_people'); return a && same(a.ids.filter(i => i !== 'nina'), ['caleb', 'ifeoma', 'elise']); }],
  ['add dana', r => quiet(r) && r.options.length === 2 || same(got(r, 'add_people')?.ids || [], ['danak'])],
  ['get rid of dana', r => same(got(r, 'remove_people')?.ids || [], ['danaw'])],
  ['loop in whoever handles money', r => same(got(r, 'add_people')?.ids || [], ['felix'])],
  ['bring in the marketing folks and cut it to half an hour', r => got(r, 'set_length')?.minutes === 30 && same(got(r, 'add_people')?.ids.filter(i => i !== 'victor') || [], ['chloe', 'owen', 'mia'])],
  ["i'm not a morning person, nothing before 10", r => { const a = got(r, 'add_rule'); return a?.from === 0 && a.to === 10 && a.days === null; }],
  ['I hate friday afternoons', r => { const a = got(r, 'add_rule'); return a?.always && same(a.days || [], [4]) && a.from === 12 && a.to >= 17; }],
  ['only tuesdays or wednesdays for this one', r => { const l = r.actions.filter(a => a.type === 'add_rule'); return l.length && l.every(a => !a.always && a.from === 0 && a.to >= 17) && same(l.flatMap(a => a.days), [0, 3, 4]); }],
  ['move it to right after my vendor demo', r => { const a = got(r, 'move'); return a && same(a.days || [], [1]) && (a.earliest === 15.5 || a.at === 15.5); }],
  ['go with the third one', r => { const a = got(r, 'move'); return a && same(a.days || [], [6]) && a.at === 14; }],
  ['why cant we do friday?', r => { const a = got(r, 'check_time'); return a && !got(r, 'move') && a.days.every(d => d === 4 || d === 9); }],
  ['make it 2 hours and 15 min', r => got(r, 'set_length')?.minutes === 135],
  ['can ruth make it?', r => got(r, 'check_person')?.id === 'ruth'],
  ['legal can skip this if they need to', r => { const a = got(r, 'set_optional'); return a?.optional && same(a.ids, ['aisha']); }],
  ['forget the lunch thing', r => got(r, 'remove_rule')?.id === 'r1'],
  ['who does Yusuf report to?', r => quiet(r) && /Grace/.test(r.reply || '')],
  ['ok send it', r => got(r, 'open_send')],
  ['order pizza for everyone', r => quiet(r) && r.reply],
];
const agent = createAgent(db); await agent.reset();
const times = []; let ok = 0;
for (const [text, check] of cases) {
  const t = Date.now(); let r, pass = false;
  try { r = await agent.ask(text, state); pass = !!check(r); } catch (e) { r = e.message; }
  times.push(Date.now() - t); ok += pass;
  console.log(`${pass ? 'ok  ' : 'FAIL'} ${times.at(-1)} ms  ${text}${pass ? '' : '\n     ' + JSON.stringify(r)}`);
}
const s = times.slice(1).sort((a, b) => a - b);
console.log(`${MODEL}: ${ok}/${cases.length} correct, first ${times[0]} ms, then median ${s[s.length >> 1]} ms, slowest ${s.at(-1)} ms`);
agent.close(); process.exit(ok === cases.length ? 0 : 1);
