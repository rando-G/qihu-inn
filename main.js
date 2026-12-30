/* 栖湖小筑 v2 — 脚本 */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const store = {
  get(k, d){ try { const v = localStorage.getItem(k); return v === null ? d : v; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem(k, v); } catch(e){} }
};
const pad = n => String(n).padStart(2, '0');
const now = () => new Date();
const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const clamp = v => Math.max(0, Math.min(1, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inView = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
const startAt = Date.now();

/* ---------- 持久状态 ---------- */
const visits = +store.get('qh_visits', 0) + 1;
store.set('qh_visits', visits);
let guestName = store.get('qh_name', '');
let checkedIn = store.get('qh_checkedin', '') === '1';
let booked = false;
let chatCount = 0;

/* ---------- 加载页（最先执行，保证一定会消失） ---------- */
(function loader(){
  const steps = visits > 1
    ? ['正在烧开水……', '正在铺床……', '正在找您上次的房间……', '房间一直留着。']
    : ['正在烧开水……', '正在铺床……', '正在清点人数……', '正在为您准备房间……'];
  let i = 0;
  const tick = setInterval(() => {
    i++;
    $('#loader-bar').style.width = Math.min(100, i * 26) + '%';
    if (i < steps.length) $('#loader-txt').textContent = steps[i];
    if (i >= steps.length) { clearInterval(tick); setTimeout(() => $('#loader').classList.add('done'), 350); }
  }, 420);
  setTimeout(() => $('#loader').classList.add('done'), 4000); // 兜底
})();

/* ---------- SVG 素材 ---------- */
function figure(x, y, s, op){
  return `<g transform="translate(${x},${y}) scale(${s})" opacity="${op ?? .9}">
    <ellipse cx="0" cy="-58" rx="6" ry="7.5" fill="#0a0a0a"/>
    <path d="M-7,-50 Q0,-53 7,-50 L9,-14 L5,0 L-5,0 L-9,-14 Z" fill="#0a0a0a"/>
    <path d="M-7,-48 L-11,-12 M7,-48 L11,-12" stroke="#0a0a0a" stroke-width="2.4" stroke-linecap="round"/>
  </g>`;
}
function lake(o){
  const id = o.id;
  const sky = o.sky || ['#f3d7b6', '#c9d6dc'];
  const water = o.water || ['#9fb6bd', '#5e7d86'];
  return `<svg viewBox="0 0 400 260" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="${o.par || 'xMidYMid meet'}">
    <defs>
      <linearGradient id="s${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
      <linearGradient id="w${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${water[0]}"/><stop offset="1" stop-color="${water[1]}"/></linearGradient>
      <linearGradient id="f${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#e8eef0" stop-opacity="${o.fog}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    </defs>
    <rect width="400" height="260" fill="url(#s${id})"/>
    ${o.sun ? `<circle cx="${o.sun[0]}" cy="${o.sun[1]}" r="18" fill="#fbead0" opacity=".8"/>` : ''}
    <polygon points="0,150 60,95 110,130 170,80 240,140 300,100 360,135 400,115 400,160 0,160" fill="${o.mtn || '#7f8f8a'}" opacity=".75"/>
    <polygon points="0,158 80,128 150,150 230,122 320,152 400,138 400,162 0,162" fill="${o.mtn2 || '#5f716c'}"/>
    <rect y="158" width="400" height="102" fill="url(#w${id})"/>
    <g stroke="#fff" stroke-opacity=".25"><line x1="40" y1="180" x2="90" y2="180"/><line x1="160" y1="200" x2="230" y2="200"/><line x1="70" y1="230" x2="130" y2="230"/></g>
    <polygon points="250,260 290,206 318,206 330,260" fill="${o.dock || '#5b4636'}"/>
    <g stroke="#3a2a1f" stroke-width="2"><line x1="290" y1="206" x2="290" y2="222"/><line x1="318" y1="206" x2="318" y2="222"/></g>
    ${o.fig || ''}
    <rect y="110" width="400" height="120" fill="url(#f${id})"/>
    ${o.extra || ''}
  </svg>`;
}
function windowScene(id, wide){
  const W = wide ? 800 : 400, H = wide ? 300 : 260, dx = (W - 400) / 2, dy = (H - 260) / 2;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="wg${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f6d72"/><stop offset="1" stop-color="#22292c"/></linearGradient>
      <radialGradient id="hd${id}"><stop offset="0" stop-color="#cfd8da" stop-opacity=".35"/><stop offset="1" stop-color="#cfd8da" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="#0b0a0a"/>
    <g transform="translate(${dx},${dy})">
      <rect x="95" y="25" width="210" height="210" fill="url(#wg${id})"/>
      <ellipse cx="200" cy="118" rx="44" ry="56" fill="#050505"/>
      <path d="M120,235 Q130,175 200,168 Q270,175 280,235 Z" fill="#050505"/>
      <g class="blink"><ellipse cx="184" cy="112" rx="3.2" ry="2.2" fill="#e6dfcf" opacity=".85"/><ellipse cx="216" cy="112" rx="3.2" ry="2.2" fill="#e6dfcf" opacity=".85"/></g>
      <g fill="url(#hd${id})"><ellipse cx="130" cy="150" rx="14" ry="18"/><ellipse cx="270" cy="140" rx="14" ry="18"/><ellipse cx="150" cy="70" rx="12" ry="16"/><ellipse cx="255" cy="205" rx="12" ry="15"/><ellipse cx="232" cy="60" rx="11" ry="15"/></g>
      <g stroke="#1b1512" stroke-width="9"><line x1="200" y1="25" x2="200" y2="235"/><line x1="95" y1="130" x2="305" y2="130"/></g>
      <rect x="95" y="25" width="210" height="210" fill="none" stroke="#1b1512" stroke-width="12"/>
      <rect x="80" y="235" width="240" height="10" fill="#1b1512"/>
    </g>
    <path d="M0,0 L${dx + 60},0 Q${dx + 80},${H / 2} ${dx + 55},${H} L0,${H} Z M${W},0 L${W - dx - 60},0 Q${W - dx - 80},${H / 2} ${W - dx - 55},${H} L${W},${H} Z" fill="#2a1d1a"/>
  </svg>`;
}
function corridorScene(){
  return `<svg viewBox="0 0 400 260" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="cl"><stop offset="0" stop-color="#f3e3c0" stop-opacity=".55"/><stop offset="1" stop-color="#f3e3c0" stop-opacity="0"/></radialGradient>
      <radialGradient id="cf" cx=".3" cy=".6" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="400" height="260" fill="#1a1715"/>
    <polygon points="0,0 400,0 250,90 150,90" fill="#141110"/>
    <polygon points="0,260 400,260 250,170 150,170" fill="#2d2620"/>
    <polygon points="0,0 150,90 150,170 0,260" fill="#3a322b"/>
    <polygon points="400,0 250,90 250,170 400,260" fill="#342d27"/>
    <rect x="150" y="90" width="100" height="80" fill="#262019"/>
    <polygon points="38,62 92,94 92,186 38,222" fill="#4a3d31"/><circle cx="84" cy="146" r="2" fill="#a08c6c"/>
    <polygon points="362,62 308,94 308,186 362,222" fill="#45392e"/><circle cx="316" cy="146" r="2" fill="#a08c6c"/>
    <g stroke="#3b322a" stroke-width="1"><line x1="0" y1="260" x2="150" y2="170"/><line x1="100" y1="260" x2="175" y2="170"/><line x1="200" y1="260" x2="200" y2="170"/><line x1="300" y1="260" x2="225" y2="170"/></g>
    <rect x="180" y="106" width="40" height="64" fill="#030202"/>
    <polygon points="220,106 233,101 233,176 220,170" fill="#5a4636"/>
    ${figure(200, 170, .74, .96)}
    <text x="200" y="101" text-anchor="middle" font-size="7" fill="#a89a8a" font-family="serif">4</text>
    <ellipse cx="200" cy="44" rx="50" ry="22" fill="url(#cl)"/><rect x="194" y="40" width="12" height="4" fill="#d8c8a6"/>
    <rect width="400" height="260" fill="url(#cf)"/>
  </svg>`;
}
function atticScene(){
  return `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <rect width="400" height="260" fill="#e8d6b8"/>
    <polygon points="0,0 200,0 0,120" fill="#c9b08a"/><polygon points="400,0 200,0 400,120" fill="#c9b08a"/>
    <g stroke="#b2976f" stroke-width="3"><line x1="0" y1="120" x2="200" y2="0"/><line x1="400" y1="120" x2="200" y2="0"/></g>
    <polygon points="200,40 250,110 150,110" fill="#a9bec2"/><rect x="150" y="110" width="100" height="6" fill="#8a6c4c"/>
    <polygon points="160,110 200,80 240,110" fill="#7f8f8a" opacity=".6"/>
    <rect x="40" y="130" width="130" height="16" fill="#8a6c4c"/><rect x="40" y="196" width="130" height="16" fill="#8a6c4c"/>
    <rect x="44" y="120" width="122" height="12" rx="4" fill="#f4ede0"/><rect x="44" y="186" width="122" height="12" rx="4" fill="#f4ede0"/>
    <rect x="36" y="110" width="8" height="120" fill="#7a5c3e"/><rect x="166" y="110" width="8" height="120" fill="#7a5c3e"/>
    <g stroke="#7a5c3e" stroke-width="3"><line x1="180" y1="130" x2="180" y2="230"/><line x1="200" y1="130" x2="200" y2="230"/><line x1="180" y1="150" x2="200" y2="150"/><line x1="180" y1="175" x2="200" y2="175"/><line x1="180" y1="200" x2="200" y2="200"/></g>
    <g stroke="#55433a" stroke-width="1.6" fill="none" opacity=".75" transform="translate(270,140)">
      <circle cx="0" cy="0" r="6"/><line x1="0" y1="6" x2="0" y2="26"/><line x1="0" y1="26" x2="-6" y2="38"/><line x1="0" y1="26" x2="6" y2="38"/><line x1="-8" y1="14" x2="8" y2="14"/>
      <circle cx="26" cy="4" r="5"/><line x1="26" y1="9" x2="26" y2="26"/><line x1="26" y1="26" x2="21" y2="36"/><line x1="26" y1="26" x2="31" y2="36"/><line x1="19" y1="15" x2="33" y2="15"/>
      <g stroke="#3a6f86"><circle cx="54" cy="4" r="5"/><line x1="54" y1="9" x2="54" y2="26"/><path d="M48,15 L60,15 M54,26 L49,36 M54,26 L59,36"/><path d="M50,30 q4,6 8,0" stroke-width="1"/></g>
    </g>
    <g fill="#5d7b86" opacity=".35"><ellipse cx="250" cy="236" rx="5" ry="8"/><ellipse cx="268" cy="248" rx="5" ry="8"/></g>
  </svg>`;
}
function portraitScene(){
  return `<svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="pbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dcc9a8"/><stop offset="1" stop-color="#a88f6c"/></linearGradient>
      <radialGradient id="pvg" r=".75"><stop offset=".55" stop-color="#3c2814" stop-opacity="0"/><stop offset="1" stop-color="#3c2814" stop-opacity=".6"/></radialGradient>
    </defs>
    <rect width="300" height="400" fill="url(#pbg)"/>
    <rect x="30" y="60" width="96" height="250" fill="#8c7656" opacity=".45"/>
    <rect x="38" y="68" width="80" height="242" fill="#5a4936" opacity=".5"/>
    <g id="portrait-ghost" opacity="0" style="transition:opacity 1.5s">${figure(84, 312, 2.7, .85)}</g>
    <ellipse cx="170" cy="96" rx="19" ry="17" fill="#2b2118"/>
    <ellipse cx="170" cy="152" rx="47" ry="54" fill="#2b2118"/>
    <ellipse cx="170" cy="168" rx="36" ry="44" fill="#cdb08a"/>
    <path d="M150,162 q7,4 13,0 M177,162 q7,4 13,0" stroke="#4a3828" stroke-width="2" fill="none"/>
    <path d="M158,192 q12,8 24,0" stroke="#6a4a36" stroke-width="2" fill="none"/>
    <path d="M70,400 Q82,250 170,236 Q258,250 270,400 Z" fill="#5b4a3a"/>
    <path d="M148,238 L170,268 L192,238" fill="none" stroke="#e8dcc6" stroke-width="5"/>
    <rect width="300" height="400" fill="url(#pvg)"/>
    <g stroke="#f4ead6" stroke-opacity=".25"><line x1="60" y1="0" x2="64" y2="400"/><line x1="230" y1="40" x2="226" y2="250"/></g>
  </svg>`;
}
function mapScene(){
  return `<svg viewBox="0 0 520 340" xmlns="http://www.w3.org/2000/svg" font-family="serif">
    <g style="stroke:var(--line);fill:none">
      <path d="M20,40 C60,20 110,30 140,60 C160,80 120,110 80,100 C40,92 10,70 20,40Z"/>
      <path d="M35,48 C65,34 100,42 120,62 C130,76 105,92 78,86 C50,80 28,66 35,48Z"/>
      <path d="M52,56 C72,48 94,54 104,64 C108,72 92,80 78,76 C62,72 46,66 52,56Z"/>
    </g>
    <path d="M300,58 C380,38 470,80 470,160 C475,240 400,300 320,292 C250,286 232,222 240,160 C245,110 252,68 300,58Z" style="fill:rgba(111,127,106,.22);stroke:var(--accent2)" stroke-width="1.5"/>
    <g style="stroke:var(--accent2)" stroke-opacity=".35" fill="none"><path d="M300,110 q20,-6 40,0 t40,0"/><path d="M290,200 q20,-6 40,0 t40,0"/><path d="M330,250 q20,-6 40,0"/></g>
    <text x="370" y="150" text-anchor="middle" font-size="22" letter-spacing="8" style="fill:var(--accent2)" opacity=".8">雾湖</text>
    <path d="M10,300 C80,282 92,222 150,210 C190,202 196,140 204,112" style="stroke:var(--muted)" stroke-width="3" fill="none"/>
    <path d="M204,112 C222,132 226,160 232,188" style="stroke:var(--muted)" stroke-width="1.6" stroke-dasharray="2 5" fill="none"/>
    <path id="map-route" d="M10,300 C80,282 92,222 150,210 C190,202 196,140 204,112 C222,132 226,160 232,188" fill="none" stroke="none"/>
    <path id="map-exit" d="M232,188 C226,236 256,268 304,290" style="stroke:var(--red)" stroke-width="1.6" stroke-dasharray="6 5" fill="none" opacity="0"/>
    <text id="map-exit-t" x="262" y="262" font-size="11" style="fill:var(--red)" opacity="0">离开 →</text>
    <g transform="translate(110,250)" font-size="10" style="fill:var(--muted)"><text>▲ 最后 8 公里无信号</text></g>
    <text x="14" y="292" font-size="11" style="fill:var(--muted)">城区 ←</text>
    <circle cx="204" cy="112" r="4" style="fill:var(--card);stroke:var(--muted)" stroke-width="1.5"/>
    <text x="150" y="102" font-size="11" style="fill:var(--muted)">K13 终点站</text>
    <g transform="translate(232,188)">
      <path d="M-9,0 L-9,-10 L0,-18 L9,-10 L9,0 Z" style="fill:var(--accent)"/>
      <rect x="-3" y="-7" width="6" height="7" style="fill:var(--card)"/>
      <text x="-14" y="16" font-size="12" text-anchor="end" style="fill:var(--fg)">栖湖小筑 · 13 号</text>
    </g>
    <g transform="translate(372,196)" style="fill:var(--muted)">
      <path d="M-10,0 L10,0 L6,5 L-6,5 Z"/>
      <text id="map-he" x="0" y="22" font-size="10" text-anchor="middle" opacity="0" style="fill:var(--red)">他在这里</text>
    </g>
    <g transform="translate(480,46)" style="stroke:var(--muted);fill:none" font-size="10">
      <circle r="16"/><path d="M0,-14 L4,0 L0,14 L-4,0 Z" style="fill:var(--muted)"/><text y="-20" text-anchor="middle" style="fill:var(--muted);stroke:none">N</text>
    </g>
    <g transform="translate(20,326)" font-size="9" style="fill:var(--faint)"><rect width="60" height="3" style="fill:var(--muted)"/><text x="66" y="4">2 km</text></g>
    <g id="map-you" transform="translate(10,300)">
      <circle r="11" fill="none" stroke="#a33" stroke-opacity=".45"/>
      <circle r="4.5" fill="#a33"/>
      <text y="-15" text-anchor="middle" font-size="11" fill="#a33">你</text>
    </g>
  </svg>`;
}

/* ---------- 渲染图片 ---------- */
const heroFig = `<g id="hero-fig" style="opacity:${checkedIn ? 1 : 0};transition:opacity 4s">${figure(304, 208, .75, 1)}</g>`;
$('#hero-photo').innerHTML = lake({ id: 'h', fog: .35, sun: [90, 70], fig: heroFig });
$('#portrait').innerHTML = portraitScene();
$('#rp1').innerHTML = lake({ id: 'r1', fog: .15, par: 'xMidYMid slice', sky: ['#f6dcb8', '#e9d2ad'], sun: [300, 60] });
$('#rp2').innerHTML = lake({ id: 'r2', fog: .3, par: 'xMidYMid slice',
  extra: `<g fill="#5b4636"><rect y="196" width="400" height="6"/>${Array.from({ length: 14 }, (_, i) => `<rect x="${i * 30 + 6}" y="200" width="5" height="60"/>`).join('')}</g>` });
$('#rp3').innerHTML = atticScene();
$('#rp4').innerHTML = lake({ id: 'r4', fog: .6, par: 'xMidYMid slice', sky: ['#bfc6c6', '#9aa6a8'], water: ['#7d8f93', '#3e5056'],
  extra: `<g><polygon points="196,214 236,186 276,214" fill="#3a2e26"/><rect x="202" y="212" width="68" height="40" fill="#4a3c31"/>
    <rect x="226" y="222" width="20" height="16" fill="#1a1512"/>${figure(236, 238, .2, .9)}</g>` });
$('#ph1').innerHTML = lake({ id: 1, fog: .25, sun: [320, 64], fig: figure(96, 150, .22, .7) });
$('#ph2').innerHTML = lake({ id: 2, fog: .75, sky: ['#cfd8da', '#aab8bc'], water: ['#8ea2a7', '#4f656b'], fig: figure(190, 205, .55, .85) });
$('#ph3').innerHTML = lake({ id: 3, fog: .4, sky: ['#3d3540', '#6d6470'], water: ['#3f4c52', '#1c2427'], mtn: '#2e3532', mtn2: '#1f2523', dock: '#2a2019', fig: figure(304, 236, 1.25, 1) });
$('#ph4').innerHTML = corridorScene();
$('#ph5').innerHTML = windowScene('5', true);
$('#map-svg').innerHTML = mapScene();

/* ---------- 动态文字 ---------- */
const NOTICES = [
  '冬季特惠：连住三晚，第四晚免费',
  '码头小船可免费借用，船桨请放回原位',
  '近期湖上雾大，夜间请勿独自前往码头',
  '早餐 7:30 – 9:00，按入住人数准备',
  '4 号房维修中，暂停开放',
  '寻人：林女士之子，六岁，最后出现在码头 · 如有线索，请不要回来',
  'K13 路末班车 17:30，返程无车',
];
$('#notice-track').innerHTML = [...NOTICES, ...NOTICES].map(t => `<span>${t}</span>`).join('');
$$('.today').forEach(el => el.textContent = ymd(now()));
const stampTime = () => $('#ph5-time').textContent = ymd(now()) + ' ' + hm(now());
stampTime(); setInterval(stampTime, 30000);

/* 日历：只有今天，已为您预留 */
(function calendar(){
  const d = now(), y = d.getFullYear(), m = d.getMonth(), today = d.getDate();
  $('#cal-title').textContent = `${y} 年 ${m + 1} 月`;
  const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
  let html = '日一二三四五六'.split('').map(c => `<span class="h">${c}</span>`).join('');
  for (let i = 0; i < first; i++) html += '<span></span>';
  for (let i = 1; i <= days; i++) html += i === today ? `<span class="x" title="已为您预留">${i}</span>` : `<span class="full">${i}</span>`;
  $('#cal-grid').innerHTML = html;
})();
const fDate = $('#f-date');
fDate.value = fDate.min = fDate.max = ymd(now());
fDate.addEventListener('change', () => { fDate.value = ymd(now()); });

function reserveRoom4(){
  const r = $('#room4');
  if (r.classList.contains('reserved')) return;
  r.classList.remove('closed'); r.classList.add('reserved');
  $('#room4-desc').textContent = '已为' + (guestName || '您') + '预留 · 窗户已擦干净';
  $('#room4-price').textContent = '¥0';
  $('#room4-left').textContent = checkedIn ? '您已入住' : '无需退房';
}
function addOwnReview(){
  if ($('#own-review')) return;
  const div = document.createElement('div');
  div.className = 'review new in'; div.id = 'own-review';
  const n = esc(guestName || '新住客');
  div.innerHTML = `<div class="who"><div class="av" style="background:#3a1414">${esc((guestName || '新')[0])}</div><div><b>${n}</b><small>${ymd(now())} · 仍在入住</small></div><span class="stars">★★★★★</span></div>
    我还在这里。窗外的那个人每天都来，今天它终于进屋了。早饭很好吃。我不想走了。
    <div class="reply"><b>陈阿姨回复：</b>不走就好。房间一直给你留着。</div>`;
  $('#review-list').prepend(div);
  $('#review-count').textContent = '10';
}
function markLost(){
  const el = $('#lost-you');
  if (el.dataset.done) return; el.dataset.done = '1';
  const ua = navigator.userAgent;
  const thing = /iPhone|Android.+Mobile/.test(ua) ? '一部手机（屏幕还亮着）' : /iPad|Android/.test(ua) ? '一台平板（屏幕还亮着）' : '一台电脑（屏幕还亮着）';
  el.innerHTML = `<span class="n">No.0452</span><b>${thing}</b><small>拾于本页 · ${ymd(now())}<br>失主${guestName ? '「' + esc(guestName) + '」' : ''}还坐在前面，没发现自己已经丢了</small>`;
}

if (visits > 1 || checkedIn) {
  $('#hero-title').innerHTML = '你<span>回来了。</span>';
  $('#hero-sub').textContent = (guestName ? guestName + '，' : '') + '欢迎回来。您上次没有退房，房间一直给您留着。窗户也擦干净了。';
  $('#return-rate').textContent = '100%';
  $('#return-rate').title = '包括您';
}
if (checkedIn) { reserveRoom4(); addOwnReview(); markLost(); $('#tl-now').innerHTML = '<b>今天</b>你还在。'; }

/* ---------- 进场动画 ---------- */
const revealIO = new IntersectionObserver(es => es.forEach(en => {
  if (en.isIntersecting) { en.target.classList.add('in'); revealIO.unobserve(en.target); }
}), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
$$('.reveal').forEach(el => revealIO.observe(el));

/* ---------- 随滚动腐坏 ---------- */
const PAL = {
  bg:     [[245,238,226],[9,8,9]],
  bg2:    [[239,229,212],[22,17,17]],
  fg:     [[51,41,31],[198,188,178]],
  card:   [[255,250,241],[19,16,16]],
  muted:  [[138,122,104],[118,100,96]],
  faint:  [[185,171,152],[78,66,64]],
  accent: [[169,90,51],[130,20,20]],
  accent2:[[111,127,106],[70,84,80]],
};
const mix = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')';
const root = document.documentElement.style;
let T = 0, P = 0, reserveArmed = false, flashed = false, ticking = false;
let mapRoute = null, mapLen = 0;

function update(){
  ticking = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  P = max > 0 ? clamp(scrollY / max) : 0;
  T = Math.pow(clamp((P - .18) / .6), 1.35);            // 前 18% 完全正常
  for (const k in PAL) root.setProperty('--' + k, mix(PAL[k][0], PAL[k][1], T));
  root.setProperty('--line', T > .5 ? `rgba(200,190,180,${(.1 + T * .05).toFixed(3)})` : `rgba(51,41,31,${(.13 - T * .06).toFixed(3)})`);
  $('#vignette').style.opacity = (T * .95).toFixed(3);
  $('#grain').style.opacity = (T * T * .35).toFixed(3);
  $('#fog').style.opacity = (clamp(T * 1.6) * .8).toFixed(3);
  $('#waterline').style.width = (P * 100).toFixed(2) + '%';

  // 在线人数
  $('#online').textContent = P < .35 ? '1 人' : P < .7 ? '2 人' : '2 人 · 其中一位离你很近';
  $('#online-dot').style.background = P < .7 ? '#5aa55a' : '#a11';

  // 能见度、印章
  const vis = 3.2 * (1 - T);
  $('#vis').textContent = vis > .1 ? vis.toFixed(1) + ' km' : '0 m';
  if (T > .7 && !$('#stamp').dataset.alt) { $('#stamp').dataset.alt = '1'; $('#stamp').innerHTML = '不止<br>二十年<br>· 留下 ·'; }

  // 合照里多出来的人
  const ghost = $('#portrait-ghost');
  if (ghost) ghost.setAttribute('opacity', (clamp((T - .3) * 1.6) * .8).toFixed(2));
  if (T > .45) $('#portrait-cap').textContent = '陈阿姨 · 摄于 2006 年开业那天 · 站在她身后的不是先生';

  // 地图：“你”在靠近
  if (!mapRoute) { mapRoute = $('#map-route'); mapLen = mapRoute ? mapRoute.getTotalLength() : 0; }
  if (mapRoute) {
    const pt = mapRoute.getPointAtLength(mapLen * clamp((P - .05) / .75));
    $('#map-you').setAttribute('transform', `translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)})`);
    const e = clamp((T - .55) * 2.5).toFixed(2);
    $('#map-exit').setAttribute('opacity', e); $('#map-exit-t').setAttribute('opacity', e);
    $('#map-he').setAttribute('opacity', clamp((T - .4) * 2).toFixed(2));
  }
  $('#route-leave').textContent = checkedIn || booked ? '您已到达。' : T > .6 ? '暂无路线。也不需要了。' : '暂无路线。';

  // 看过照片后，4 号房在你看不见的时候悄悄变了；首页码头上也多了一个人
  if ($('#ph5').getBoundingClientRect().top < innerHeight * .6) { reserveArmed = true; markLost(); }
  if (reserveArmed) {
    if (!$('#room4').classList.contains('reserved') && !inView($('#room4'))) reserveRoom4();
    const hf = $('#hero-fig');
    if (hf && hf.style.opacity !== '1' && !inView($('#hero-photo'))) hf.style.opacity = '1';
  }

  // 结尾
  const endTop = $('#ending').getBoundingClientRect().top;
  if (!flashed && endTop < innerHeight * .3) { flashed = true; subliminal(); }
  $('#eyes').style.opacity = endTop < innerHeight * .2 ? 1 : 0;
  // 手机上结尾在屏幕里时，连收起的聊天条也退到屏幕外，不挡最后几句（正在打字时除外）
  const ch = $('#chat');
  ch.classList.toggle('gone', innerWidth <= 600 && endTop < innerHeight * .9 && document.activeElement !== $('#chat-in'));
}
const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { mapRoute = null; onScroll(); });
update();

/* ---------- 胶片噪点 ---------- */
const cv = $('#grain'), cx = cv.getContext('2d');
const grainTiles = Array.from({ length: 4 }, () => {   // 预生成 4 张细噪点贴图，循环平铺
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), im = g.createImageData(128, 128), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  g.putImageData(im, 0, 0);
  return cx.createPattern(c, 'repeat');
});
const sizeGrain = () => { cv.width = Math.ceil(innerWidth / 1.5); cv.height = Math.ceil(innerHeight / 1.5); };
sizeGrain(); addEventListener('resize', sizeGrain);
let grainI = 0;
setInterval(() => {
  if (T < .05) return;
  const ox = Math.random() * 128 | 0, oy = Math.random() * 128 | 0;
  cx.setTransform(1, 0, 0, 1, -ox, -oy);
  cx.fillStyle = grainTiles[grainI = (grainI + 1) % 4];
  cx.fillRect(ox, oy, cv.width, cv.height);
}, 80);

/* ---------- 文字闪变 ---------- */
setInterval(() => {
  if (T < .3 || Math.random() > T) return;
  const els = $$('[data-alt]').filter(el => el.id !== 'stamp' && inView(el) && !el.classList.contains('glitch'));
  if (!els.length) return;
  const el = els[Math.floor(Math.random() * els.length)];
  const orig = el.innerHTML;
  el.innerHTML = el.dataset.alt; el.classList.add('glitch');
  setTimeout(() => { el.innerHTML = orig; el.classList.remove('glitch'); }, 140 + Math.random() * 140);
}, 1700);

/* ---------- 标签页标题 ---------- */
const baseTitle = document.title;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) document.title = T > .4 ? '……你去哪了？' : '别走，房间还空着';
  else if (T > .4) { document.title = '我看到你回来了'; setTimeout(() => document.title = baseTitle, 2500); }
  else document.title = baseTitle;
});

/* ---------- 一闪而过 ---------- */
function subliminal(){
  const f = $('#flash');
  f.innerHTML = windowScene('f', false);
  f.style.opacity = .55;
  setTimeout(() => { f.style.opacity = 0; f.innerHTML = ''; }, 70);
}

/* ---------- 眼睛跟着鼠标 ---------- */
let lastMove = Date.now();
const isNarrow = () => innerWidth <= 600;
function lookAt(x, y){
  if ($('#eyes').style.opacity !== '1') return;
  const k = isNarrow() ? 7 : 9;
  $$('.eye').forEach(eye => {
    const r = eye.getBoundingClientRect();
    const a = Math.atan2(y - (r.top + r.height / 2), x - (r.left + r.width / 2));
    eye.style.setProperty('--ex', (Math.cos(a) * k).toFixed(1) + 'px');
    eye.style.setProperty('--ey', (Math.sin(a) * 3).toFixed(1) + 'px');
  });
}
addEventListener('mousemove', e => { lastMove = Date.now(); lookAt(e.clientX, e.clientY); });
/* 手机上没有鼠标：眼睛盯着你的手指；手指离开后，转回来看屏幕外的你 */
const onTouch = e => { lastMove = Date.now(); const t = e.touches[0]; if (t) lookAt(t.clientX, t.clientY); };
addEventListener('touchstart', onTouch, { passive: true });
addEventListener('touchmove', onTouch, { passive: true });
addEventListener('touchend', () => setTimeout(() => lookAt(innerWidth / 2, innerHeight * 1.4), 700), { passive: true });

/* ---------- 在线客服 · 陈阿姨 ---------- */
const chatEl = $('#chat'), chatBody = $('#chat-body'), chatIn = $('#chat-in');
let chatQ = Promise.resolve();
function addMsg(text, cls){
  const d = document.createElement('div');
  d.className = 'msg' + (cls ? ' ' + cls : '');
  d.textContent = text;
  chatBody.appendChild(d);
  chatBody.scrollTop = chatBody.scrollHeight;
  return d;
}
let openedAt = 0, openedY = 0, unread = '';
function openChat(){
  chatEl.classList.add('on'); chatEl.classList.remove('min'); $('#chat-x').textContent = '收起';
  openedAt = Date.now(); openedY = scrollY; unread = '';
}
function minChat(){ chatEl.classList.add('min'); $('#chat-x').textContent = '展开'; }
const isMin = () => chatEl.classList.contains('min');
const typing = () => document.activeElement === chatIn;
/* 结尾在屏幕上时，手机上不许聊天窗挡字 */
const endingOnScreen = () => $('#ending').getBoundingClientRect().top < innerHeight;
/* 收起状态下，标题栏直接显示最新一条消息，像通知一样 */
function notify(text){
  unread = text.length > 13 ? text.slice(0, 13) + '…' : text;
  $('#chat-status').textContent = '新消息：' + unread;
}
/* 手机屏幕小：她强行弹出来说完话后，过一会儿自己缩回去（你没在打字的话） */
let autoMinT = 0;
function autoMin(){
  if (!isNarrow()) return;
  clearTimeout(autoMinT);
  autoMinT = setTimeout(() => { if (!typing() && !isMin()) minChat(); }, 4500);
}
/* 手机上往下滑就收起，读者继续往下读时不会被挡住 */
addEventListener('scroll', () => {
  if (!isNarrow() || isMin() || typing()) return;
  if (Date.now() - openedAt > 1500 && Math.abs(scrollY - openedY) > 160) { clearTimeout(autoMinT); minChat(); }
}, { passive: true });
function say(text, cls, force){
  chatQ = chatQ.then(() => new Promise(res => {
    chatEl.classList.add('on');
    if (force && !(isNarrow() && endingOnScreen())) openChat();
    const t = addMsg('·  ·  ·', 'typing');
    setTimeout(() => {
      t.remove(); addMsg(text, cls);
      if (isMin()) notify(text); else autoMin();
      res();
    }, 600 + Math.min(2200, text.length * 55));
  }));
}
function setStatus(){
  if (unread && isMin()) { $('#chat-status').textContent = '新消息：' + unread; return; }
  $('#chat-status').textContent = T > .85 ? '在你身后' : T > .6 ? '在线 · 就在附近' : '在线 · 通常几秒内回复';
}
$('#chat-head').addEventListener('click', () => {
  if (chatEl.classList.contains('min')) { clearTimeout(autoMinT); openChat(); setStatus(); return; }
  if (T > .6) {                                     // 后半段：她不让你关
    say('别关掉我。', 'wrong', true);
    return;
  }
  chatEl.classList.add('min'); $('#chat-x').textContent = '展开';
});
function reply(q){
  const n = guestName ? guestName + '，' : '';
  const rules = [
    [/退房|离开|回家|走了|再见|拜拜|怎么走/, ['为什么要走呢？', '退房系统暂时不支持哦。', '你走不了的。']],
    [/4\s*号|四号|维修/, ['4 号房在维修，快修好了。', '4 号房就等你了。', '它已经在里面等你了。']],
    [/先生|老板|丈夫|码头|船/, ['他在码头擦船呢。', '他不爱说话，别打扰他。', '他说他看见你了。']],
    [/几个人|几位|人数|多少人|一个人/, ['入住人数以前台清点为准哦。', '您不是一个人来的呀。', '我数过了。是两位。']],
    [/早饭|早餐|吃/, ['早饭七点半，在一楼餐厅～', '明早给您多做一份。', '那一份不是给你的。']],
    [/价格|多少钱|价钱|贵|便宜|优惠/, ['房价都写在客房页啦。', '不用钱的。', '住下就好。']],
    [/你是谁|是人|鬼|真人|机器/, ['我是陈阿姨呀。', '我一直都在这里。', '我是陈阿姨。一直都是。']],
    [/楼梯|台阶/, ['楼梯一共十三级。', '你数过了吗？', '今天是十四级。']],
    [/害怕|吓|恐怖|救命/, ['别怕，这里很安全的。', '别怕。', '她就喜欢你怕。']],
    [/你好|在吗|hi|hello|您好/i, ['您好呀，有什么可以帮您？', '在的。', '一直在。']],
  ];
  const lv = T < .3 ? 0 : T < .65 ? 1 : 2;
  for (const [re, ans] of rules) if (re.test(q)) return [n + ans[lv], lv === 2 ? 'wrong' : ''];
  if (lv === 0) return ['好的呢，我记下了～还有什么需要随时叫我。', ''];
  if (lv === 1) return [['嗯。', '湖边风大，您刚才说什么？', '您说话的声音，跟上一位客人很像。'][chatCount % 3], ''];
  return [`「${q}」——她刚才也是这么说的。`, 'wrong'];
}
function send(){
  const q = chatIn.value.trim().slice(0, 60);
  if (!q) return;
  chatIn.value = '';
  addMsg(q, 'me'); chatCount++;
  const [a, cls] = reply(q);
  say(a, cls);
  setStatus();
}
$('#chat-send').addEventListener('click', send);
chatIn.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); send(); } });

let chatShown = false;
function showChat(){
  if (chatShown) return; chatShown = true;
  chatEl.classList.add('on');
  setTimeout(() => {
    if (!isNarrow()) openChat();
    say(visits > 1 ? `${guestName ? guestName + '，' : ''}你又来了呀。上次怎么没打招呼就走了？` : '您好呀，我是陈阿姨～有什么可以帮您的，直接在这里问我就好。');
  }, 1200);
}
setTimeout(showChat, 9000);

/* 按章节触发的主动消息 */
const CUES = {
  rooms:   ['别的房间都满了。不过别担心，4 号房我给您想办法。'],
  reviews: ['评价别全信呀，有些客人爱开玩笑。'],
  gallery: ['照片好看吧？都是住客自己拍的。'],
  lost:    ['你看见她了。', 'wrong', true],
  rules:   ['须知一定要读完哦。尤其是楼梯那条。'],
  book:    ['名字要写真名哦。我们会记住的。'],
};
const cueIO = new IntersectionObserver(es => es.forEach(en => {
  if (!en.isIntersecting) return;
  const c = CUES[en.target.id];
  cueIO.unobserve(en.target);
  if (!c) return;
  showChat();
  say(c[0], c[1], c[2]);
  setStatus();
}), { threshold: .25 });
Object.keys(CUES).forEach(id => { const el = document.getElementById(id); if (el) cueIO.observe(el); });

/* 不动了？她会注意到 */
let idleSaid = false;
setInterval(() => {
  setStatus();
  if (!idleSaid && T > .5 && Date.now() - lastMove > 25000) { idleSaid = true; say('你怎么不动了？', 'wrong', true); }
}, 5000);

/* ---------- 预订表单 ---------- */
const hint = $('#f-guests').parentElement.querySelector('.hint');
$('#f-guests').addEventListener('change', e => {
  if (e.target.value === '1') {
    hint.textContent = '您确定吗？我们看到的是两位。';
    setTimeout(() => { e.target.value = '2'; hint.textContent = '已为您更正：两位。'; }, 900);
  }
});
$('#f-room').addEventListener('change', e => {
  if (e.target.selectedIndex !== 3) setTimeout(() => { e.target.selectedIndex = 3; }, 700);
});
$('#book-form').addEventListener('submit', e => {
  e.preventDefault();
  guestName = $('#f-name').value.trim().slice(0, 20);
  store.set('qh_name', guestName);
  booked = true;
  const guests = $('#f-guests').value;
  $('#book-form').innerHTML = `<div class="result">预订成功。<br>
    房间：<b>4号房 · 湖畔独立小屋</b><br>
    入住人数：${esc(guests)} 人（已核对）<br>
    入住时间：<b>现在</b><br>
    退房时间：<b>无</b><br><br>
    ${esc(guestName || '客人')}，我们等你很久了。</div>`;
  $('#room4').classList.remove('reserved');
  reserveRoom4(); markLost();
  $('#tl-now').innerHTML = '<b>今天</b>你住下了。';
  say(`${guestName ? guestName + '，' : ''}收到啦。房间收拾好了，窗户也擦干净了。`, '', true);
  update();
});

/* ---------- 结尾 ---------- */
function deviceLine(){
  const ua = navigator.userAgent;
  if (/iPhone|Android.+Mobile/.test(ua)) return '你把手机拿得很近。屏幕的光照着你的脸，在黑暗里很显眼。';
  if (/iPad|Android/.test(ua)) return '你把平板放在腿上。你的身后是什么？';
  return '你坐在电脑前，背对着房间。';
}
function timeLine(d){
  const h = d.getHours();
  if (h >= 23 || h < 5) return '这么晚了，你的房间里只有屏幕是亮的。';
  if (h < 17) return '天还亮着。这很好。天黑以后就不一样了。';
  return '天快黑了。湖上开始起雾。';
}
let endingBuilt = false;
function buildEnding(){
  if (endingBuilt) return; endingBuilt = true;
  const d = now(), sec = Math.round((Date.now() - startAt) / 1000);
  const lines = [
    `你在这个页面停留了 ${Math.floor(sec / 60)} 分 ${sec % 60} 秒。`,
    `你那边现在是 ${hm(d)}。${timeLine(d)}`,
    deviceLine(),
  ];
  if (visits > 1) lines.push(`这是你第 ${visits} 次来了。上次你也没有走。`);
  if (chatCount) lines.push(`你跟陈阿姨说了 ${chatCount} 句话。她每一句都记下了。`);
  lines.push('你往下翻的时候，一直盯着屏幕。', '一次也没有回头。', '……', '它在你翻到照片的时候就进来了。');
  const bigAt = lines.length;
  lines.push('现在，它就站在你身后。', (guestName ? esc(guestName) + '，' : '') + '你的房间准备好了。');
  const box = $('#ending-lines');
  lines.forEach((t, i) => { const p = document.createElement('p'); p.innerHTML = t; if (i === bigAt) p.className = 'big'; box.appendChild(p); });
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('show'); io.unobserve(en.target); }
  }), { threshold: .6 });
  $$('#ending-lines p, #checkout').forEach(el => io.observe(el));
}
new IntersectionObserver(es => {
  if (!es[0].isIntersecting) return;
  buildEnding();
  if (!$('#ending').dataset.cued) { $('#ending').dataset.cued = '1'; say('……', 'wrong', true); }
}, { rootMargin: '0px 0px 40% 0px' }).observe($('#ending'));

/* ---------- 敲门声（WebAudio，仅在点击后播放） ---------- */
function knocks(){
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    [0, .38, .76, 1.9].forEach(t => {
      const at = ac.currentTime + t;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(55, at + .12);
      g.gain.setValueAtTime(.9, at); g.gain.exponentialRampToValueAtTime(.001, at + .22);
      o.connect(g).connect(ac.destination); o.start(at); o.stop(at + .25);
      const buf = ac.createBuffer(1, ac.sampleRate * .06, ac.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
      const n = ac.createBufferSource(), lp = ac.createBiquadFilter(), ng = ac.createGain();
      n.buffer = buf; lp.type = 'lowpass'; lp.frequency.value = 600; ng.gain.value = .6;
      n.connect(lp).connect(ng).connect(ac.destination); n.start(at);
    });
  } catch(e) {}
}
$('#checkout').addEventListener('click', () => {
  knocks();
  const btn = $('#checkout');
  btn.disabled = true;
  btn.textContent = '退房失败：人数不符';
  document.body.classList.add('shake');
  setTimeout(() => document.body.classList.remove('shake'), 300);
  const p = document.createElement('p'); p.className = 'show big';
  p.textContent = '来时 1 人。现在 2 人。';
  $('#ending-lines').appendChild(p);
  say('退房？我们这儿不用退房的。', 'wrong', true);
  setTimeout(() => {
    const f = $('#flash'); f.style.transition = 'opacity .15s'; f.style.background = '#2a0000'; f.style.opacity = .8;
    setTimeout(() => { f.style.opacity = 0; }, 160);
  }, 1900);
  setTimeout(() => {
    checkedIn = true; store.set('qh_checkedin', '1');
    $('#room4').classList.remove('reserved');
    reserveRoom4(); addOwnReview(); markLost();
    $('#tl-now').innerHTML = '<b>今天</b>你还在。';
    $('#hero-title').innerHTML = '欢迎<span>回来。</span>';
    $('#hero-sub').textContent = (guestName ? guestName + '，' : '') + '您的房间是 4 号。早饭七点半。请不要数楼梯。';
    const hf = $('#hero-fig'); if (hf) hf.style.opacity = '1';
    scrollTo({ top: 0, behavior: 'smooth' });
  }, 3200);
});

/* ---------- 页脚：永远不会结束的年份 ---------- */
let yr = 2026;
setInterval(() => { if (T > .85) $('#year-end').textContent = (++yr > 2099 ? (yr = 2026) : yr); }, 120);
})();
