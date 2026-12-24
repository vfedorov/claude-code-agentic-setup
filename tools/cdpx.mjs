// CDP helper for driving web forms from an agent. TAB=<substring of tab url> (default: first page tab), CDP_PORT (default 9222).
//   tabs                      - list page tabs (id | url | title)
//   eval "<js>"               - evaluate, print result (awaits promises)
//   text                      - innerText of <main> or body (first 20k chars)
//   fields                    - visible inputs/textareas/selects with name/id/label/required
//   goto <url> [ms]           - navigate in this tab, wait (default 4000)
//   shot <file.png>           - screenshot
//   click <x> <y>             - real mouse click
//   clicktext "<text>"        - real mouse click on the last visible button/a/label with exact text
//   type "<text>"             - Input.insertText into focused element
//   keys "<text>"             - real key events per char (for autocompletes that ignore insertText)
//   key <Enter|Tab|Escape|Backspace|ArrowDown|ArrowUp>
//   fill "<labelStart>" "<value>" - focus field by label, clear, insert text, blur
//   upload "<css>" <file...>  - DOM.setFileInputFiles via objectId (works for id-only inputs)
//   activate                  - bring tab to front (needed before mouse clicks)
//   newwin [url]              - open a NEW Chrome window (one per agent), prints its tab id; then use TAB=<id>
//   TAB=<exact tab id> is matched first, so each agent can pin its own tab
const PORT = process.env.CDP_PORT || 9222, M = process.env.TAB || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const all = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).filter(t => t.type === 'page');
const [cmd, ...a] = process.argv.slice(2);
if (cmd === 'newwin') {
  const v = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
  const b = new WebSocket(v.webSocketDebuggerUrl); await new Promise((r, j) => { b.onopen = r; b.onerror = j; });
  const r = await new Promise(res => { b.onmessage = e => { const m = JSON.parse(e.data); if (m.id === 1) res(m); }; b.send(JSON.stringify({ id: 1, method: 'Target.createTarget', params: { url: a[0] || 'about:blank', newWindow: true } })); });
  b.close(); if (r.error) { console.error(JSON.stringify(r.error)); process.exit(1); }
  console.log(r.result.targetId); process.exit(0);
}
if (cmd === 'tabs') { for (const t of all) console.log(t.id, '|', t.url.slice(0, 120), '|', t.title.slice(0, 60)); process.exit(0); }
const tab = all.find(t => t.id === M) || all.find(t => t.url.includes(M) || t.title.includes(M));
if (!tab) { console.error('tab not found: ' + M); process.exit(1); }
if (cmd === 'activate') { await fetch(`http://127.0.0.1:${PORT}/json/activate/${tab.id}`); console.log('activated'); process.exit(0); }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0;
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; const on = e => { const m = JSON.parse(e.data); if (m.id === id) { ws.removeEventListener('message', on); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } }; ws.addEventListener('message', on); ws.send(JSON.stringify({ id, method, params })); });
const ev = async js => { const r = await send('Runtime.evaluate', { expression: js, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const mouse = async (x, y) => { for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); };
const VK = { Enter: 13, Tab: 9, Escape: 27, Backspace: 8, ArrowDown: 40, ArrowUp: 38 };
const key = async k => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k, windowsVirtualKeyCode: VK[k] }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: VK[k] }); };
const out = v => console.log(typeof v === 'string' ? v : JSON.stringify(v, null, 1));
try {
  if (cmd === 'eval') out(await ev(a[0]));
  else if (cmd === 'text') out(await ev(`(document.querySelector('main')||document.body).innerText.slice(0,20000)`));
  else if (cmd === 'fields') out(await ev(`[...document.querySelectorAll('input,textarea,select')].filter(e=>e.type!=='hidden'&&(e.offsetParent||e.type==='file')).map(e=>{const l=(e.id&&document.querySelector('label[for="'+CSS.escape(e.id)+'"]'))||e.closest('label')||e.closest('div')?.querySelector('label');return [e.tagName.toLowerCase()+':'+(e.type||''),e.name||'',e.id||'',(l?l.innerText.trim().slice(0,70):e.placeholder||''),e.required?'REQ':'',(e.value||'').slice(0,30)].join(' | ')})`));
  else if (cmd === 'goto') { await send('Page.navigate', { url: a[0] }); await sleep(+a[1] || 4000); console.log('nav'); }
  else if (cmd === 'shot') { const r = await send('Page.captureScreenshot', { format: 'png' }); (await import('node:fs')).writeFileSync(a[0], Buffer.from(r.data, 'base64')); console.log('saved', a[0]); }
  else if (cmd === 'click') { await mouse(+a[0], +a[1]); console.log('clicked'); }
  else if (cmd === 'clicktext') {
    const r = await ev(`(()=>{const t=${JSON.stringify(a[0])};const els=[...document.querySelectorAll('button,a,[role=button],label,[role=option]')].filter(e=>e.innerText&&e.innerText.trim()===t&&e.getBoundingClientRect().width>0);const e=els.pop();if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
    if (!r) { console.log('notfound'); process.exitCode = 2; } else { await sleep(200); await mouse(r[0], r[1]); console.log('clicked', a[0]); }
  }
  else if (cmd === 'type') { await send('Input.insertText', { text: a[0] }); console.log('typed'); }
  else if (cmd === 'keys') { for (const ch of a[0]) { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, text: ch, unmodifiedText: ch }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch }); await sleep(80); } console.log('keys'); }
  else if (cmd === 'key') { await key(a[0]); console.log('key', a[0]); }
  else if (cmd === 'fill') {
    const ok = await ev(`(()=>{const L=[...document.querySelectorAll('label')].find(x=>x.innerText.trim().startsWith(${JSON.stringify(a[0])}));if(!L)return false;const i=(L.htmlFor&&document.getElementById(L.htmlFor))||L.parentElement.querySelector('input,textarea')||L.parentElement.parentElement.querySelector('input,textarea');if(!i)return false;i.scrollIntoView({block:'center'});i.focus();i.select&&i.select();return true})()`);
    if (!ok) { console.log('nolabel', a[0]); process.exitCode = 2; }
    else { await sleep(150); await key('Backspace'); await send('Input.insertText', { text: a[1] }); await sleep(250); await ev('document.activeElement.blur()'); console.log('filled', a[0]); }
  }
  else if (cmd === 'upload') { const r = await send('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(a[0])})` }); if (!r.result.objectId) throw new Error('no element ' + a[0]); await send('DOM.getDocument'); await send('DOM.setFileInputFiles', { objectId: r.result.objectId, files: a.slice(1) }); console.log('uploaded', a.length - 1); }
  else { console.error('unknown cmd ' + cmd); process.exitCode = 1; }
} finally { ws.close(); }
