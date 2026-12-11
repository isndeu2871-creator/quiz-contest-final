// Playwright MCP 서버를 stdio 로 직접 호출한다 (JSON-RPC 2.0)
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const child = spawn('npx', ['-y', '@playwright/mcp@latest', '--headless', '--isolated', '--browser', 'chromium'],
  { stdio: ['pipe', 'pipe', 'pipe'], shell: true });

let err = '';
child.stderr.on('data', d => { err += d.toString(); });

let buf = '';
const pending = new Map();
child.stdout.on('data', d => {
  buf += d.toString();
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i); buf = buf.slice(i + 1);
    if (!line.trim()) continue;
    let m; try { m = JSON.parse(line); } catch { continue; }
    if (m.id !== undefined && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  }
});

let nextId = 0;
function call(method, params, ms = 120000) {
  return new Promise((res, rej) => {
    const id = ++nextId;
    const t = setTimeout(() => rej(new Error(`시간 초과: ${method}\nstderr: ${err.slice(-500)}`)), ms);
    pending.set(id, m => { clearTimeout(t); res(m); });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
}
function notify(method, params) {
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
}

const init = await call('initialize', {
  protocolVersion: '2024-11-05', capabilities: {},
  clientInfo: { name: 'quiz-contest-final', version: '1.0.0' }
});
console.log('서버:', JSON.stringify(init.result?.serverInfo));
notify('notifications/initialized', {});

const steps = JSON.parse(readFileSync(process.argv[2], 'utf8'));
if (steps === 'list') {
  const t = await call('tools/list', {});
  console.log('\n=== Playwright MCP 가 주는 도구 ===');
  for (const x of t.result.tools) console.log('-', x.name);
} else {
  for (const s of steps) {
    const r = await call('tools/call', { name: s.name, arguments: s.arguments });
    console.log(`\n=== tools/call ${s.name} ${JSON.stringify(s.arguments).slice(0, 110)} ===`);
    const c = r.result?.content ?? r.error;
    console.log(typeof c === 'string' ? c : (Array.isArray(c) ? c.map(x => x.text ?? JSON.stringify(x)).join('\n') : JSON.stringify(c)));
  }
}
child.kill();
process.exit(0);
