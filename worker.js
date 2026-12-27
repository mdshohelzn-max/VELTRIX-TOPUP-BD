// VELTRIX TOPUP BD - Cloudflare Worker
import HOME from './index.html';
import ADMIN from './admin.html';
import DEV from './developer.html';
import ACCOUNT from './account.js';
import DASH from './dashboard.html';
import ORDERS from './orders.html';
import CHECKOUT from './checkout.html';
import PAYMENTS from './payment.js';
import EDITOR from './editor.html';
import i0 from './add-money.jpg';
import i1 from './banner-1.jpg';
import i2 from './banner-2.jpg';
import i3 from './ff-likes.jpg';
import i4 from './indonesia-server.jpg';
import i5 from './level-up-pass.jpg';
import i6 from './main-logo.jpg';
import i7 from './notification.jpg';
import i8 from './uid-checker.jpg';
import i9 from './uid-topup.jpg';
import i10 from './wallet.jpg';
import i11 from './weekly-lite.jpg';
import i12 from './weekly-monthly.jpg';
import i13 from './banner-3.jpg';
const ASSETS = { 'banner-3.jpg': i13, 'add-money.jpg': i0, 'banner-1.jpg': i1, 'banner-2.jpg': i2, 'ff-likes.jpg': i3, 'indonesia-server.jpg': i4, 'level-up-pass.jpg': i5, 'main-logo.jpg': i6, 'notification.jpg': i7, 'uid-checker.jpg': i8, 'uid-topup.jpg': i9, 'wallet.jpg': i10, 'weekly-lite.jpg': i11, 'weekly-monthly.jpg': i12 };
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
const SESSION_MS = 12 * 60 * 60 * 1000;

let renderCache = null;
let config = emptyCfg();
function emptyCfg() { return { logo: null, ffBanner: null, banners: null, quick: null, images: null, prod: null, texts: null }; }
const DEFAULT_PACKAGES = [
  { label: '200 FF LIKE- প্রতিদিন ১ আইডিতে ১বার', name: '200 FF LIKE', price: 30 },
  { label: '3000 FF LIKE- 15 দিন এ পাবেন', name: '3000 FF LIKE', price: 450 },
  { label: '6000 FF LIKE- 30 দিন এ পাবেন', name: '6000 FF LIKE', price: 900 },
  { label: '12000 FF LIKE- 60 দিন এ পাবেন', name: '12000 FF LIKE', price: 1800 }
];

const DEFAULT_BANNERS = ['default:banner-1.jpg', 'default:banner-2.jpg', 'default:banner-3.jpg'];
const DEFAULT_QUICK = [
  { label: 'Telegram', url: '' },
  { label: 'Join Group', url: '' },
  { label: 'YouTube', url: '' }
];
const MAX_BANNERS = 10;

const PRODUCTS = [
  { key: 'ff',  view: 'ffView',  hash: 'ff-likes',         grid: 'pkGrid',    img: 'ffBanner' },
  { key: 'uid', view: 'uidView', hash: 'uid-topup',        grid: 'uidPkGrid', img: 'uid' },
  { key: 'wm',  view: 'wmView',  hash: 'weekly-monthly',   grid: 'wmPkGrid',  img: 'wm' },
  { key: 'wl',  view: 'wlView',  hash: 'weekly-lite',      grid: 'wlPkGrid',  img: 'wl' },
  { key: 'lu',  view: 'luView',  hash: 'level-up-pass',    grid: 'luPkGrid',  img: 'lu' },
  { key: 'in',  view: 'inView',  hash: 'indonesia-server', grid: 'inPkGrid',  img: 'in' },
  { key: 'uc',  view: 'ucView',  hash: 'uid-checker',      grid: null,        img: 'uc' }
];

const IMAGES = {
  logo:     { file: 'main-logo.jpg',          prefix: 'logo' },
  ffBanner: { file: 'ff-likes.jpg',           prefix: 'ff-banner' },
  uid:      { file: 'uid-topup.jpg',     prefix: 'img-uid' },
  wm:       { file: 'weekly-monthly.jpg',      prefix: 'img-wm' },
  wl:       { file: 'weekly-lite.jpg',        prefix: 'img-wl' },
  lu:       { file: 'level-up-pass.jpg',      prefix: 'img-lu' },
  in:       { file: 'indonesia-server.jpg',   prefix: 'img-in' },
  uc:       { file: 'uid-checker.jpg',        prefix: 'img-uc' },
  pop:      { file: 'notification.jpg',       prefix: 'img-pop' }
};
const IMG_KEYS = Object.keys(IMAGES);

const TEXTS = [
  { id: 'siteName', label: 'Website name', def: 'VELTRIX TOPUP BD', max: 40 },
  { id: 'sec1', label: 'Home section title (top)', def: 'FREE FIRE TOPUP', max: 60, wrap: ['<em>', '</em>'] },
  { id: 'sec2', label: 'Home section title (UID Checker)', def: 'UID CHECKER', max: 60, wrap: ['<em>', '</em>'] },
  { id: 'pop', label: 'Popup message', def: 'সবথেকে কম দামে টপ করার জন্য সেরা ওয়েবসাইট\n১০০% বিশ্বস্ত ও দ্রুত ডেলিভারিতে\nঅর্ডার করুন নিশ্চিন্তে 🥰', max: 400, multi: true },
  { id: 'hours', label: 'Support hours', def: 'সকাল ৮টা থেকে রাত ১২টা', max: 60 },
  { id: 'warn', label: 'Footer warning', def: '১৮ বছরের নিচে অভিভাবকের অনুমতি ছাড়া অর্ডার করা সম্পূর্ণ নিষিদ্ধ।', max: 300, multi: true },
  { id: 'dlTitle', label: 'App download title', def: 'DOWNLOAD OUR MOBILE APP', max: 60 },
  { id: 'playUrl', label: 'Google Play link', def: '', max: 300, url: true }
];

function imgGet(c, k) { return (k === 'logo' || k === 'ffBanner') ? c[k] : ((c.images && c.images[k]) || null); }
function imgSet(next, k, v) {
  if (k === 'logo' || k === 'ffBanner') { next[k] = v; return; }
  const m = Object.assign({}, next.images || {});
  if (v) m[k] = v; else delete m[k];
  next.images = Object.keys(m).length ? m : null;
}
function uploadedFiles(c) {
  const out = [c.logo, c.ffBanner].concat(Array.isArray(c.banners) ? c.banners : []);
  if (c.images && typeof c.images === 'object') Object.keys(c.images).forEach(function (k) { out.push(c.images[k]); });
  return out.filter(isUploaded);
}
const SAFE_FILE = /^[a-z0-9._-]+$/i;

function sanitizePackages(list) {
  if (!Array.isArray(list)) throw new Error('প্যাকেজ লিস্ট ঠিক নেই');
  if (list.length < 1) throw new Error('কমপক্ষে ১টি প্যাকেজ রাখতে হবে');
  if (list.length > 40) throw new Error('সর্বোচ্চ ৪০টি প্যাকেজ রাখা যাবে');
  return list.map(function (p, i) {
    const label = String((p && p.label) || '').trim().slice(0, 140);
    let name = String((p && p.name) || '').trim().slice(0, 100);
    const price = Number(p && p.price);
    if (!label) throw new Error('প্যাকেজ ' + (i + 1) + ': নাম/বিবরণ ফাঁকা');
    if (!Number.isFinite(price) || price < 0 || price > 10000000) throw new Error('প্যাকেজ ' + (i + 1) + ': প্রাইস ঠিক নেই');
    if (!name) name = label;
    return { label: label, name: name, price: Math.round(price * 100) / 100 };
  });
}

function sanitizeProd(c) {
  const o = {};
  if (!c || typeof c !== 'object') return o;
  ['name', 'title', 'pill'].forEach(function (k) { if (typeof c[k] === 'string' && c[k].trim()) o[k] = c[k].trim().slice(0, 80); });
  if (c.packages) o.packages = sanitizePackages(c.packages);
  if (Array.isArray(c.rules)) o.rules = c.rules.map(function (x) { return String(x == null ? '' : x).trim().slice(0, 300); }).filter(Boolean).slice(0, 20);
  return o;
}

function sanitizeBanners(list) {
  if (!Array.isArray(list)) throw new Error('ব্যানার লিস্ট ঠিক নেই');
  if (list.length < 1) throw new Error('কমপক্ষে ১টি ব্যানার রাখতে হবে');
  if (list.length > MAX_BANNERS) throw new Error('সর্বোচ্চ ' + MAX_BANNERS + 'টি ব্যানার রাখা যাবে');
  return list.map(function (e) {
    e = String(e);
    if (DEFAULT_BANNERS.indexOf(e) !== -1 || SAFE_FILE.test(e)) return e;
    throw new Error('ব্যানারের নাম ঠিক নেই');
  });
}

function cleanUrl(u) {
  u = String(u == null ? '' : u).trim().slice(0, 300);
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  if (!/^https?:\/\/[^\s<>"']+$/i.test(u)) throw new Error('লিংক ঠিক নেই');
  return u;
}

function sanitizeQuick(list) {
  if (!Array.isArray(list) || list.length !== 3) throw new Error('বাটনের তথ্য ঠিক নেই');
  return list.map(function (q, i) {
    return {
      label: String((q && q.label) || '').trim().slice(0, 30) || DEFAULT_QUICK[i].label,
      url: cleanUrl(q && q.url)
    };
  });
}

function bannerSrc(e) {
  return e.indexOf('default:') === 0 ? '/' + encodeURI(e.slice(8)) : '/uploads/' + e;
}
function bannerList() { return config.banners || DEFAULT_BANNERS; }
function isUploaded(e) { return typeof e === 'string' && e.indexOf('default:') !== 0 && SAFE_FILE.test(e); }

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function packagesHtml(list) {
  return list.map(function (p) {
    return '        <button type="button" class="pk" data-name="' + esc(p.name) + '" data-price="' + esc(p.price) +
      '"><span>' + esc(p.label) + '</span><b>BDT ' + esc(p.price) + '</b></button>';
  }).join('\n');
}

function unesc(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); }
function stripTags(s) { return String(s).replace(/<[^>]+>/g, ''); }
function jsStr(s) { return JSON.stringify(String(s)).replace(/</g, '\\u003c'); }
function parseDefaults(html) {
  const out = {};
  PRODUCTS.forEach(function (p) {
    const d = { name: '', title: '', pill: '', packages: [], rules: [] };
    const cm = html.match(new RegExp('data-open="' + p.hash + '"[^>]*>[\\s\\S]*?<p>([\\s\\S]*?)</p>'));
    if (cm) d.name = unesc(stripTags(cm[1])).trim();
    const s = html.indexOf('<main class="wrap" id="' + p.view + '"');
    const e = s < 0 ? -1 : html.indexOf('</main>', s);
    if (s >= 0 && e > s) {
      const seg = html.slice(s, e);
      let m = seg.match(/<h1>([\s\S]*?)<\/h1>/); if (m) d.title = unesc(stripTags(m[1])).trim();
      m = seg.match(/<span class="pv-pill">(?:<svg[\s\S]*?<\/svg>)?([\s\S]*?)<\/span>/); if (m) d.pill = unesc(m[1]).trim();
      const gm = p.grid && seg.match(new RegExp('<div class="pk-grid" id="' + p.grid + '">([\\s\\S]*?)</div>'));
      if (gm) {
        const re = /<button[^>]*class="pk"[^>]*data-name="([^"]*)"[^>]*data-price="([^"]*)"[^>]*>\s*<span>([\s\S]*?)<\/span>/g; let b;
        while ((b = re.exec(gm[1]))) d.packages.push({ label: unesc(b[3]).trim(), name: unesc(b[1]), price: Number(b[2]) });
      }
      const rm = seg.match(/<ul class="rl">([\s\S]*?)<\/ul>/);
      if (rm) { const re = /<li>([\s\S]*?)<\/li>/g; let b; while ((b = re.exec(rm[1]))) d.rules.push(unesc(stripTags(b[1])).trim()); }
    }
    out[p.key] = d;
  });
  return out;
}
let defCache = null;
function getDefaults() { return defCache || (defCache = parseDefaults(HOME)); }

function applyProducts(html) {
  const P = config.prod || {};
  PRODUCTS.forEach(function (p) {
    const c = P[p.key];
    if (!c) return;
    if (c.name) html = html.replace(new RegExp('(data-open="' + p.hash + '"[^>]*>[\\s\\S]*?<p>)[\\s\\S]*?(</p>)'), function (m, a, b) { return a + esc(c.name) + b; });
    const s = html.indexOf('<main class="wrap" id="' + p.view + '"');
    const e = s < 0 ? -1 : html.indexOf('</main>', s);
    if (s < 0 || e < 0) return;
    let seg = html.slice(s, e);
    if (c.title) seg = seg.replace(/(<h1>)[\s\S]*?(<\/h1>)/, function (m, a, b) { return a + esc(c.title) + b; });
    if (c.pill) seg = seg.replace(/(<span class="pv-pill">(?:<svg[\s\S]*?<\/svg>)?)[\s\S]*?(<\/span>)/, function (m, a, b) { return a + esc(c.pill) + b; });
    if (c.packages && p.grid) seg = seg.replace(new RegExp('(<div class="pk-grid" id="' + p.grid + '">)[\\s\\S]*?(</div>)'), function (m, a, b) { return a + '\n' + packagesHtml(c.packages) + '\n      ' + b; });
    if (c.rules) seg = seg.replace(/(<ul class="rl">)[\s\S]*?(<\/ul>)/, function (m, a, b) { return a + '\n' + c.rules.map(function (r) { return '        <li>' + esc(r) + '</li>'; }).join('\n') + '\n      ' + b; });
    html = html.slice(0, s) + seg + html.slice(e);
  });
  return html;
}

function applyTexts(html, inj) {
  const T = config.texts || {};
  if (T.siteName) {
    const v = esc(T.siteName);
    html = html.split('<title>VELTRIX TOPUP BD</title>').join('<title>' + v + '</title>')
      .split('data-site-name>VELTRIX TOPUP BD<').join('data-site-name>' + v + '<')
      .split('alt="VELTRIX TOPUP BD"').join('alt="' + v + '"')
      .split("(typeof website_name !== 'undefined'").join("(window.__SITE ? window.__SITE : typeof website_name !== 'undefined'");
    inj.push('window.__SITE = ' + jsStr(T.siteName) + ';');
  }
  if (T.pop) {
    html = html.split("(typeof notification_text !== 'undefined'").join("(window.__POP ? window.__POP : typeof notification_text !== 'undefined'");
    inj.push('window.__POP = ' + jsStr(T.pop) + ';');
    html = html.replace(/(<p id="popText">)[\s\S]*?(<\/p>)/, function (m, a, b) { return a + esc(T.pop).split(/\r?\n/).join('<br>') + b; });
  }
  TEXTS.forEach(function (t) {
    if (!T[t.id] || t.id === 'siteName' || t.id === 'pop' || t.id === 'playUrl') return;
    const w = t.wrap || ['>', '<'];
    html = html.split(w[0] + t.def + w[1]).join(w[0] + esc(T[t.id]) + w[1]);
  });
  if (T.hours) html = html.split(TEXTS.filter(function (t) { return t.id === 'hours'; })[0].def).join(esc(T.hours));
  if (T.playUrl) html = html.replace('<a class="play" href="#">', '<a class="play" href="' + esc(T.playUrl) + '" target="_blank" rel="noopener noreferrer">');
  return html;
}

function applySiteConfig(html) {
  const inj = [];

  if (config.banners) {
    const slides = config.banners.map(function (e, i) {
      return '      <div class="slide"><img src="' + esc(bannerSrc(e)) + '" alt="Banner ' + (i + 1) + '" draggable="false" decoding="async"></div>';
    }).join('\n');
    const dots = config.banners.map(function (e, i) { return '<i' + (i === 0 ? ' class="on"' : '') + '></i>'; }).join('');
    html = html.replace(/(<div class="track" id="track">)[\s\S]*?(<\/div>\s*<div class="dots" id="dots">)[\s\S]*?(<\/div>)/, function (m, a, b, c) {
      return a + '\n' + slides + '\n    ' + b + dots + c;
    });
  }

  if (config.quick) {
    const icons = ['tg', 'grp', 'yt'], keys = ['telegram-channel', 'telegram-group', 'youtube-channel'], small = ['Support', 'Group', 'Channel'];
    const items = config.quick.map(function (x, i) {
      return '    <a class="q" href="#" data-link="' + keys[i] + '"><span class="ic"><svg class="f"><use href="#' + icons[i] + '"/></svg></span><span><small>' + small[i] + '</small><b>' + esc(x.label) + '</b></span></a>';
    }).join('\n');
    html = html.replace(/(<div class="quick">)[\s\S]*?(<\/div>)/, function (m, a, b) { return a + '\n' + items + '\n  ' + b; });
    const L = { tgCh: config.quick[0].url, tgGrp: config.quick[1].url, yt: config.quick[2].url };
    if (L.tgCh || L.tgGrp || L.yt) {
      inj.push('window.__LINKS = ' + JSON.stringify(L).replace(/</g, '\\u003c') + ';');
      html = html.split("bindLinks('[data-link=\"telegram-channel\"]', validTgCh);").join("bindLinks('[data-link=\"telegram-channel\"]', (window.__LINKS && window.__LINKS.tgCh) || validTgCh);");
      html = html.split("bindLinks('[data-link=\"telegram-group\"]', validTgGrp);").join("bindLinks('[data-link=\"telegram-group\"]', (window.__LINKS && window.__LINKS.tgGrp) || validTgGrp);");
      html = html.split("bindLinks('[data-link=\"youtube-channel\"]', validYtCh);").join("bindLinks('[data-link=\"youtube-channel\"]', (window.__LINKS && window.__LINKS.yt) || validYtCh);");
    }
  }
  html = applyProducts(html);
  html = applyTexts(html, inj);
  if (inj.length) html = html.replace('window.ACCOUNT_CONFIG = window.ACCOUNT_CONFIG || {};', function (m) { return m + '\n' + inj.join('\n'); });
  return html;
}

function currentView() {
  const defs = getDefaults();
  const images = {};
  IMG_KEYS.forEach(function (k) {
    const f = imgGet(config, k);
    images[k] = { src: f ? '/uploads/' + f : null, def: '/' + IMAGES[k].file, custom: !!f };
  });
  const P = config.prod || {}, T = config.texts || {};
  return {
    images: images,
    products: PRODUCTS.map(function (p) {
      const c = P[p.key] || {}, d = defs[p.key] || { name: '', title: '', pill: '', packages: [], rules: [] };
      return {
        key: p.key, img: p.img, hasGrid: !!p.grid, hasRules: d.rules.length > 0 || !!c.rules,
        name: c.name || d.name, title: c.title || d.title, pill: c.pill || d.pill,
        packages: c.packages || d.packages, rules: c.rules || d.rules,
        defaults: d, anyCustom: Object.keys(c).length > 0,
        custom: { packages: !!c.packages, rules: !!c.rules }
      };
    }),
    texts: TEXTS.map(function (t) {
      return { id: t.id, label: t.label, def: t.def, value: T[t.id] || t.def, custom: !!T[t.id], multi: !!t.multi, url: !!t.url, max: t.max };
    }),
    banners: bannerList().map(function (e) { return { id: e, src: bannerSrc(e), isDefault: !isUploaded(e) }; }),
    bannersCustom: !!config.banners,
    quick: config.quick || DEFAULT_QUICK,
    quickCustom: !!config.quick,
    maxBanners: MAX_BANNERS,
    storage: { mode: 'kv', ok: true },
    persistent: true
  };
}

function detectImage(buf) {
  if (buf.length > 12 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) return 'png';
  if (buf.length > 3 && buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return 'jpg';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}


const enc = new TextEncoder();
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const json = (code, obj) => new Response(JSON.stringify(obj), { status: code, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

async function loadConfig(env) {
  config = Object.assign(emptyCfg(), (await env.KV.get('config', 'json')) || {});
}

// New images are stored first, then the config, then old images are removed.
async function commit(env, next, msg, add, del) {
  for (const f of add) await env.KV.put('up:' + f.name, f.buf);
  await env.KV.put('config', JSON.stringify(next));
  config = next;
  for (const n of del) await env.KV.delete('up:' + n);
}

async function hmac(env, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode('veltrix:' + env.ADMIN_PASSWORD), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
  return [...sig].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
// Login set from the panel is kept in KV. Changing the ADMIN_PASSWORD secret cancels it (recovery).
async function getAuth(env) {
  const a = await env.KV.get('auth', 'json');
  return a && a.key === await hmac(env, 'key-check') ? a : null;
}
const passHash = (env, salt, pass) => hmac(env, 'pass:' + salt + ':' + pass);
async function checkLogin(env, email, pass) {
  const a = await getAuth(env);
  const want = String(a ? a.email : env.ADMIN_USERNAME || env.ADMIN_EMAIL || 'admin').trim().toLowerCase();
  if (String(email || '').trim().toLowerCase() !== want) return false;
  if (typeof pass !== 'string') return false;
  return a ? same(await passHash(env, a.salt, pass), a.hash) : same(await hmac(env, pass), await hmac(env, env.ADMIN_PASSWORD));
}
async function session(env) {
  const a = await getAuth(env), exp = Date.now() + SESSION_MS;
  return { token: exp + '.' + (await hmac(env, exp + '.' + (a ? a.hash : ''))), expires: exp };
}
async function changeLogin(request, env) {
  const b = await readJson(request, 4096), old = await getAuth(env);
  const email = String(b.email || '').trim().toLowerCase(), pass = String(b.newPassword || '');
  if (env.LOGIN_LIMIT && !(await env.LOGIN_LIMIT.limit({ key: 'account' })).success) return json(429, { error: '১ মিনিট পরে আবার চেষ্টা করুন' });
  if (!(await checkLogin(env, old ? old.email : env.ADMIN_USERNAME || env.ADMIN_EMAIL || 'admin', b.password))) return json(400, { error: 'বর্তমান পাসওয়ার্ড ঠিক নেই' });
  if (!/^[a-z0-9._@-]{3,60}$/.test(email)) return json(400, { error: 'ইউজারনেমে ৩-৬০টা ইংরেজি অক্ষর, সংখ্যা বা . _ - @ দিন' });
  if (pass.length < 8) return json(400, { error: 'নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের দিন' });
  const salt = crypto.randomUUID();
  await env.KV.put('auth', JSON.stringify({ email, salt, hash: await passHash(env, salt, pass), key: await hmac(env, 'key-check') }));
  return json(200, { ok: true });
}
async function isAuthed(request, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const [exp, sig] = (request.headers.get('authorization') || '').replace(/^Bearer /, '').split('.');
  if (!sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const a = await getAuth(env);
  return same(sig, await hmac(env, exp + '.' + (a ? a.hash : '')));
}
async function readJson(request, limit) {
  const text = await request.text();
  if (text.length > limit) throw new Error('too_large');
  try { return JSON.parse(text || '{}'); } catch (e) { throw new Error('bad_json'); }
}

// ---- Custom categories ----
const getCats = async (env) => (await env.KV.get('cats', 'json')) || [];
async function saveCat(request, env) {
  const b = await readJson(request, 4500000), cats = await getCats(env);
  const i = cats.findIndex((c) => c.id === b.id), old = cats[i];
  if (b.remove) {
    if (!old) throw new Error('ক্যাটাগরি পাওয়া যায়নি');
    cats.splice(i, 1);
  } else {
    const name = String(b.name || '').trim().slice(0, 60);
    if (!name) throw new Error('ক্যাটাগরির নাম দিন');
    if (!old && cats.length >= 20) throw new Error('সর্বোচ্চ ২০টি ক্যাটাগরি');
    const cat = { id: old ? old.id : Date.now().toString(36), name, image: old ? old.image : '', packages: sanitizePackages(b.packages) };
    if (b.dataUrl) {
      const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(b.dataUrl));
      const buf = m && fromB64(m[2]), ext = buf && detectImage(buf);
      if (!ext || buf.length > MAX_UPLOAD_BYTES) throw new Error('৩MB এর ছোট PNG, JPG বা WEBP ছবি দিন');
      cat.image = 'cat-' + Date.now() + '.' + ext;
      await env.KV.put('up:' + cat.image, buf);
    }
    if (old) cats[i] = cat; else cats.push(cat);
  }
  await env.KV.put('cats', JSON.stringify(cats));
  await logAction(env, b.remove ? 'Category deleted' : 'Category saved');
  if (old && old.image && (b.remove || b.dataUrl)) await env.KV.delete('up:' + old.image);
  return json(200, { cats });
}
function catsHtml(cats) {
  return '<style>.vxc{margin:12px 0;background:#fff;color:#0f172a;border-radius:16px;border:1px solid #dbe6fb;padding:12px}.vxc summary{display:flex;align-items:center;gap:12px;font-weight:700;cursor:pointer}.vxc img{width:56px;height:56px;border-radius:12px;object-fit:cover}.vxc .pk{display:flex;justify-content:space-between;gap:10px;width:100%;margin-top:8px}</style><section>' +
    cats.map((c) => '<details class="vxc" data-view="cat-' + esc(c.id) + '"><summary>' + (c.image ? '<img src="/uploads/' + esc(c.image) + '" alt="">' : '') + esc(c.name) + '</summary>' + packagesHtml(c.packages) + '</details>').join('') + '</section>';
}

const CREDIT = '<a href="/developer" style="display:flex;flex-direction:column;align-items:center;gap:6px;margin:10px 0 90px;text-decoration:none;color:inherit;font-size:13px"><span>Developed by <b style="color:#2563eb">Team VELTRIX</b></span></a>';

const getSettings = async (env) => Object.assign({ maintenance: false, message: '', blocked: [] }, await env.KV.get('settings', 'json'));
async function logAction(env, text) {
  const log = (await env.KV.get('log', 'json')) || [];
  log.unshift({ at: Date.now(), text });
  await env.KV.put('log', JSON.stringify(log.slice(0, 100)));
}
async function saveSettings(request, env) {
  const b = await readJson(request, 2048), s = await getSettings(env);
  let text;
  if (typeof b.maintenance === 'boolean') {
    s.maintenance = b.maintenance;
    s.message = String(b.message || '').slice(0, 200);
    text = 'Maintenance mode ' + (b.maintenance ? 'ON' : 'OFF');
  } else if (/^01[3-9]\d{8}$/.test(b.phone)) {
    s.blocked = s.blocked.filter((p) => p !== b.phone);
    if (b.block) s.blocked.push(b.phone);
    text = (b.block ? 'Blocked ' : 'Unblocked ') + b.phone;
  } else return json(400, { error: 'ভুল ডাটা' });
  await env.KV.put('settings', JSON.stringify(s));
  await logAction(env, text);
  return json(200, s);
}
async function backup(env) {
  const list = await env.KV.list({ prefix: 'order:', limit: 1000 }), get = (k) => env.KV.get(k, 'json');
  return json(200, { at: new Date().toISOString(), config: await get('config'), categories: await get('cats'), payment: await get('pay'), settings: await get('settings'), log: await get('log'), orders: list.keys.map((k) => k.metadata) });
}

// ---- DxaPay gateway ----
const gatewayOn = (env) => !!(env.DXAPAY_API_KEY && env.DXAPAY_SECRET_KEY);
async function dxa(env, path, body) {
  const r = await fetch((env.DXAPAY_BASE || 'https://pay.dxapay.xyz') + '/api/payment/' + path, {
    method: 'POST', body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', 'API-KEY': env.DXAPAY_API_KEY, 'SECRET-KEY': env.DXAPAY_SECRET_KEY }
  });
  return r.json();
}
async function startPayment(request, env) {
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (env.LOGIN_LIMIT && !(await env.LOGIN_LIMIT.limit({ key: 'order:' + ip })).success) return json(429, { error: '১ মিনিট পরে আবার চেষ্টা করুন' });
  if (!gatewayOn(env) || (await getSettings(env)).maintenance) return json(503, { error: 'Instant Pay এখন বন্ধ' });
  const b = await readJson(request, 4096), uid = String(b.uid || '').trim();
  const cat = (await getCats(env)).find((c) => 'cat-' + c.id === b.view);
  const p = cat ? { key: cat.name, packages: cat.packages } : currentView().products.find((x) => PRODUCTS.some((d) => d.key === x.key && d.view === b.view));
  const pk = p && p.packages.find((x) => x.name === b.name);
  if (!pk) return json(400, { error: 'প্যাকেজ পাওয়া যায়নি' });
  if (!/^\d{5,15}$/.test(uid)) return json(400, { error: 'UID ঠিক নেই' });
  const ref = crypto.randomUUID(), origin = new URL(request.url).origin;
  const deal = await priceWith(env, b.coupon, Number(pk.price));
  if (deal.error) return json(400, { error: deal.error });
  await env.KV.put('pay:' + ref, JSON.stringify({ product: p.key, name: pk.name.slice(0, 60) + (deal.code ? ' [' + deal.code + ']' : ''), price: deal.price, coupon: deal.code, uid, owner: (await firebaseUser(request)).sub }), { expirationTtl: 7 * 86400 });
  const r = await dxa(env, 'create', { cus_name: 'UID ' + uid, cus_email: 'uid' + uid + '@example.com', amount: String(deal.price),
    success_url: origin + '/pay/return/' + ref, cancel_url: origin + '/', metadata: { ref } });
  if (!r.status || !/^https:\/\//.test(r.payment_url)) return json(502, { error: r.message || 'পেমেন্ট শুরু করা যায়নি' });
  return json(200, { url: r.payment_url });
}
const note = (title, text) => new Response('<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>VELTRIX TOPUP BD</title><body style="font-family:sans-serif;text-align:center;padding:40px 20px;background:#eef4ff;color:#0b1736"><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p><p><a href="/">দোকানে ফিরে যান</a></p>', { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
// The browser's status is never trusted: the server asks DxaPay.
async function payReturn(request, env, ref) {
  const trx = new URL(request.url).searchParams.get('transactionId') || '';
  const order = gatewayOn(env) && /^[A-Za-z0-9_-]{4,60}$/.test(trx) && await env.KV.get('pay:' + ref, 'json');
  const used = 'trx:dxapay:' + trx;
  const done = await env.KV.get(used);
  if (done) return note('অর্ডার আগেই জমা হয়েছে', 'Transaction ID: ' + trx);
  if (!order) return note('পেমেন্ট পাওয়া যায়নি', 'টাকা কেটে থাকলে Transaction ID সহ সাপোর্টে যোগাযোগ করুন।');
  const v = await dxa(env, 'verify', { transaction_id: trx });
  let meta = v.metadata;
  if (typeof meta === 'string') try { meta = JSON.parse(meta); } catch (e) { meta = null; }
  if (v.status !== 'COMPLETED') return note('পেমেন্ট এখনো নিশ্চিত হয়নি', 'একটু পরে এই পাতাটি রিফ্রেশ করুন। Transaction ID: ' + trx);
  // Without matching metadata the payment could belong to another order, so it is left for a manual check.
  const verified = !!meta && meta.ref === ref && Number(v.amount) >= Number(order.price);
  if (meta && meta.ref && meta.ref !== ref) return note('পেমেন্ট মিলছে না', 'সাপোর্টে যোগাযোগ করুন। Transaction ID: ' + trx);
  const at = Date.now(), no = 'V' + String(at).slice(-8), id = 'order:' + (1e14 - at) + '-' + crypto.randomUUID().slice(0, 8);
  await env.KV.put(id, '', { metadata: { no, at, product: order.product, name: order.name, price: order.price, uid: order.uid, owner: order.owner, method: verified ? 'DxaPay PAID ✅' : 'DxaPay CHECK ⚠️', phone: 'UID ' + order.uid, trx, status: 'pending' } });
  await env.KV.put(used, id);
  await env.KV.delete('pay:' + ref);
  await useCoupon(env, order.coupon);
  return note('অর্ডার জমা হয়েছে ✅', 'অর্ডার নম্বর: ' + no);
}

// ---- Coupons ----
const getCoupons = async (env) => (await env.KV.get('coupons', 'json')) || [];
async function priceWith(env, code, price) {
  code = String(code || '').trim().toUpperCase();
  if (!code) return { price, code: '' };
  const c = (await getCoupons(env)).find((x) => x.code === code);
  if (!c || (c.max && c.used >= c.max)) return { error: 'কুপন কোড সঠিক নয় বা শেষ হয়ে গেছে' };
  const off = c.type === 'percent' ? Math.round(price * c.value / 100) : c.value;
  return { price: Math.max(1, price - off), code };
}
async function useCoupon(env, code) {
  if (!code) return;
  const list = await getCoupons(env), c = list.find((x) => x.code === code);
  if (c) { c.used++; await env.KV.put('coupons', JSON.stringify(list)); }
}
async function findPackage(env, view, name) {
  const cat = (await getCats(env)).find((c) => 'cat-' + c.id === view);
  const p = cat ? { packages: cat.packages } : currentView().products.find((x) => PRODUCTS.some((d) => d.key === x.key && d.view === view));
  return p && p.packages.find((x) => x.name === name);
}
async function checkCoupon(request, env) {
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (env.LOGIN_LIMIT && !(await env.LOGIN_LIMIT.limit({ key: 'coupon:' + ip })).success) return json(429, { error: '১ মিনিট পরে আবার চেষ্টা করুন' });
  const b = await readJson(request, 1024), pk = await findPackage(env, b.view, b.name);
  if (!pk || !b.code) return json(400, { error: 'কুপন কোড দিন' });
  const r = await priceWith(env, b.code, Number(pk.price));
  return json(r.error ? 400 : 200, r);
}
async function saveCoupon(request, env) {
  const b = await readJson(request, 1024), code = String(b.code || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{3,20}$/.test(code)) return json(400, { error: 'কোডে ৩-২০টা ইংরেজি অক্ষর বা সংখ্যা দিন' });
  const list = (await getCoupons(env)).filter((c) => c.code !== code);
  if (!b.remove) {
    const value = Math.floor(Number(b.value)), max = Math.max(0, Math.floor(Number(b.max) || 0));
    const type = b.type === 'percent' ? 'percent' : 'flat';
    if (!(value >= 1) || (type === 'percent' && value > 90)) return json(400, { error: 'ডিসকাউন্ট ঠিক নেই (শতাংশ সর্বোচ্চ ৯০)' });
    if (list.length >= 50) return json(400, { error: 'সর্বোচ্চ ৫০টি কুপন' });
    list.push({ code, type, value, max, used: 0 });
  }
  await env.KV.put('coupons', JSON.stringify(list));
  await logAction(env, (b.remove ? 'Coupon deleted ' : 'Coupon saved ') + code);
  return json(200, { coupons: list });
}

// ---- Wallet (D1). Balance = sum of approved rows; spending is a negative row. ----
let walletReady = false;
async function walletDb(env) {
  if (!walletReady) {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS wallet (id TEXT PRIMARY KEY, user TEXT, email TEXT, amount INTEGER, method TEXT, phone TEXT, trx TEXT, status TEXT, at INTEGER)').run();
    walletReady = true;
  }
  return env.DB;
}
const BALANCE = "(SELECT COALESCE(SUM(amount),0) FROM wallet WHERE user = ?1 AND status = 'approved')";

// payment.js decides which methods exist; a number written there beats the dashboard one
const METHODS = Object.keys(PAYMENTS);
async function getPay(env) {
  const saved = (await env.KV.get('pay', 'json')) || {}, pay = {};
  for (const m of METHODS) {
    const v = PAYMENTS[m].number || saved[m];
    if (v && PAYMENTS[m].on !== false) pay[m] = v;
  }
  return pay;
}

async function walletApi(request, env) {
  const user = await firebaseUser(request);
  if (!user) return json(401, { error: 'আগে লগইন করুন' });
  const db = await walletDb(env), pay = await getPay(env);
  if (request.method === 'POST') {
    if (env.LOGIN_LIMIT && !(await env.LOGIN_LIMIT.limit({ key: 'wallet:' + user.sub })).success) return json(429, { error: '১ মিনিট পরে আবার চেষ্টা করুন' });
    const b = await readJson(request, 2048);
    const amount = Number(b.amount), phone = String(b.phone || '').trim(), trx = String(b.trx || '').trim().toUpperCase();
    if (!METHODS.includes(b.method) || !pay[b.method]) return json(400, { error: 'এই পেমেন্ট এখন বন্ধ' });
    if (!Number.isInteger(amount) || amount < 10 || amount > 50000) return json(400, { error: 'টাকার পরিমাণ ঠিক নেই' });
    if (!/^01[3-9]\d{8}$/.test(phone)) return json(400, { error: 'মোবাইল নম্বর ঠিক নেই' });
    if (!/^[A-Z0-9]{6,20}$/.test(trx)) return json(400, { error: 'Transaction ID ঠিক নেই' });
    const used = 'trx:' + b.method + ':' + trx;
    if (await env.KV.get(used)) return json(400, { error: 'এই Transaction ID আগে ব্যবহার হয়েছে' });
    const id = 'add:' + b.method + ':' + trx;
    await db.prepare("INSERT OR REPLACE INTO wallet VALUES (?1,?2,?3,?4,?5,?6,?7,'pending',?8)").bind(id, user.sub, user.email || '', amount, b.method, phone, trx, Date.now()).run();
    await env.KV.put(used, id);
  }
  const row = await db.prepare('SELECT ' + BALANCE + ' AS balance').bind(user.sub).first();
  const numbers = {};
  for (const k of METHODS) if (pay[k]) numbers[k] = pay[k];
  return json(200, { balance: row.balance, numbers, methods: PAYMENTS });
}

async function adminWallet(request, env) {
  const db = await walletDb(env);
  if (request.method === 'POST') {
    const b = await readJson(request, 1024);
    if (!['approved', 'rejected'].includes(b.status)) return json(400, { error: 'ভুল অনুরোধ' });
    const row = await db.prepare("UPDATE wallet SET status = ?1 WHERE id = ?2 AND status = 'pending' RETURNING *").bind(b.status, String(b.id)).first();
    if (!row) return json(400, { error: 'অনুরোধটি পাওয়া যায়নি' });
    if (b.status === 'rejected') await env.KV.delete('trx:' + row.method + ':' + row.trx);
    await logAction(env, 'Wallet ৳' + row.amount + ' ' + b.status + ' (' + row.email + ')');
  }
  const list = await db.prepare("SELECT * FROM wallet WHERE id LIKE 'add:%' ORDER BY status = 'pending' DESC, at DESC LIMIT 100").all();
  return json(200, { list: list.results });
}

// The signed-in customer's own orders
async function myOrders(request, env) {
  const user = await firebaseUser(request);
  if (!user) return json(401, { error: 'আগে লগইন করুন' });
  const list = await env.KV.list({ prefix: 'order:', limit: 1000 });
  const time = (t) => new Date(t + 6 * 36e5).toISOString().slice(0, 19).replace('T', ' ');
  const orders = list.keys.map((k) => k.metadata).filter((o) => o && o.owner === user.sub)
    .map((o) => ({ id: o.no, status: o.status[0].toUpperCase() + o.status.slice(1), date: time(o.at), updated: time(o.updated || o.at), package: o.name, price: o.price, playerId: o.uid }));
  return json(200, { orders });
}

// ---- Accounts: every customer gets a unique 4-digit AID ----
let accountsReady = false;
async function accountsDb(env) {
  if (!accountsReady) {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS accounts (uid TEXT PRIMARY KEY, aid TEXT UNIQUE, name TEXT, email TEXT, provider TEXT, role TEXT, at INTEGER)').run();
    accountsReady = true;
  }
  return env.DB;
}

async function me(request, env) {
  const user = await firebaseUser(request);
  if (!user) return json(401, { error: 'আগে লগইন করুন' });
  const db = await accountsDb(env), b = await readJson(request, 512);
  const name = String(user.name || (b && b.name) || '').slice(0, 60), email = user.email || '', provider = (user.firebase && user.firebase.sign_in_provider) || '';
  const find = () => db.prepare('SELECT aid FROM accounts WHERE uid = ?1').bind(user.sub).first();
  let row = await find();
  for (let i = 0; !row && i < 30; i++) {
    const aid = String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));
    await db.prepare("INSERT OR IGNORE INTO accounts VALUES (?1,?2,?3,?4,?5,'user',?6)").bind(user.sub, aid, name, email, provider, Date.now()).run();
    row = await find();
  }
  if (!row) return json(503, { error: 'AID তৈরি করা যায়নি' });
  await db.prepare("UPDATE accounts SET name = COALESCE(NULLIF(?2,''), name), email = ?3, provider = ?4 WHERE uid = ?1").bind(user.sub, name, email, provider).run();
  return json(200, { aid: row.aid });
}

async function adminUsers(request, env) {
  const db = await accountsDb(env);
  if (request.method === 'POST') {
    const b = await readJson(request, 1024), aid = String(b.aid || '').trim();
    if (!/^\d{4}$/.test(aid)) return json(400, { error: 'AID ঠিক ৪ সংখ্যার হতে হবে' });
    if (!['user', 'admin'].includes(b.role)) return json(400, { error: 'ভুল অনুরোধ' });
    const taken = await db.prepare('SELECT uid FROM accounts WHERE aid = ?1 AND uid != ?2').bind(aid, String(b.uid)).first();
    if (taken) return json(400, { error: 'এই AID অন্য একজনের আছে' });
    const done = await db.prepare('UPDATE accounts SET aid = ?1, role = ?2 WHERE uid = ?3').bind(aid, b.role, String(b.uid)).run();
    if (!done.meta.changes) return json(400, { error: 'অ্যাকাউন্ট পাওয়া যায়নি' });
    await logAction(env, 'Account AID ' + aid + ' saved as ' + b.role);
  }
  return json(200, { list: (await db.prepare('SELECT * FROM accounts ORDER BY at DESC LIMIT 2000').all()).results });
}

// Custom code from the dashboard, added to the shop page only (never to /dashboard)
async function adminCode(request, env) {
  if (request.method === 'POST') {
    const b = await readJson(request, 65536);
    const head = String(b.head || ''), body = String(b.body || '');
    if (head.length > 20000 || body.length > 20000) return json(400, { error: 'কোড অনেক বড়' });
    await env.KV.put('code', JSON.stringify({ head, body }));
    await logAction(env, 'Custom code saved');
  }
  return json(200, (await env.KV.get('code', 'json')) || { head: '', body: '' });
}

// Admin sets or changes a customer's balance. Each change is a new wallet row, so history stays.
async function adminBalance(request, env) {
  await accountsDb(env);
  const db = await walletDb(env);
  if (request.method === 'POST') {
    const b = await readJson(request, 1024), uid = String(b.uid || ''), n = Number(b.amount);
    if (!['set', 'add'].includes(b.mode) || !Number.isInteger(n) || Math.abs(n) > 1000000 || (b.mode === 'set' && n < 0)) return json(400, { error: 'টাকার পরিমাণ ঠিক নেই' });
    const acc = await db.prepare('SELECT * FROM accounts WHERE uid = ?1').bind(uid).first();
    if (!acc) return json(400, { error: 'অ্যাকাউন্ট পাওয়া যায়নি' });
    const value = b.mode === 'set' ? '?4 - ' + BALANCE : '?4';
    const guard = b.mode === 'set' ? '?4 != ' + BALANCE : BALANCE + ' + ?4 >= 0 AND ?4 != 0';
    const done = await db.prepare("INSERT INTO wallet SELECT ?2, ?1, ?3, " + value + ", 'adjust', '', '', 'approved', ?5 WHERE " + guard)
      .bind(uid, 'adjust:' + crypto.randomUUID(), acc.email, n, Date.now()).run();
    if (!done.meta.changes && b.mode === 'add') return json(400, { error: 'ব্যালেন্স শূন্যের নিচে যাবে না' });
    await logAction(env, 'Balance ' + b.mode + ' ৳' + n + ' (AID ' + acc.aid + ')');
  }
  const list = await db.prepare("SELECT a.uid, a.aid, a.name, a.email, COALESCE(SUM(w.amount),0) AS balance FROM accounts a LEFT JOIN wallet w ON w.user = a.uid AND w.status = 'approved' GROUP BY a.uid ORDER BY a.at DESC LIMIT 2000").all();
  return json(200, { list: list.results });
}

// Changes made with the tap-to-edit editor (/?edit)
async function adminEdits(request, env) {
  let list = (await env.KV.get('edits', 'json')) || [];
  if (request.method === 'POST') {
    const b = await readJson(request, 4500000), from = String(b.from || '').slice(0, 500);
    let to = String(b.to || '').slice(0, 1000);
    if (b.type === 'undo') list.pop();
    else if (b.type === 'reset') list = [];
    else if (!['text', 'img', 'hide', 'color'].includes(b.type) || !from) return json(400, { error: 'ভুল অনুরোধ' });
    else {
      if (b.type === 'img') {
        const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(b.dataUrl || ''));
        const buf = m && fromB64(m[2]);
        if (!buf || !detectImage(buf) || buf.length > MAX_UPLOAD_BYTES) return json(400, { error: '৩MB এর কম PNG, JPG বা WEBP ছবি দিন' });
        const id = String(Date.now());
        await env.KV.put('edit-img:' + id, buf, { metadata: { type: 'image/' + m[1] } });
        to = '/edit-img/' + id;
      }
      if (b.type === 'color' && !/^#[0-9a-f]{6}$/i.test(to)) return json(400, { error: 'রঙ ঠিক নেই' });
      list = list.filter((e) => !(e.type === b.type && e.from === from));
      if (list.length >= 300) return json(400, { error: 'অনেক বেশি পরিবর্তন হয়ে গেছে' });
      list.push({ type: b.type, from, to });
    }
    await env.KV.put('edits', JSON.stringify(list));
    await logAction(env, 'Site editor: ' + b.type);
  }
  return json(200, { list });
}

async function createOrder(request, env) {
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (env.LOGIN_LIMIT && !(await env.LOGIN_LIMIT.limit({ key: 'order:' + ip })).success) return json(429, { error: '১ মিনিট পরে আবার চেষ্টা করুন' });
  const b = await readJson(request, 4096);
  const pay = await getPay(env);
  const cat = (await getCats(env)).find((c) => 'cat-' + c.id === b.view);
  const p = cat ? { key: cat.name, packages: cat.packages } : currentView().products.find((x) => PRODUCTS.some((d) => d.key === x.key && d.view === b.view));
  const pk = p && p.packages.find((x) => x.name === b.name);
  const uid = String(b.uid || '').trim(), phone = String(b.phone || '').trim(), trx = String(b.trx || '').trim().toUpperCase();
  if (!pk) return json(400, { error: 'প্যাকেজ পাওয়া যায়নি' });
  const wallet = b.method === 'wallet';
  if (!wallet && (!METHODS.includes(b.method) || !pay[b.method])) return json(400, { error: 'এই পেমেন্ট এখন বন্ধ' });
  if (!/^\d{5,15}$/.test(uid)) return json(400, { error: 'UID ঠিক নেই' });
  if (!wallet && !/^01[3-9]\d{8}$/.test(phone)) return json(400, { error: 'মোবাইল নম্বর ঠিক নেই' });
  if (!wallet && !/^[A-Z0-9]{6,20}$/.test(trx)) return json(400, { error: 'Transaction ID ঠিক নেই' });
  const shop = await getSettings(env);
  if (shop.maintenance) return json(503, { error: 'সাইট রক্ষণাবেক্ষণে আছে' });
  if (shop.blocked.includes(phone)) return json(403, { error: 'এই নম্বর থেকে অর্ডার বন্ধ আছে। সাপোর্টে যোগাযোগ করুন।' });
  const used = 'trx:' + b.method + ':' + trx;
  if (!wallet && await env.KV.get(used)) return json(400, { error: 'এই Transaction ID আগে ব্যবহার হয়েছে' });
  const deal = await priceWith(env, b.coupon, Number(pk.price));
  if (deal.error) return json(400, { error: deal.error });
  const at = Date.now(), no = 'V' + String(at).slice(-8);
  const id = 'order:' + (1e14 - at) + '-' + crypto.randomUUID().slice(0, 8);
  let owner;
  if (wallet) {
    const user = await firebaseUser(request), db = await walletDb(env);
    const spent = await db.prepare("INSERT INTO wallet SELECT ?2, ?1, ?3, ?4, 'order', '', '', 'approved', ?5 WHERE " + BALANCE + ' >= ?6')
      .bind(user.sub, id, user.email || '', -Number(deal.price), at, Number(deal.price)).run();
    if (!spent.meta.changes) return json(400, { error: 'ওয়ালেটে যথেষ্ট টাকা নেই' });
  }
  owner = (await firebaseUser(request)).sub;
  await env.KV.put(id, '', { metadata: { no, at, product: p.key, name: pk.name.slice(0, 60) + (deal.code ? ' [' + deal.code + ']' : ''), price: deal.price, uid, method: b.method, phone: wallet ? '' : phone, trx: wallet ? '' : trx, owner, status: 'pending' } });
  if (!wallet) await env.KV.put(used, id);
  await useCoupon(env, deal.code);
  return json(200, { no });
}

// ---- Visitor tracking (D1) ----
const PAGES = ['home','ff-likes','uid-topup','weekly-monthly','weekly-lite','level-up-pass','indonesia-server','uid-checker','add-money','login','account','my-orders','my-codes','my-transaction','contact-us'];
const TRACK_JS = `<script>(function(){var v;try{v=localStorage.getItem('vx_vid');if(!v){v=Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem('vx_vid',v)}}catch(e){return}
function t(){navigator.sendBeacon('/api/track',JSON.stringify({v:v,p:location.hash.slice(1)||'home'}))}addEventListener('hashchange',t);t()})();</script>`;
const bdDay = (ago) => new Date(Date.now() + 6 * 3600e3 - ago * 86400e3).toISOString().slice(0, 10);
let tableReady = false;
async function db(env) {
  if (!tableReady) {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS hits (day TEXT, page TEXT, vid TEXT, dev TEXT, n INTEGER, PRIMARY KEY (day, page, vid))').run();
    tableReady = true;
  }
  return env.DB;
}
async function track(request, env) {
  try {
    const b = JSON.parse((await request.text()).slice(0, 200));
    if (PAGES.includes(b.p) && /^[a-z0-9]{8,30}$/.test(b.v)) {
      const dev = /mobile|android|iphone/i.test(request.headers.get('user-agent') || '') ? 'Mobile' : 'Computer';
      await (await db(env)).prepare('INSERT INTO hits VALUES (?,?,?,?,1) ON CONFLICT(day,page,vid) DO UPDATE SET n = n + 1').bind(bdDay(0), b.p, b.v, dev).run();
    }
  } catch (e) { console.log('track', e.message); }
  return new Response(null, { status: 204 });
}
async function orderStats(env, daily) {
  const list = await env.KV.list({ prefix: 'order:', limit: 1000 });
  const count = { pending: 0, completed: 0, cancelled: 0 }, users = {};
  daily.forEach((r) => { r.sales = 0; });
  let sales = 0;
  for (const { metadata: o } of list.keys) {
    if (!o) continue;
    const day = new Date(o.at + 6 * 3600e3).toISOString().slice(0, 10), row = daily.find((r) => r.day === day);
    if (!row) continue;
    count[o.status]++;
    const u = users[o.phone] || (users[o.phone] = { phone: o.phone, uid: o.uid, orders: 0, spent: 0 });
    u.orders++;
    if (o.status === 'completed') { u.spent += o.price; row.sales += o.price; sales += o.price; }
  }
  return { count, sales, users: Object.values(users).sort((a, b) => b.spent - a.spent || b.orders - a.orders) };
}
async function stats(env, days) {
  const d = await db(env), from = bdDay(days - 1);
  const q = async (sql) => (await d.prepare(sql).bind(from).all()).results;
  const rows = await q('SELECT day, COUNT(DISTINCT vid) visitors, SUM(n) views FROM hits WHERE day >= ? GROUP BY day');
  const daily = [];
  for (let i = days - 1; i >= 0; i--) daily.push(rows.find((r) => r.day === bdDay(i)) || { day: bdDay(i), visitors: 0, views: 0 });
  return {
    orders: await orderStats(env, daily),
    daily,
    visitors: (await q('SELECT COUNT(DISTINCT vid) n FROM hits WHERE day >= ?'))[0].n,
    views: daily.reduce((a, r) => a + r.views, 0),
    pages: await q('SELECT page name, SUM(n) n FROM hits WHERE day >= ? GROUP BY page ORDER BY n DESC LIMIT 10'),
    devices: await q('SELECT dev name, COUNT(DISTINCT vid) n FROM hits WHERE day >= ? GROUP BY dev ORDER BY n DESC')
  };
}

// Verify the Firebase ID token sent with an order
async function firebaseUser(request) {
  try {
    const [h, p, sig] = (request.headers.get('Authorization') || '').replace('Bearer ', '').split('.');
    const bytes = (x) => Uint8Array.from(atob(x.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const read = (x) => JSON.parse(new TextDecoder().decode(bytes(x)));
    const head = read(h), user = read(p), now = Date.now() / 1000;
    if (head.alg !== 'RS256' || user.aud !== 'veltrix-topup-bd-1' || user.iss !== 'https://securetoken.google.com/veltrix-topup-bd-1' || !user.sub || !(user.exp > now)) return null;
    const res = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com', { cf: { cacheTtl: 3600 } });
    const jwk = (await res.json()).keys.find((k) => k.kid === head.kid);
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    return (await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, bytes(sig), new TextEncoder().encode(h + '.' + p))) ? user : null;
  } catch (e) { return null; }
}

async function handleApi(request, env, pathname) {
  try {
    if (request.method === 'POST' && pathname === '/api/order') return await createOrder(request, env);
    if (pathname === '/api/wallet') return await walletApi(request, env);
    if (request.method === 'POST' && pathname === '/api/me') return await me(request, env);
    if (pathname === '/api/my-orders') return await myOrders(request, env);
    if (request.method === 'POST' && pathname === '/api/coupon') return await checkCoupon(request, env);

    if (request.method === 'POST' && pathname === '/api/admin/login') {
      if (!env.ADMIN_PASSWORD) return json(503, { error: 'Cloudflare এ ADMIN_PASSWORD secret সেট করা নেই' });
      const ip = request.headers.get('cf-connecting-ip') || 'unknown';
      if (env.LOGIN_LIMIT && !(await env.LOGIN_LIMIT.limit({ key: ip })).success) return json(429, { error: 'অনেকবার চেষ্টা হয়েছে। ১ মিনিট পরে আবার চেষ্টা করুন।' });
      const body = await readJson(request, 4096);
      if (await checkLogin(env, body.email, body.password)) return json(200, await session(env));
      return json(401, { error: 'ইউজারনেম বা পাসওয়ার্ড ঠিক নেই' });
    }

    if (!pathname.startsWith('/api/admin/')) return json(404, { error: 'Not found' });
    if (!(await isAuthed(request, env))) return json(401, { error: 'লগইন করুন' });

    if (pathname === '/api/admin/balance') return await adminBalance(request, env);
    if (pathname === '/api/admin/edits') return await adminEdits(request, env);
    if (pathname === '/api/admin/code') return await adminCode(request, env);
    if (pathname === '/api/admin/users') return await adminUsers(request, env);
    if (pathname === '/api/admin/wallet') return await adminWallet(request, env);
    if (pathname === '/api/admin/stats') {
      const days = new URL(request.url).searchParams.get('days') === '30' ? 30 : 7;
      return json(200, await stats(env, days));
    }

    if (request.method === 'GET' && pathname === '/api/admin/settings') return json(200, { settings: await getSettings(env), log: (await env.KV.get('log', 'json')) || [] });
    if (request.method === 'POST' && pathname === '/api/admin/settings') return await saveSettings(request, env);
    if (request.method === 'GET' && pathname === '/api/admin/backup') return await backup(env);
    if (request.method === 'GET' && pathname === '/api/admin/coupons') return json(200, { coupons: await getCoupons(env) });
    if (request.method === 'POST' && pathname === '/api/admin/coupon') return await saveCoupon(request, env);
    if (request.method === 'POST' && pathname === '/api/admin/account') return await changeLogin(request, env);
    if (request.method === 'GET' && pathname === '/api/admin/cats') return json(200, { cats: await getCats(env) });
    if (request.method === 'POST' && pathname === '/api/admin/cat') return await saveCat(request, env);

    if (request.method === 'GET' && pathname === '/api/admin/orders') {
      const list = await env.KV.list({ prefix: 'order:', limit: 1000 });
      return json(200, { orders: list.keys.map((k) => ({ id: k.name, ...k.metadata })), pay: (await env.KV.get('pay', 'json')) || {} });
    }
    if (request.method === 'POST' && pathname === '/api/admin/order') {
      const b = await readJson(request, 1024);
      const found = String(b.id).startsWith('order:') ? await env.KV.getWithMetadata(b.id) : null;
      if (!found || !found.metadata || !['completed', 'cancelled'].includes(b.status)) return json(400, { error: 'অর্ডার পাওয়া যায়নি' });
      const o = found.metadata;
      if (o.method === 'wallet' && o.status === 'cancelled') return json(400, { error: 'টাকা ফেরত দেওয়া অর্ডার আর বদলানো যাবে না' });
      if (o.method === 'wallet' && b.status === 'cancelled') {
        const db = await walletDb(env);
        await db.prepare("INSERT OR IGNORE INTO wallet VALUES (?1,?2,'',?3,'refund','','','approved',?4)").bind('refund:' + b.id, o.owner, Number(o.price), Date.now()).run();
      }
      await env.KV.put(b.id, '', { metadata: { ...found.metadata, status: b.status, updated: Date.now() } });
      await logAction(env, 'Order ' + found.metadata.no + ' ' + (b.status === 'completed' ? 'approved' : 'rejected'));
      return json(200, { ok: true });
    }
    if (request.method === 'POST' && pathname === '/api/admin/pay') {
      const b = await readJson(request, 1024), pay = {};
      for (const m of ['bkash', 'nagad', 'rocket', 'upay']) {
        const v = String(b[m] || '').trim();
        if (v && !/^01[3-9]\d{8,9}$/.test(v)) return json(400, { error: m + ' নম্বর ঠিক নেই' });
        pay[m] = v;
      }
      await env.KV.put('pay', JSON.stringify(pay));
      await logAction(env, 'Payment numbers updated');
      return json(200, { ok: true });
    }

    if (request.method === 'GET' && pathname === '/api/admin/config') {
      return json(200, currentView());
    }

    if (request.method === 'POST' && pathname === '/api/admin/packages') {
      const body = await readJson(request, 128 * 1024);
      const cur = Object.assign({}, (config.prod || {}).ff, { packages: body.packages });
      const prod = Object.assign({}, config.prod, { ff: sanitizeProd(cur) });
      await commit(env, Object.assign({}, config, { prod: prod }), 'Update FF Like packages', [], []);
      return json(200, currentView());
    }

    if (request.method === 'POST' && pathname === '/api/admin/product') {
      const body = await readJson(request, 128 * 1024);
      const p = PRODUCTS.filter(function (x) { return x.key === body.key; })[0];
      if (!p) return json(400, { error: 'প্রোডাক্ট পাওয়া যায়নি' });
      const patch = (body.patch && typeof body.patch === 'object') ? body.patch : {};
      const cur = Object.assign({}, (config.prod || {})[p.key]);
      ['name', 'title', 'pill', 'packages', 'rules'].forEach(function (f) {
        if (!(f in patch)) return;
        if (patch[f] === null || patch[f] === '') delete cur[f]; else cur[f] = patch[f];
      });
      const clean = sanitizeProd(cur);
      const prod = Object.assign({}, config.prod);
      if (Object.keys(clean).length) prod[p.key] = clean; else delete prod[p.key];
      await commit(env, Object.assign({}, config, { prod: Object.keys(prod).length ? prod : null }), 'Update product ' + p.key, [], []);
      return json(200, currentView());
    }

    if (request.method === 'POST' && pathname === '/api/admin/texts') {
      const body = await readJson(request, 32 * 1024);
      const T = Object.assign({}, config.texts);
      Object.keys(body.texts || {}).forEach(function (id) {
        const t = TEXTS.filter(function (x) { return x.id === id; })[0];
        if (!t) throw new Error('ভুল ফিল্ড');
        let v = String(body.texts[id] == null ? '' : body.texts[id]).trim().slice(0, t.max);
        if (t.url) v = cleanUrl(v);
        if (v) T[id] = v; else delete T[id];
      });
      await commit(env, Object.assign({}, config, { texts: Object.keys(T).length ? T : null }), 'Update texts', [], []);
      return json(200, currentView());
    }

    if (request.method === 'POST' && pathname === '/api/admin/upload') {
      const body = await readJson(request, Math.ceil(MAX_UPLOAD_BYTES * 1.4) + 1024);
      if (IMG_KEYS.indexOf(body.kind) === -1) return json(400, { error: 'ভুল ধরন' });
      const kind = IMAGES[body.kind];
      const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(body.dataUrl || ''));
      if (!m) return json(400, { error: 'শুধু PNG, JPG বা WEBP ছবি দিন' });
      const buf = fromB64(m[2]);
      if (buf.length > MAX_UPLOAD_BYTES) return json(413, { error: 'ছবি ৩MB এর বেশি বড়' });
      const ext = detectImage(buf);
      if (!ext) return json(400, { error: 'ছবিটা ঠিক নেই' });
      const fname = kind.prefix + '-' + Date.now() + '.' + ext;
      const old = imgGet(config, body.kind);
      const next = Object.assign({}, config);
      imgSet(next, body.kind, fname);
      await commit(env, next, 'Update ' + kind.prefix, [{ name: fname, buf: buf }], old ? [old] : []);
      return json(200, currentView());
    }

    if (request.method === 'POST' && pathname === '/api/admin/quick') {
      const body = await readJson(request, 8 * 1024);
      const next = Object.assign({}, config, { quick: sanitizeQuick(body.items) });
      await commit(env, next, 'Update quick buttons', [], []);
      return json(200, currentView());
    }

    if (request.method === 'POST' && pathname === '/api/admin/banner') {
      const body = await readJson(request, Math.ceil(MAX_UPLOAD_BYTES * 1.4) + 1024);
      const act = body.action;
      const list = bannerList().slice();
      const add = [], del = [];
      const idx = Number(body.index);
      const readImg = function () {
        const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(body.dataUrl || ''));
        if (!m) throw new Error('শুধু PNG, JPG বা WEBP ছবি দিন');
        const buf = fromB64(m[2]);
        if (buf.length > MAX_UPLOAD_BYTES) throw new Error('ছবি ৩MB এর বেশি বড়');
        const ext = detectImage(buf);
        if (!ext) throw new Error('ছবিটা ঠিক নেই');
        return { name: 'banner-' + Date.now() + '-' + Math.floor(Math.random() * 10000) + '.' + ext, buf: buf };
      };
      const okIdx = function (i) { return Number.isInteger(i) && i >= 0 && i < list.length; };
      if (act === 'add') {
        if (list.length >= MAX_BANNERS) throw new Error('সর্বোচ্চ ' + MAX_BANNERS + 'টি ব্যানার রাখা যাবে');
        const f = readImg(); add.push(f); list.push(f.name);
      } else if (act === 'replace') {
        if (!okIdx(idx)) throw new Error('ব্যানার পাওয়া যায়নি');
        const f = readImg(); add.push(f);
        const old = list[idx]; list[idx] = f.name;
        if (isUploaded(old)) del.push(old);
      } else if (act === 'delete') {
        if (list.length <= 1) throw new Error('কমপক্ষে ১টি ব্যানার রাখতে হবে');
        if (!okIdx(idx)) throw new Error('ব্যানার পাওয়া যায়নি');
        const old = list.splice(idx, 1)[0];
        if (isUploaded(old)) del.push(old);
      } else if (act === 'move') {
        const to = idx + (body.dir === 'up' ? -1 : 1);
        if (!okIdx(idx) || to < 0 || to >= list.length) throw new Error('সরানো যাচ্ছে না');
        const t = list[idx]; list[idx] = list[to]; list[to] = t;
      } else {
        throw new Error('ভুল কাজ');
      }
      const next = Object.assign({}, config, { banners: list });
      await commit(env, next, 'Update banners', add, del);
      return json(200, currentView());
    }

    if (request.method === 'POST' && pathname === '/api/admin/reset') {
      const body = await readJson(request, 4096);
      const next = Object.assign({}, config);
      let del = [];
      if (body.kind === 'packages' || body.kind === 'product') {
        const key = body.kind === 'packages' ? 'ff' : body.key;
        const prod = Object.assign({}, config.prod);
        if (body.kind === 'packages') { const c = Object.assign({}, prod.ff); delete c.packages; if (Object.keys(c).length) prod.ff = c; else delete prod.ff; }
        else delete prod[key];
        next.prod = Object.keys(prod).length ? prod : null;
      } else if (body.kind === 'text') {
        const T = Object.assign({}, config.texts); delete T[body.id];
        next.texts = Object.keys(T).length ? T : null;
      } else if (body.kind === 'quick') {
        next.quick = null;
      } else if (body.kind === 'banners') {
        del = (config.banners || []).filter(isUploaded);
        next.banners = null;
      } else {
        if (IMG_KEYS.indexOf(body.kind) === -1) return json(400, { error: 'ভুল ধরন' });
        const old = imgGet(config, body.kind);
        if (old) del = [old];
        imgSet(next, body.kind, null);
      }
      await commit(env, next, 'Reset ' + String(body.kind), [], del);
      return json(200, currentView());
    }

    return json(404, { error: 'Not found' });
  } catch (e) {
    if (e && e.message === 'too_large') return json(413, { error: 'ডাটা অনেক বড়' });
    if (e && e.message === 'bad_json') return json(400, { error: 'ভুল ডাটা' });
    return json(400, { error: (e && e.message) || 'কিছু একটা সমস্যা হয়েছে' });
  }
}

const TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const image = (body, name, cache) => new Response(body, { headers: { 'Content-Type': TYPES[name.split('.').pop()] || 'application/octet-stream', 'Cache-Control': cache } });

function homePage() {
  const stamp = JSON.stringify(config);
  if (renderCache && renderCache.stamp === stamp) return renderCache.html;
  let html = HOME;
  IMG_KEYS.forEach(function (k) {
    const f = imgGet(config, k);
    if (f) html = html.split(IMAGES[k].file).join('/uploads/' + f);
  });
  renderCache = { stamp: stamp, html: applySiteConfig(html).replace(/<\/body>(?![\s\S]*<\/body>)/, () => TRACK_JS + '</body>') };
  return renderCache.html;
}

export default {
  async fetch(request, env) {
    let pathname;
    try { pathname = decodeURIComponent(new URL(request.url).pathname); }
    catch (e) { return new Response('400 Bad Request', { status: 400 }); }
    // Firebase Auth helper pages, served from our own domain
    if (pathname.startsWith('/__/')) {
      const u = new URL(request.url);
      return fetch(new Request('https://veltrix-topup-bd-1.firebaseapp.com' + u.pathname + u.search, request));
    }
    if (pathname.startsWith('/edit-img/')) {
      const img = await env.KV.getWithMetadata('edit-img:' + pathname.slice(10), 'arrayBuffer');
      return img.value ? new Response(img.value, { headers: { 'Content-Type': img.metadata.type, 'Cache-Control': 'public, max-age=31536000' } }) : new Response('Not found', { status: 404 });
    }
    const name = pathname.slice(1);

    if (Object.hasOwn(ASSETS, name)) return image(ASSETS[name], name, 'public, max-age=3600');
    if (pathname.startsWith('/uploads/')) {
      const file = pathname.slice(9);
      const data = SAFE_FILE.test(file) ? await env.KV.get('up:' + file, 'arrayBuffer') : null;
      return data ? image(data, file, 'public, max-age=31536000, immutable') : new Response('404 Not Found', { status: 404 });
    }
    if (pathname === '/account.js') return new Response(ACCOUNT, { headers: { 'Content-Type': 'application/javascript', 'Cache-Control': 'no-store' } });
    if (request.method === 'POST' && pathname === '/api/track') return track(request, env);
    if (pathname === '/dashboard' || pathname === '/dashboard/') {
      return new Response(DASH, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Frame-Options': 'DENY' } });
    }
    if (pathname === '/developer') return new Response(DEV, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' } });
    if (pathname === '/admin' || pathname === '/admin/') {
      return new Response(ADMIN, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'no-referrer' } });
    }
    if (pathname === '/admin/orders') return Response.redirect(new URL('/dashboard#orders', request.url).href, 302);
    if (request.method === 'POST' && (pathname === '/api/order' || pathname === '/api/pay/start') && !(await firebaseUser(request))) {
      return json(401, { error: 'অর্ডার করতে আগে লগইন করুন' });
    }
    await loadConfig(env);
    if (pathname.startsWith('/api/') && pathname !== '/api/pay/start') return handleApi(request, env, pathname);
    if (pathname === '/api/pay/start' && request.method === 'POST') {
      try { return await startPayment(request, env); } catch (e) { console.log('pay', e.message); return json(502, { error: 'পেমেন্ট শুরু করা যায়নি' }); }
    }
    if (pathname.startsWith('/pay/return/')) {
      try { return await payReturn(request, env, pathname.slice(12)); } catch (e) { console.log('pay', e.message); return note('যাচাই করা যায়নি', 'পাতাটি রিফ্রেশ করুন।'); }
    }
    const shop = await getSettings(env);
    if (shop.maintenance) return new Response('<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>VELTRIX TOPUP BD</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;text-align:center;background:#0b1736;color:#fff;font-family:sans-serif;padding:20px"><div><h1>VELTRIX TOPUP BD 💎</h1><p>' + esc(shop.message || 'সাইট রক্ষণাবেক্ষণে আছে। একটু পরে আবার আসুন।') + '</p></div>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
    let page = homePage().replace('</footer>', () => CREDIT + '</footer>');
    const cats = await getCats(env);
    if (cats.length) {
      const at = page.indexOf('</main>', page.indexOf('id="homeView"'));
      page = page.slice(0, at) + catsHtml(cats) + page.slice(at);
    }
    const pay = await getPay(env);
    if (gatewayOn(env)) pay.gateway = 1;
    if (Object.values(pay).some(Boolean)) page = page.replace(/<\/body>(?![\s\S]*<\/body>)/, () => '<script>window.__PAY=' + JSON.stringify(pay) + ';window.__METHODS=' + JSON.stringify(PAYMENTS) + '</script>' + CHECKOUT + '</body>');
    if (!new URL(request.url).searchParams.has('nocode')) {
      const edits = JSON.stringify((await env.KV.get('edits', 'json')) || []).replace(/</g, '\\u003c');
      page = page.replace(/<\/body>(?![\s\S]*<\/body>)/, () => '<script>window.__EDITS=' + edits + '</script>' + EDITOR + '</body>');
    }
    // open the shop with ?nocode to skip custom code if a snippet breaks the page
    const code = !new URL(request.url).searchParams.has('nocode') && (await env.KV.get('code', 'json'));
    if (code && code.head) page = page.replace('</head>', () => code.head + '</head>');
    if (code && code.body) page = page.replace(/<\/body>(?![\s\S]*<\/body>)/, () => code.body + '</body>');
    return new Response(page, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' } });
  }
};
