/* =========================================================
   설정 — 날짜·장소 정보는 여기만 고치면 됩니다
   ========================================================= */
const CONFIG = {
  eventDate: new Date(2027, 0, 9, 18, 0),   // 2027년 1월 9일(토) 저녁 6시

  venue: {
    name: '더그랜드롯데 서울 라세느',                 // 2026.8.14 롯데호텔 서울 → 더그랜드롯데 서울
    address: '서울 중구 을지로 30 더그랜드롯데 서울',  // 비우면 주소·복사 버튼이 숨겨져요
  },
};

/* ========================================================= */

const $ = (s, el = document) => el.querySelector(s);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. 표지 : 진입 애니메이션 ---------- */
const cover = $('#cover');
const art = $('#art');
const env = $('#env');
const hint = $('#scrollHint');

function startIntro() {
  if (cover.classList.contains('is-in')) return;
  requestAnimationFrame(() => cover.classList.add('is-in'));
}
(function waitForCover() {
  const imgs = [...cover.querySelectorAll('img')];
  const decoded = imgs.map((img) =>
    (img.decode ? img.decode() : Promise.resolve()).catch(() => {})
  );
  const fonts = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  Promise.all([...decoded, fonts]).then(startIntro);
  setTimeout(startIntro, 2500); // 느린 네트워크에서도 너무 오래 기다리지 않게
})();

/* ---------- 2. 표지 : 스크롤하면 편지봉투가 내려감 ---------- */
// 봉투 윗선 = 일러스트 높이의 63.284% 지점 (PSD 2301 / 3636)
const ENV_TOP_RATIO = 2301 / 3636;
const ENV_SHRINK = 0.30;     // 봉투가 보이는 높이를 30% 줄임
const SCROLL_RANGE = 0.38;   // 화면 높이의 38%만 스크롤하면 끝까지 내려감
let envH = 0;
let range = 1;
let ticking = false;

function layoutEnvelope() {
  const top = art.offsetTop + art.offsetHeight * ENV_TOP_RATIO;
  env.style.top = `${top}px`;
  envH = cover.offsetHeight - top;
  // 스크롤 중 안드로이드 주소창이 접혀도 흔들리지 않게, 고정 높이(svh) 기준으로 한 번만 계산
  const vh = parseFloat(getComputedStyle(cover).minHeight) || window.innerHeight;
  range = vh * SCROLL_RANGE;
  updateEnvelope();
}
function updateEnvelope() {
  ticking = false;
  const p = Math.min(Math.max(window.scrollY / range, 0), 1);
  const eased = 1 - (1 - p) * (1 - p);
  env.style.transform = `translate3d(0, ${(eased * ENV_SHRINK * envH).toFixed(1)}px, 0)`;
  if (cover.classList.contains('is-in')) hint.style.opacity = String(Math.max(0, 1 - p * 2.2));
}
window.addEventListener('scroll', () => {
  if (!ticking) { ticking = true; requestAnimationFrame(updateEnvelope); }
}, { passive: true });
window.addEventListener('resize', layoutEnvelope);
window.addEventListener('orientationchange', () => setTimeout(layoutEnvelope, 250));
window.addEventListener('load', layoutEnvelope);
layoutEnvelope();
cover.addEventListener('animationend', (e) => {
  if (e.target === hint) { hint.style.animation = 'none'; updateEnvelope(); }
});

/* ---------- 3. 케이크 누르면 촛불 끄고 꽃가루 ---------- */
const flame = $('#flame');
const cake = $('#cake');
const canvas = $('#confetti');
const ctx = canvas.getContext('2d');
const COLORS = ['#F379B6', '#FFE45C', '#A9DDF3', '#E8505B', '#FFB347', '#9AD69A'];
let pieces = [];
let rafId = null;

function sizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function burst(x, y) {
  sizeCanvas();
  const n = reduceMotion ? 0 : 70;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3;
    const v = 5 + Math.random() * 8;
    pieces.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      r: 4 + Math.random() * 5,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      shape: ['dot', 'squig', 'rect'][i % 3],
      color: COLORS[i % COLORS.length],
      life: 0,
    });
  }
  if (!rafId) rafId = requestAnimationFrame(tick);
}
function tick() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  pieces = pieces.filter((p) => p.life < 150 && p.y < window.innerHeight + 40);
  for (const p of pieces) {
    p.life++;
    p.vy += 0.22;
    p.vx *= 0.985;
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vr;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (150 - p.life) / 40);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    if (p.shape === 'dot') {
      ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    } else if (p.shape === 'rect') {
      ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9);
    } else {
      ctx.beginPath();
      ctx.moveTo(-p.r * 1.4, 0);
      ctx.bezierCurveTo(-p.r * 0.6, -p.r, p.r * 0.2, p.r, p.r * 1.4, 0);
      ctx.stroke();
    }
    ctx.restore();
  }
  rafId = pieces.length ? requestAnimationFrame(tick) : null;
  if (!rafId) ctx.clearRect(0, 0, canvas.width, canvas.height);
}
$('#cakeHit').addEventListener('click', () => {
  const r = flame.getBoundingClientRect();
  flame.classList.add('is-out');
  cake.classList.add('is-squish');
  setTimeout(() => cake.classList.remove('is-squish'), 180);
  burst(r.left + r.width / 2, r.top + r.height / 2);
  if (navigator.vibrate) navigator.vibrate(18);
  clearTimeout(flame._t);
  flame._t = setTimeout(() => flame.classList.remove('is-out'), 1600);
});

/* ---------- 4. 스크롤하면 하나씩 등장 ---------- */
(function reveal() {
  const items = [...document.querySelectorAll('.reveal')];
  // 같은 부모 안의 요소들은 살짝씩 시간차를 둠
  const groups = new Map();
  items.forEach((el) => {
    const parent = el.parentElement;
    const i = groups.get(parent) || 0;
    groups.set(parent, i + 1);
    el.style.transitionDelay = `${Math.min(i, 5) * 0.12}s`;
  });
  if (!('IntersectionObserver' in window) || reduceMotion) {
    items.forEach((el) => el.classList.add('is-shown'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-shown'); io.unobserve(e.target); }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  items.forEach((el) => io.observe(el));
})();

/* ---------- 5. 달력 & D-day ---------- */
(function calendar() {
  const d = CONFIG.eventDate;
  const y = d.getFullYear();
  const m = d.getMonth();
  const grid = $('#calGrid');
  const dows = ['일', '월', '화', '수', '목', '금', '토'];
  let html = dows.map((w, i) =>
    `<span class="dow ${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}">${w}</span>`).join('');
  const first = new Date(y, m, 1).getDay();
  const last = new Date(y, m + 1, 0).getDate();
  for (let i = 0; i < first; i++) html += '<span></span>';
  for (let day = 1; day <= last; day++) {
    const dow = (first + day - 1) % 7;
    const cls = ['d', dow === 0 ? 'sun' : dow === 6 ? 'sat' : ''];
    if (day === d.getDate()) {
      cls.push('day-x');
      html += `<span class="${cls.join(' ')}">${day}` +
        '<svg class="ring" viewBox="0 0 40 36" aria-hidden="true"><path d="M27 4 C14 0, 2 8, 4 20 C6 32, 30 36, 36 22 C40 12, 30 3, 18 5"/></svg>' +
        '<span class="cake-dot" aria-hidden="true">🎂</span></span>';
    } else {
      html += `<span class="${cls.join(' ')}">${day}</span>`;
    }
  }
  grid.innerHTML = html;

  const today = new Date();
  const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const t1 = new Date(y, m, d.getDate());
  const diff = Math.round((t1 - t0) / 86400000);
  $('#dday').innerHTML = diff > 0 ? `연선이 환갑잔치까지 <b>D-${diff}</b>`
    : diff === 0 ? '<b>오늘이 바로 그날!</b>'
    : '와 주셔서 고마웠어요 <b>♥</b>';
})();

/* ---------- 6. 장소 ---------- */
(function place() {
  const v = CONFIG.venue;
  $('#venueName').textContent = v.name;
  if (v.address) {
    const addr = $('#venueAddr');
    addr.textContent = v.address;
    addr.hidden = false;
    const copy = $('#copyAddr');
    copy.hidden = false;
    copy.addEventListener('click', () => copyText(v.address));
  }
})();

/* ---------- 7. BGM (유튜브 공식 영상) ---------- */
(function bgm() {
  const VIDEO_ID = 'd926ZOS84VA';   // Joe Hisaishi - Summer (Official Short Film), Joe Hisaishi Official 채널
  const btn = $('#bgmBtn');
  const KEY = 'hbd-bgm';
  let wantOn = true;
  try { wantOn = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* noop */ }
  let player = null;
  let ready = false;
  let playing = false;
  let pendingPlay = false;

  const setUI = (on) => {
    playing = on;
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? '배경음악 끄기' : '배경음악 켜기');
    $('.bgm-btn__state', btn).textContent = on ? 'ON' : 'OFF';
  };
  const save = () => { try { localStorage.setItem(KEY, wantOn ? 'on' : 'off'); } catch (e) { /* noop */ } };

  const play = (fromButton) => {
    if (!ready) { pendingPlay = true; return; }
    player.setVolume(60);
    player.playVideo();
    // 일부 기기(아이폰 등)는 플레이어를 직접 눌러야 소리가 나서, 안 되면 안내
    if (fromButton) {
      setTimeout(() => {
        if (!playing) {
          $('.music').scrollIntoView({ behavior: 'smooth', block: 'center' });
          toast('아래 플레이어의 ▶ 를 눌러 주세요');
        }
      }, 1500);
    }
  };

  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player('ytPlayer', {
      host: 'https://www.youtube-nocookie.com',
      videoId: VIDEO_ID,
      playerVars: { playsinline: 1, rel: 0, loop: 1, playlist: VIDEO_ID },
      events: {
        onReady: () => {
          ready = true;
          if (pendingPlay && wantOn) play(false);
        },
        onStateChange: (e) => {
          if (e.data === YT.PlayerState.PLAYING) setUI(true);
          else if (e.data === YT.PlayerState.PAUSED || e.data === YT.PlayerState.ENDED) setUI(false);
        },
      },
    });
  };
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  s.async = true;
  document.head.appendChild(s);

  // 모바일은 소리 자동재생을 막아서, 첫 터치 때 재생 시작
  const EVENTS = ['pointerup', 'touchend', 'click', 'keydown'];
  const firstTouch = (e) => {
    if (btn.contains(e.target)) return;
    EVENTS.forEach((t) => window.removeEventListener(t, firstTouch, true));
    if (wantOn && !playing) play(false);
  };
  EVENTS.forEach((t) => window.addEventListener(t, firstTouch, true));

  btn.addEventListener('click', () => {
    if (playing) { wantOn = false; if (player) player.pauseVideo(); setUI(false); }
    else { wantOn = true; play(true); }
    save();
  });

  // 다른 앱으로 나가면 멈추고, 돌아오면 다시 재생
  let resume = false;
  document.addEventListener('visibilitychange', () => {
    if (!player || !ready) return;
    if (document.hidden) { if (playing) { player.pauseVideo(); resume = true; } }
    else if (resume && wantOn) { resume = false; player.playVideo(); }
  });
})();

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('is-on');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('is-on'), 1800);
}
function copyText(text) {
  const done = () => toast('주소를 복사했어요!');
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(done, () => legacyCopy(text, done));
  } else {
    legacyCopy(text, done);
  }
}
function legacyCopy(text, done) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); done(); } catch (e) { /* noop */ }
  ta.remove();
}
