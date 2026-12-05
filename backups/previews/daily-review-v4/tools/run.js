// run.js FILE [stateJSON...] — runs a board's script with a DCLogic stub, prints key values, lists unresolved holes
const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
const code = src.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
global.window = { addEventListener() {}, removeEventListener() {}, scrollTo() {} };
global.document = { getElementById: () => null, addEventListener() {}, removeEventListener() {} };
class DCLogic { constructor(p) { this.props = p || {}; } setState(o) { this.state = Object.assign({}, this.state, typeof o === 'function' ? o(this.state) : o); } }
const Component = new Function('DCLogic', code + '\nreturn Component;')(DCLogic);
const markup = src.slice(src.indexOf('<x-dc>'), src.indexOf('</x-dc>'));
const loops = {}; for (const m of markup.matchAll(/<sc-for list="\{\{\s*([\w.]+)\s*\}\}" as="(\w+)"/g)) loops[m[2]] = m[1];
const holes = [...new Set([...markup.matchAll(/\{\{\s*([\w.$]+)\s*\}\}/g)].map(m => m[1]))];
const states = process.argv.slice(3).map(s => JSON.parse(s));
for (const extra of states.length ? states : [{}]) {
  const c = new Component({}); c.state = Object.assign({}, c.state, extra);
  const v = c.renderVals();
  const missing = holes.filter(h => { const root = h.split('.')[0]; if (root in loops || /^(true|false|\$index)$/.test(root)) return false; return v[root] === undefined; });
  // loop item keys
  for (const [as, list] of Object.entries(loops)) {
    const arr = list.split('.').reduce((o, k) => o && o[k], v) || (v.weeks && list === 'w.days' ? v.weeks[0].days.filter(x => x.real) : null);
    if (!arr || !arr.length) continue;
    holes.filter(h => h.startsWith(as + '.')).forEach(h => { const k = h.split('.')[1]; if (arr.every(x => x[k] === undefined) ) missing.push(h); });
  }
  console.log(JSON.stringify(extra), '\n  hero:', v.heroTitle, v.gainBig, v.ret, '| flow:', v.flowLabel, v.flowAbs, '| day:', v.dayShort, '| check:', v.checkTitle);
  console.log('  story:', v.story);
  console.log('  bar:', v.barNote);
  console.log('  since:', v.sinceGain, v.sinceRet, v.sinceSpan, '| accts:', v.accts.map(a => a.value + ' ' + a.gain + a.flowNote).join(' / '));
  console.log('  stepper:', v.prevTitle, '<>', v.nextTitle, '| month:', v.monthName, '| note:', v.noteHead, v.noteBody);
  console.log('  cells:', v.weeks.flatMap(w => w.days).filter(x => x.real).map(x => x.n + (x.sub ? '[' + x.sub + ']' : '') + (x.sel === 'true' ? '*' : '')).join(' '));
  if (missing.length) console.log('  MISSING:', [...new Set(missing)].join(', '));
}
