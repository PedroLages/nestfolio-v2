// runauth.js FILE [stateJSON...] — runs SignInCard's renderVals for every step (or the given {props}),
// prints the words each step shows and its actions, and lists unresolved holes (top level and loop keys).
const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
const code = src.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
global.document = { getElementById: () => null };
class DCLogic { constructor(p) { this.props = p || {}; } setState(o) { this.state = Object.assign({}, this.state, o); } }
const C = new Function('DCLogic', code + '\nreturn Component;')(DCLogic);
const markup = src.slice(src.indexOf('<x-dc>'), src.indexOf('</x-dc>'));
const loops = {}; for (const m of markup.matchAll(/<sc-for list="\{\{\s*([\w.]+)\s*\}\}" as="(\w+)"/g)) loops[m[2]] = m[1];
const holes = [...new Set([...markup.matchAll(/\{\{\s*([\w.$]+)\s*\}\}/g)].map(m => m[1]))];
const STEPS = ['entry', 'email', 'passkey', 'code', 'locked', 'makePasskey', 'phonePasskey', 'addHere', 'signedIn', 'empty', 'add', 'broker', 'consent', 'handoff', 'syncing', 'csvUpload', 'csvMap', 'csvPreview', 'awaiting', 'firstClose', 'revoked'];
const cases = process.argv.length > 3 ? process.argv.slice(3).map(JSON.parse)
  : STEPS.map(step => ({ props: { step, email: 'you@example.com' } })).concat(['wrong', 'expired', 'nopasskey', 'offline', 'invalid', 'cancelled', 'unreachable', 'phonecancelled'].map(error => ({ props: { step: 'email', error, email: 'you@example.com' } })))
  .concat([{ props: { step: 'phonePasskey', error: 'offline', email: 'you@example.com' } }, { props: { step: 'passkey', compact: true, email: 'you@example.com' } }, { props: { step: 'passkey', error: 'nopasskey', compact: true, email: 'you@example.com' } }]);
let bad = 0;
for (const ex of cases) {
  const c = new C(ex.props || {}); const v = c.renderVals();
  const miss = [];
  for (const h of holes) {
    const r = h.split('.')[0]; if (/^(true|false|\$index)$/.test(r)) continue;
    if (r in loops) { const arr = v[loops[r]]; if (arr && arr.length && arr.some(x => x[h.split('.')[1]] === undefined)) miss.push(h); }
    else if (v[r] === undefined) miss.push(h);
  }
  bad += miss.length;
  console.log(JSON.stringify(ex.props), '→', v.eyebrow, '|', v.title);
  console.log('   ', v.body);
  if (v.errOn) console.log('    error:', v.errTitle, v.errText);
  console.log('    actions:', v.acts.map(a => a.label + (a.dis === 'true' ? ' (disabled)' : '')).join(' · '), v.backOn ? '| back: ' + v.backLabel : '');
  if (v.sPreview) console.log('    preview:', v.prevRows.map(r => r.t + ' ' + r.v).join(', '), '| total', v.prevTotal);
  if (miss.length) console.log('    MISSING', miss.join(', '));
}
console.log(bad ? 'missing holes: ' + bad : 'no missing holes');
process.exit(bad ? 1 : 0);
