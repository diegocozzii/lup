const STORAGE_KEY = '@lup_subs_v1';
const USER_NAME_KEY = '@lup_username_v1';
const THEME_PREF_KEY = '@lup_themepref_v1';
const NOTIFIED_KEY = '@lup_notified_log_v1';

const VAPID_PUBLIC_KEY = 'BFO3odmUmmkKZqbXQT1kjm1Tcfq0IZMSXzlFG5GOMTEHfhuqe6TtmDM3j6VuwLgyoEVPz--BTAUisyQvwtYAt6Q';
const PUSH_SYNC_URL = 'https://lup-push.diego-cozzi05.workers.dev/sync';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

async function syncPushSubscriptions() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    const reg = await navigator.serviceWorker.ready;
    let pushSub = await reg.pushManager.getSubscription();
    if (!pushSub) {
      pushSub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
      });
    }

    await fetch(PUSH_SYNC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: pushSub,
        subscriptions: state.subscriptions.map((s) => ({
          id: s.id,
          name: s.name,
          price: s.price,
          nextDate: s.nextDate,
          reminderDays: Number(s.reminderDays ?? 1),
          reminderTime: s.reminderTime || '09:00'
        }))
      })
    });
  } catch (err) {
    console.warn('Push sync error:', err);
  }
}

const KNOWN_SERVICES = [
  { keywords: ['netflix'], name: 'Netflix', plan: 'Standard', icon: 'film-outline', price: '13.99', category: 'Intrattenimento', color: '#E50914', domain: 'netflix.com', manageUrl: 'https://www.netflix.com/youraccount' },
  { keywords: ['spotify'], name: 'Spotify', plan: 'Premium individuale', icon: 'musical-notes-outline', price: '10.99', category: 'Musica', color: '#1DB954', domain: 'spotify.com', manageUrl: 'https://www.spotify.com/account/subscription/' },
  { keywords: ['icloud', 'apple'], name: 'iCloud+', plan: '200 GB', icon: 'cloud-outline', price: '2.99', category: 'Cloud & Tech', color: '#0A84FF', domain: 'icloud.com', manageUrl: 'https://apps.apple.com/account/subscriptions' },
  { keywords: ['prime', 'amazon'], name: 'Prime', plan: 'Annuale', icon: 'cube-outline', price: '49.90', category: 'Intrattenimento', color: '#00A8E1', domain: 'amazon.it', manageUrl: 'https://www.amazon.it/mc' },
  { keywords: ['chatgpt', 'openai'], name: 'ChatGPT Plus', plan: 'Plus', icon: 'sparkles-outline', price: '22.00', category: 'AI & Lavoro', color: '#10A37F', domain: 'openai.com', manageUrl: 'https://chatgpt.com/#settings/Subscription' },
  { keywords: ['disney', 'disney+'], name: 'Disney+', plan: 'Standard', icon: 'tv-outline', price: '9.99', category: 'Intrattenimento', color: '#113CCF', domain: 'disneyplus.com', manageUrl: 'https://www.disneyplus.com/account/subscription' },
  { keywords: ['youtube'], name: 'YouTube Premium', plan: 'Individuale', icon: 'play-circle-outline', price: '11.99', category: 'Intrattenimento', color: '#FF0000', domain: 'youtube.com', manageUrl: 'https://www.youtube.com/paid_memberships' },
  { keywords: ['dazn'], name: 'DAZN', plan: 'Standard', icon: 'football-outline', price: '34.99', category: 'Salute & Sport', color: '#F5A623', domain: 'dazn.com', manageUrl: 'https://www.dazn.com/myaccount' },
  { keywords: ['playstation', 'ps plus', 'psn'], name: 'PlayStation Plus', plan: 'Essential', icon: 'game-controller-outline', price: '8.99', category: 'Intrattenimento', color: '#00439C', domain: 'playstation.com', manageUrl: 'https://store.playstation.com/' },
  { keywords: ['xbox', 'game pass'], name: 'Xbox Game Pass', plan: 'Ultimate', icon: 'hardware-chip-outline', price: '14.99', category: 'Intrattenimento', color: '#107C10', domain: 'xbox.com', manageUrl: 'https://account.microsoft.com/services' },
  { keywords: ['claude', 'anthropic'], name: 'Claude Pro', plan: 'Pro', icon: 'hardware-chip-outline', price: '21.96', category: 'AI & Lavoro', color: '#D97757', domain: 'claude.ai', manageUrl: 'https://claude.ai/settings/billing' },
  { keywords: ['palestra', 'gym', 'fitness'], name: 'Palestra', plan: 'Mensile', icon: 'barbell-outline', price: '39.90', category: 'Salute & Sport', color: '#FF9F0A', domain: '', manageUrl: '' }
];

const COLORS = ['#1DB954', '#E50914', '#0A84FF', '#00A8E1', '#A855F7', '#FF9F0A'];
const CATEGORIES = ['Intrattenimento', 'Musica', 'Cloud & Tech', 'AI & Lavoro', 'Salute & Sport', 'Altro'];
const CYCLE_OPTIONS = [
  { value: 'monthly', label: 'Mensile' },
  { value: 'yearly', label: 'Annuale' },
  { value: 'weekly', label: 'Settimanale' }
];
const REMINDER_OPTIONS = [
  { value: 0, label: 'Il giorno stesso' },
  { value: 1, label: '1 giorno prima' },
  { value: 3, label: '3 giorni prima' },
  { value: 7, label: '7 giorni prima' }
];
const MONTHS_IT = ['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];
const DAYS_SHORT_IT = ['L','M','M','G','V','S','D'];

function matchKnownService(inputName) {
  if (!inputName) return null;
  const lower = inputName.trim().toLowerCase();
  return KNOWN_SERVICES.find((s) => s.keywords.some((k) => lower.includes(k))) || null;
}

function getTodayDateString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function getDefaultDateString(daysToAdd = 7) {
  const d = new Date();
  d.setDate(d.getDate() + daysToAdd);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function getDaysUntil(dateStr) {
  const today = new Date(); today.setHours(0,0,0,0);
  const target = new Date(dateStr + 'T00:00:00');
  if (isNaN(target.getTime())) return 0;
  return Math.ceil((target - today) / 86400000);
}

function formatDateLongIT(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d.getTime())) return dateStr;
  return `${d.getDate()} ${MONTHS_IT[d.getMonth()].toLowerCase()} ${d.getFullYear()}`;
}

function formatHeaderTodayIT() {
  const d = new Date();
  const days = ['DOMENICA','LUNEDÌ','MARTEDÌ','MERCOLEDÌ','GIOVEDÌ','VENERDÌ','SABATO'];
  return `${days[d.getDay()]} ${d.getDate()} ${MONTHS_IT[d.getMonth()].toUpperCase()}`;
}

function formatCurrency(val) {
  return `${Number(val || 0).toFixed(2).replace('.', ',')} €`;
}

function getMonthlyCost(sub) {
  const p = parseFloat(sub.price) || 0;
  if (sub.cycle === 'yearly') return p / 12;
  if (sub.cycle === 'weekly') return p * 4.33;
  return p;
}

function escapeHtml(str = '') {
  return String(str).replace(/[&<>"']/g, (m) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
}

function tintedStyle(color, strength = 22) {
  const c = /^#[0-9a-f]{6}$/i.test(color || '') ? color : '#0A84FF';
  return `background: color-mix(in srgb, ${c} ${strength}%, var(--card)); border-color: color-mix(in srgb, ${c} 42%, var(--border));`;
}

const state = {
  activeTab: 'home',
  themePref: localStorage.getItem(THEME_PREF_KEY) || 'system',
  userName: localStorage.getItem(USER_NAME_KEY) || '',
  subscriptions: [],
  selectedSlice: null,
  detailSubId: null,
  editingId: null,
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth(),
  calSelectedDate: getTodayDateString(),
  form: null
};

function isDarkTheme() {
  if (state.themePref === 'dark') return true;
  if (state.themePref === 'light') return false;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function applyTheme() {
  document.body.classList.toggle('dark', isDarkTheme());
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 2800);
}

function updateNotifBanner() {
  const banner = document.getElementById('notif-banner');
  if (!('Notification' in window)) {
    banner.classList.add('hidden');
    return;
  }
  if (Notification.permission === 'default') {
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
}

async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    showToast('Notifiche non supportate su questo browser.');
    return;
  }
  const perm = await Notification.requestPermission();
  updateNotifBanner();
  if (perm === 'granted') {
    showToast('Notifiche di lup attivate!');
    checkDueRenewalsNotifications();
    syncPushSubscriptions();
  } else {
    showToast('Permesso notifiche non concesso.');
  }
}

async function triggerBrowserNotification(title, body, tag = 'lup-renewal') {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg && reg.showNotification) {
      await reg.showNotification(title, {
        body,
        icon: './assets/icon-192.png',
        badge: './assets/icon-192.png',
        tag
      });
      return;
    }
  } catch (_) {}
  new Notification(title, { body, icon: './assets/icon-192.png', tag });
}

function checkDueRenewalsNotifications() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const now = new Date();
  const todayStr = getTodayDateString();
  const nowHHMM = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
  let log = {};
  try { log = JSON.parse(localStorage.getItem(NOTIFIED_KEY) || '{}'); } catch (_) {}

  let changed = false;
  state.subscriptions.forEach((sub) => {
    const reminderDays = Number(sub.reminderDays ?? 1);
    const target = new Date(sub.nextDate + 'T00:00:00');
    if (isNaN(target.getTime())) return;
    target.setDate(target.getDate() - reminderDays);
    const triggerDateStr = `${target.getFullYear()}-${String(target.getMonth()+1).padStart(2,'0')}-${String(target.getDate()).padStart(2,'0')}`;
    const timeStr = sub.reminderTime || '09:00';
    const key = `${sub.id}_${triggerDateStr}_${timeStr}`;

    if (triggerDateStr === todayStr && nowHHMM >= timeStr && !log[key]) {
      const whenLabel = reminderDays === 0 ? 'oggi' : reminderDays === 1 ? 'domani' : `tra ${reminderDays} giorni`;
      triggerBrowserNotification(`Rinnovo ${sub.name}`, `Addebito di ${formatCurrency(sub.price)} previsto ${whenLabel}.`, key);
      log[key] = true;
      changed = true;
    }
  });

  if (changed) {
    localStorage.setItem(NOTIFIED_KEY, JSON.stringify(log));
  }
}

function testSingleNotification(sub) {
  if (!('Notification' in window)) {
    showToast('Notifiche non supportate.');
    return;
  }
  if (Notification.permission !== 'granted') {
    requestNotificationPermission();
    return;
  }
  showToast('Test notifica tra 3 secondi...');
  setTimeout(() => {
    triggerBrowserNotification(
      `Promemoria ${sub.name}`,
      `Test avviso: rinnovo di ${formatCurrency(sub.price)} il ${formatDateLongIT(sub.nextDate)}.`,
      `test-${sub.id}-${Date.now()}`
    );
  }, 3000);
}

function loadSubscriptions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const today = new Date(); today.setHours(0,0,0,0);
    let updated = false;
    state.subscriptions = parsed.map((sub) => {
      let target = new Date(sub.nextDate + 'T00:00:00');
      if (isNaN(target.getTime())) return sub;
      if (target < today) {
        updated = true;
        while (target < today) {
          if (sub.cycle === 'yearly') target.setFullYear(target.getFullYear()+1);
          else if (sub.cycle === 'weekly') target.setDate(target.getDate()+7);
          else target.setMonth(target.getMonth()+1);
        }
        return {
          ...sub,
          nextDate: `${target.getFullYear()}-${String(target.getMonth()+1).padStart(2,'0')}-${String(target.getDate()).padStart(2,'0')}`
        };
      }
      return sub;
    });
    if (updated) saveSubscriptions();
  } catch (e) {
    console.error(e);
  }
}

function saveSubscriptions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.subscriptions));
}

function ionIconHtml(name, extraStyle = '') {
  const safe = /^[a-z0-9-]+$/i.test(name || '') ? name : 'card-outline';
  return `<ion-icon name="${escapeHtml(safe)}" style="${extraStyle}"></ion-icon>`;
}

function badgeHtml(sub, size = 42) {
  const matched = matchKnownService(sub?.name);
  const domain = sub?.domain || matched?.domain || '';
  const color = sub?.color || matched?.color || '#0A84FF';
  const iconName = matched?.icon || sub?.icon || 'card-outline';
  const logoUrl = domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128` : '';
  const radius = Math.round(size * 0.28);

  if (sub?.customIcon) {
    return `
      <span class="badge" style="width:${size}px;height:${size}px;border-radius:${radius}px;background:${color}22;">
        <img src="${sub.customIcon}" alt="" style="width:100%;height:100%;object-fit:cover;" />
      </span>
    `;
  }

  return `
    <span class="badge" style="width:${size}px;height:${size}px;border-radius:${radius}px;background:${color}18;color:${color};font-size:${Math.round(size*0.52)}px;">
      ${logoUrl ? `<img src="${logoUrl}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';" /><span style="display:none">${ionIconHtml(iconName)}</span>` : `${ionIconHtml(iconName)}`}
    </span>
  `;
}

function handlePhotoFile(file, cb) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const size = 160;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const scale = Math.max(size / img.width, size / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
      cb(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function calendarHtml({ year, month, selectedDate, renewalsMap = {}, idPrefix = 'cal' }) {
  const firstDay = new Date(year, month, 1).getDay();
  const offset = firstDay === 0 ? 6 : firstDay - 1;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  let cells = '';
  for (let i = 0; i < offset; i++) cells += '<div></div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const isSel = dateStr === selectedDate;
    const subs = renewalsMap[dateStr] || [];
    const dots = subs.slice(0,3).map((s) => `<span class="cal-dot" style="background:${s.color || '#1DB954'}"></span>`).join('');
    cells += `
      <div class="cal-cell" data-cal-date="${dateStr}" data-cal-prefix="${idPrefix}">
        <div class="cal-day ${isSel ? 'selected' : (subs.length ? 'has-renewal' : '')}">${d}</div>
        <div class="cal-dots">${dots}</div>
      </div>
    `;
  }

  return `
    <div class="cal-header">
      <button class="cal-nav" data-cal-delta="-1" data-cal-prefix="${idPrefix}" type="button"><ion-icon name="chevron-back-outline"></ion-icon></button>
      <div class="cal-title">${MONTHS_IT[month]} ${year}</div>
      <button class="cal-nav" data-cal-delta="1" data-cal-prefix="${idPrefix}" type="button"><ion-icon name="chevron-forward-outline"></ion-icon></button>
    </div>
    <div class="cal-grid">
      ${DAYS_SHORT_IT.map((d) => `<div class="cal-dow">${d}</div>`).join('')}
      ${cells}
    </div>
  `;
}

function donutHtml(items, totalMonthly, selectedIndex) {
  const size = 186, stroke = 20, r = (size - stroke)/2 - 4, c = 2 * Math.PI * r;
  let cum = 0;
  let circles = `<circle cx="93" cy="93" r="${r}" stroke="var(--pill-bg)" stroke-width="${stroke}" fill="none" />`;

  items.forEach((it, idx) => {
    const pct = totalMonthly > 0 ? it.value / totalMonthly : 0;
    const gap = items.length > 1 ? 4 : 0;
    const len = Math.max(0, pct * c - gap);
    const offset = -cum * c;
    cum += pct;
    const isSel = selectedIndex === idx;
    const dimmed = selectedIndex !== null && !isSel;
    circles += `
      <circle class="donut-slice" data-slice="${idx}" cx="93" cy="93" r="${r}"
        stroke="${it.color}" stroke-width="${isSel ? 25 : stroke}" stroke-opacity="${dimmed ? 0.28 : 1}"
        stroke-dasharray="${len} ${c}" stroke-dashoffset="${offset}" stroke-linecap="round"
        fill="none" transform="rotate(-90 93 93)" style="cursor:pointer" />
    `;
  });

  const sel = selectedIndex !== null && items[selectedIndex] ? items[selectedIndex] : null;
  const pct = sel && totalMonthly > 0 ? Math.round((sel.value / totalMonthly) * 100) : 0;

  return `
    <div class="donut-wrap">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${circles}</svg>
      <div class="donut-center" id="donut-reset">
        <div class="donut-label">${sel ? escapeHtml(sel.label.toUpperCase()) : 'MENSILE MEDIA'}</div>
        <div class="donut-val">${formatCurrency(sel ? sel.value : totalMonthly)}</div>
        <div class="donut-sub" style="color:${sel ? sel.color : 'var(--text-secondary)'}">
          ${items.length === 0 ? 'Nessun dato' : (sel ? `${pct}% del totale` : `${items.length} attivi`)}
        </div>
      </div>
    </div>
  `;
}

function render() {
  applyTheme();
  const main = document.getElementById('main-scroll');
  const subs = state.subscriptions;
  const totalMonthly = subs.reduce((a, s) => a + getMonthlyCost(s), 0);
  const totalYearly = totalMonthly * 12;
  const sorted = [...subs].sort((a, b) => getDaysUntil(a.nextDate) - getDaysUntil(b.nextDate));
  const nextSub = sorted[0] || null;

  const tabIcons = {
    home: ['home', 'home-outline'],
    subs: ['layers', 'layers-outline'],
    renewals: ['calendar', 'calendar-outline']
  };
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    const isAct = btn.dataset.tab === state.activeTab;
    btn.classList.toggle('active', isAct);
    const pair = tabIcons[btn.dataset.tab];
    const ic = btn.querySelector('ion-icon');
    if (pair && ic) ic.setAttribute('name', isAct ? pair[0] : pair[1]);
  });

  if (state.activeTab === 'home') {
    const themeIcon = state.themePref === 'system' ? '<ion-icon name="contrast-outline"></ion-icon>' : (isDarkTheme() ? '<ion-icon name="moon-outline"></ion-icon>' : '<ion-icon name="sunny-outline"></ion-icon>');
    main.innerHTML = `
      <div class="top-header">
        <div>
          <div class="date-overline">${formatHeaderTodayIT()}</div>
          <h1 class="page-title" id="edit-name-btn">${state.userName ? `Ciao, ${escapeHtml(state.userName)}` : 'Ciao!'}</h1>
        </div>
        <div class="header-actions">
          <button class="circle-btn" id="cycle-theme-btn" title="Tema" type="button">${themeIcon}</button>
          <button class="circle-btn" id="open-add-btn" title="Nuovo abbonamento" type="button"><ion-icon name="add-outline"></ion-icon></button>
        </div>
      </div>

      <div class="hero-sub">Spesa mensile media</div>
      <div class="hero-price">${formatCurrency(totalMonthly)}</div>
      <div class="hero-yearly">${formatCurrency(totalYearly)} stimati all'anno</div>
      <div class="count-pill">${subs.length === 1 ? '1 abbonamento attivo' : `${subs.length} abbonamenti attivi`}</div>

      <div class="section-block">
        <h2 class="section-heading">Il prossimo rinnovo</h2>
        ${nextSub ? `
          <div class="next-card" data-detail-id="${nextSub.id}" style="${tintedStyle(nextSub.color, 24)}">
            <div class="row-left">
              ${badgeHtml(nextSub, 44)}
              <div>
                <div class="item-title">${escapeHtml(nextSub.name)}</div>
                <div class="item-sub">${getDaysUntil(nextSub.nextDate) === 0 ? 'Oggi, ' : (getDaysUntil(nextSub.nextDate) === 1 ? 'Domani, ' : '')}${formatDateLongIT(nextSub.nextDate)}</div>
              </div>
            </div>
            <div class="item-price">${formatCurrency(nextSub.price)}</div>
          </div>
        ` : `<div class="empty-box">Nessun rinnovo programmato. Tocca + in alto per iniziare.</div>`}
      </div>

      <div class="section-block">
        <div class="section-header-row">
          <h2 class="section-heading" style="margin:0">I tuoi abbonamenti</h2>
          ${subs.length ? `<button class="link-btn" id="go-subs-btn" type="button">Mostra tutti</button>` : ''}
        </div>
        ${sorted.length ? `
          <div class="colored-stack">
            ${sorted.map((s) => `
              <div class="list-row colored-row" data-detail-id="${s.id}" style="${tintedStyle(s.color, 20)}">
                <div class="row-left">
                  ${badgeHtml(s, 42)}
                  <div>
                    <div class="item-title">${escapeHtml(s.name)}</div>
                    <div class="item-sub">${escapeHtml(s.plan || s.category)}</div>
                  </div>
                </div>
                <div class="row-right-col">
                  <div class="item-price">${formatCurrency(s.price)}</div>
                  <div class="item-cycle">${s.cycle === 'yearly' ? "all'anno" : (s.cycle === 'weekly' ? 'a sett.' : 'al mese')}</div>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `<div class="empty-box" id="empty-add-btn">+ Aggiungi il tuo primo abbonamento</div>`}
      </div>
    `;
  } else if (state.activeTab === 'subs') {
    const chartItems = [...subs]
      .map((s) => ({ id: s.id, label: s.name, sub: s, value: getMonthlyCost(s), color: s.color || '#1DB954' }))
      .sort((a, b) => b.value - a.value);
    const selItem = state.selectedSlice !== null ? chartItems[state.selectedSlice] : null;

    main.innerHTML = `
      <div class="top-header">
        <div>
          <div class="date-overline">ANALISI SPESE</div>
          <h1 class="page-title">Abbonamenti</h1>
        </div>
        <button class="circle-btn" id="open-add-btn" type="button"><ion-icon name="add-outline"></ion-icon></button>
      </div>

      <div class="chart-card">
        ${donutHtml(chartItems, totalMonthly, state.selectedSlice)}
        ${selItem ? `
          <div class="slice-banner" data-detail-id="${selItem.sub.id}" style="${tintedStyle(selItem.sub.color, 28)}">
            <div class="row-left">
              ${badgeHtml(selItem.sub, 38)}
              <div>
                <div class="item-title">${escapeHtml(selItem.sub.name)}</div>
                <div class="item-sub">Rinnovo: ${formatDateLongIT(selItem.sub.nextDate)}</div>
              </div>
            </div>
            <div class="item-price">${formatCurrency(selItem.sub.price)} ›</div>
          </div>
        ` : ''}
      </div>

      <div class="section-block">
        <h2 class="section-heading">Tutti i servizi (${subs.length})</h2>
        ${chartItems.length ? `
          <div class="colored-stack">
            ${chartItems.map((it) => {
              const pct = totalMonthly > 0 ? Math.round((it.value / totalMonthly) * 100) : 0;
              return `
                <div class="list-row colored-row" data-detail-id="${it.sub.id}" style="${tintedStyle(it.sub.color, 22)}">
                  <div class="row-left">
                    ${badgeHtml(it.sub, 42)}
                    <div>
                      <div class="item-title">${escapeHtml(it.sub.name)}</div>
                      <div class="item-sub">${escapeHtml(it.sub.category)} • ${pct}% del totale</div>
                    </div>
                  </div>
                  <div class="row-right-col">
                    <div class="item-price">${formatCurrency(it.sub.price)}</div>
                    <div class="item-cycle">${it.sub.cycle === 'yearly' ? "all'anno" : 'al mese'}</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `<div class="empty-box">Nessun abbonamento attivo al momento.</div>`}
      </div>
    `;
  } else if (state.activeTab === 'renewals') {
    const map = {};
    subs.forEach((s) => { (map[s.nextDate] = map[s.nextDate] || []).push(s); });
    const daySubs = map[state.calSelectedDate] || [];
    const dayTotal = daySubs.reduce((a, s) => a + parseFloat(s.price || 0), 0);

    main.innerHTML = `
      <div class="top-header">
        <div>
          <div class="date-overline">SCADENZIARIO</div>
          <h1 class="page-title">Rinnovi</h1>
        </div>
        <button class="circle-btn" id="open-add-btn" type="button"><ion-icon name="add-outline"></ion-icon></button>
      </div>

      <div class="chart-card">
        ${calendarHtml({ year: state.calYear, month: state.calMonth, selectedDate: state.calSelectedDate, renewalsMap: map, idPrefix: 'main' })}
      </div>

      <div class="section-block">
        <div class="section-header-row">
          <h2 class="section-heading" style="margin:0">${formatDateLongIT(state.calSelectedDate)}</h2>
          ${dayTotal > 0 ? `<div class="item-price">Totale: ${formatCurrency(dayTotal)}</div>` : ''}
        </div>
        ${daySubs.length ? `
          <div class="colored-stack">
            ${daySubs.map((s) => `
              <div class="list-row colored-row" data-detail-id="${s.id}" style="${tintedStyle(s.color, 22)}">
                <div class="row-left">
                  ${badgeHtml(s, 42)}
                  <div>
                    <div class="item-title">${escapeHtml(s.name)}</div>
                    <div class="item-sub">Promemoria: ${s.reminderDays === 0 ? 'Giorno stesso' : `${s.reminderDays}g prima`} (${s.reminderTime || '09:00'})</div>
                  </div>
                </div>
                <div class="item-price">${formatCurrency(s.price)}</div>
              </div>
            `).join('')}
          </div>
        ` : `<div class="empty-box">Nessun addebito previsto in questa data.</div>`}
      </div>
    `;
  }

  bindMainEvents();
}

function bindMainEvents() {
  document.getElementById('open-add-btn')?.addEventListener('click', () => openForm(null));
  document.getElementById('empty-add-btn')?.addEventListener('click', () => openForm(null));
  document.getElementById('go-subs-btn')?.addEventListener('click', () => { state.activeTab = 'subs'; render(); });
  document.getElementById('edit-name-btn')?.addEventListener('click', () => openNameModal(false));
  document.getElementById('cycle-theme-btn')?.addEventListener('click', () => {
    state.themePref = state.themePref === 'system' ? 'dark' : (state.themePref === 'dark' ? 'light' : 'system');
    localStorage.setItem(THEME_PREF_KEY, state.themePref);
    render();
  });

  document.querySelectorAll('[data-detail-id]').forEach((el) => {
    el.addEventListener('click', () => openDetail(el.dataset.detailId));
  });

  document.querySelectorAll('.donut-slice').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = Number(el.dataset.slice);
      state.selectedSlice = state.selectedSlice === idx ? null : idx;
      render();
    });
  });
  document.getElementById('donut-reset')?.addEventListener('click', () => { state.selectedSlice = null; render(); });

  document.querySelectorAll('[data-cal-delta]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const delta = Number(btn.dataset.calDelta);
      let m = state.calMonth + delta, y = state.calYear;
      if (m < 0) { m = 11; y--; } else if (m > 11) { m = 0; y++; }
      state.calMonth = m; state.calYear = y;
      render();
    });
  });
  document.querySelectorAll('[data-cal-date]').forEach((cell) => {
    cell.addEventListener('click', () => {
      state.calSelectedDate = cell.dataset.calDate;
      render();
    });
  });
}

function openDetail(id) {
  const sub = state.subscriptions.find((s) => s.id === id);
  if (!sub) return;
  state.detailSubId = id;
  const modal = document.getElementById('detail-modal');
  const box = document.getElementById('detail-content');

  box.innerHTML = `
    <div class="modal-topbar">
      <button class="circle-btn" id="close-detail-btn" type="button"><ion-icon name="chevron-back-outline"></ion-icon></button>
      <div class="modal-title">Abbonamento</div>
      <button class="circle-btn" id="edit-detail-btn" type="button"><ion-icon name="create-outline"></ion-icon></button>
    </div>

    <div style="text-align:center;margin:12px 0;">
      <div style="display:flex;justify-content:center;margin-bottom:14px;">${badgeHtml(sub, 80)}</div>
      <div style="font-size:28px;font-weight:800;">${escapeHtml(sub.name)}</div>
      <div class="item-sub">${escapeHtml(sub.plan || sub.category)}</div>
      <div style="font-size:38px;font-weight:800;margin-top:14px;">${formatCurrency(sub.price)}</div>
      <div class="item-sub">${sub.cycle === 'yearly' ? "all'anno" : (sub.cycle === 'weekly' ? 'a settimana' : 'al mese')}</div>
    </div>

    <div class="highlight-card" style="${tintedStyle(sub.color, 24)}">
      <div class="info-row">
        <div>
          <div class="item-sub">Prossimo rinnovo</div>
          <div class="item-title">${formatDateLongIT(sub.nextDate)}</div>
        </div>
      </div>
      <div class="info-divider"></div>
      <div class="info-row">
        <div>
          <div class="item-sub">Promemoria</div>
          <div class="item-title">${sub.reminderDays === 0 ? `Il giorno stesso, ${sub.reminderTime || '09:00'}` : `${sub.reminderDays} ${sub.reminderDays === 1 ? 'giorno' : 'giorni'} prima, ${sub.reminderTime || '09:00'}`}</div>
        </div>
        <button class="test-btn" id="test-notif-btn" type="button"><ion-icon name="paper-plane-outline"></ion-icon> Testa</button>
      </div>
    </div>

    <div class="grouped-card" style="margin-top:14px;">
      <div class="form-row"><span class="form-label">Categoria</span><strong>${escapeHtml(sub.category)}</strong></div>
      <div class="form-row"><span class="form-label">Data di inizio</span><strong>${formatDateLongIT(sub.startDate || sub.nextDate)}</strong></div>
      <div class="form-row"><span class="form-label">Frequenza</span><strong>${sub.cycle === 'yearly' ? 'Annuale' : (sub.cycle === 'weekly' ? 'Settimanale' : 'Mensile')}</strong></div>
    </div>

    <button class="btn-primary" id="edit-detail-main-btn" type="button">Modifica abbonamento</button>
    <button class="btn-link" id="open-manage-btn" type="button">Gestisci sul sito di ${escapeHtml(sub.name)} <ion-icon name="open-outline"></ion-icon></button>
    <button class="btn-danger" id="delete-detail-btn" type="button">Disattiva il monitoraggio</button>
  `;

  modal.classList.remove('hidden');
  document.getElementById('close-detail-btn').onclick = () => modal.classList.add('hidden');
  document.getElementById('edit-detail-btn').onclick = () => { modal.classList.add('hidden'); openForm(sub); };
  document.getElementById('edit-detail-main-btn').onclick = () => { modal.classList.add('hidden'); openForm(sub); };
  document.getElementById('test-notif-btn').onclick = () => testSingleNotification(sub);
  document.getElementById('open-manage-btn').onclick = () => {
    const m = matchKnownService(sub.name);
    let url = sub.manageUrl || m?.manageUrl || (sub.domain ? `https://${sub.domain}` : `https://www.google.com/search?q=gestisci+abbonamento+${encodeURIComponent(sub.name)}`);
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
    window.open(url, '_blank', 'noopener,noreferrer');
  };
  document.getElementById('delete-detail-btn').onclick = () => {
    if (!confirm(`Vuoi rimuovere ${sub.name} da lup?`)) return;
    state.subscriptions = state.subscriptions.filter((s) => s.id !== sub.id);
    state.selectedSlice = null;
    saveSubscriptions();
    syncPushSubscriptions();
    modal.classList.add('hidden');
    render();
    showToast(`${sub.name} rimosso.`);
  };
}

function openForm(sub) {
  const defDate = sub?.nextDate || getDefaultDateString(7);
  const dObj = new Date(defDate + 'T00:00:00');
  state.form = {
    id: sub?.id || null,
    name: sub?.name || '',
    plan: sub?.plan || '',
    icon: sub?.icon || 'tv-outline',
    customIcon: sub?.customIcon || '',
    price: sub ? String(sub.price) : '',
    cycle: sub?.cycle || 'monthly',
    nextDate: defDate,
    startDate: sub?.startDate || getTodayDateString(),
    reminderDays: sub?.reminderDays ?? 1,
    reminderTime: sub?.reminderTime || '09:00',
    category: sub?.category || 'Intrattenimento',
    color: sub?.color || '#1DB954',
    domain: sub?.domain || '',
    manageUrl: sub?.manageUrl || '',
    picker: null,
    pickerYear: isNaN(dObj.getTime()) ? new Date().getFullYear() : dObj.getFullYear(),
    pickerMonth: isNaN(dObj.getTime()) ? new Date().getMonth() : dObj.getMonth()
  };
  renderForm();
  document.getElementById('form-modal').classList.remove('hidden');
}

function renderForm() {
  const f = state.form;
  const modal = document.getElementById('form-modal');
  const box = document.getElementById('form-content');

  box.innerHTML = `
    <div class="modal-topbar">
      <button class="circle-btn" id="close-form-btn" type="button"><ion-icon name="chevron-back-outline"></ion-icon></button>
      <div class="modal-title">${f.id ? 'Modifica abbonamento' : 'Nuovo abbonamento'}</div>
      <button class="btn-ghost" id="save-form-top-btn" style="color:var(--text-primary);font-weight:700;" type="button">Salva</button>
    </div>

    <div class="presets-row">
      <button class="preset-pill preset-custom" id="preset-custom-btn" type="button">
        <ion-icon name="add-circle-outline"></ion-icon> <span>Nuovo personalizzato</span>
      </button>
      ${KNOWN_SERVICES.map((p) => `
        <button class="preset-pill" data-preset="${escapeHtml(p.name)}" type="button">
          ${badgeHtml(p, 22)} <span>${escapeHtml(p.name)}</span>
        </button>
      `).join('')}
    </div>

    <div class="grouped-card">
      <div class="form-row">
        <span class="form-label">Servizio</span>
        <input id="f-name" class="text-input" value="${escapeHtml(f.name)}" placeholder="Es. Netflix, Spotify, Custom..." />
      </div>
      <div class="form-row">
        <span class="form-label">Piano</span>
        <input id="f-plan" class="text-input" value="${escapeHtml(f.plan)}" placeholder="Es. Standard, 200 GB" />
      </div>
      <div class="form-row">
        <span class="form-label">Importo (€)</span>
        <input id="f-price" class="text-input" inputmode="decimal" value="${escapeHtml(f.price)}" placeholder="13,99" />
      </div>

      <div class="form-row">
        <span class="form-label">Foto app</span>
        <div class="photo-controls">
          ${f.customIcon ? `<img src="${f.customIcon}" alt="Anteprima" class="photo-preview" />` : ''}
          <label class="photo-upload-btn" for="f-photo">
            ${f.customIcon ? 'Cambia foto' : 'Carica foto'}
          </label>
          <input id="f-photo" type="file" accept="image/*" style="display:none" />
          ${f.customIcon ? `<button class="btn-ghost" id="remove-photo-btn" type="button">Rimuovi</button>` : ''}
        </div>
      </div>

      <div class="form-row" data-pick="cycle" style="cursor:pointer">
        <span class="form-label">Frequenza</span>
        <strong>${CYCLE_OPTIONS.find((o) => o.value === f.cycle)?.label || 'Mensile'} ▾</strong>
      </div>
      ${f.picker === 'cycle' ? `
        <div class="inline-options">
          ${CYCLE_OPTIONS.map((o) => `<button class="chip ${f.cycle===o.value?'active':''}" data-val-cycle="${o.value}" type="button">${o.label}</button>`).join('')}
        </div>
      ` : ''}

      <div class="form-row" data-pick="category" style="cursor:pointer">
        <span class="form-label">Categoria</span>
        <strong>${escapeHtml(f.category)} ▾</strong>
      </div>
      ${f.picker === 'category' ? `
        <div class="inline-options">
          ${CATEGORIES.map((c) => `<button class="chip ${f.category===c?'active':''}" data-val-cat="${escapeHtml(c)}" type="button">${escapeHtml(c)}</button>`).join('')}
        </div>
      ` : ''}

      <div class="form-row" data-pick="reminder" style="cursor:pointer">
        <span class="form-label">Promemoria</span>
        <strong>${REMINDER_OPTIONS.find((o) => o.value === f.reminderDays)?.label || `${f.reminderDays} giorni prima`} ▾</strong>
      </div>
      ${f.picker === 'reminder' ? `
        <div class="inline-options">
          ${REMINDER_OPTIONS.map((o) => `<button class="chip ${f.reminderDays===o.value?'active':''}" data-val-rem="${o.value}" type="button">${o.label}</button>`).join('')}
        </div>
      ` : ''}

      <div class="form-row" data-pick="time" style="cursor:pointer">
        <span class="form-label">Orario avviso</span>
        <strong>${escapeHtml(f.reminderTime)} ▾</strong>
      </div>
      ${f.picker === 'time' ? (() => {
        const [curH, curM] = (f.reminderTime || '09:00').split(':');
        const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
        const mins = ['00','05','10','15','20','25','30','35','40','45','50','55'];
        return `
          <div class="inline-options" style="display:flex;align-items:center;gap:8px;">
            <select id="f-hour" class="chip" style="flex:1;color:var(--text-primary);background:var(--pill-bg);border:1px solid var(--border);padding:8px 10px;text-align:center;">
              ${hours.map((h) => `<option value="${h}" ${curH === h ? 'selected' : ''}>${h}</option>`).join('')}
            </select>
            <span style="font-weight:700;color:var(--text-primary);">:</span>
            <select id="f-min" class="chip" style="flex:1;color:var(--text-primary);background:var(--pill-bg);border:1px solid var(--border);padding:8px 10px;text-align:center;">
              ${mins.map((m) => `<option value="${m}" ${curM === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
        `;
      })() : ''}

      <div class="form-row">
        <span class="form-label">Sito web</span>
        <input id="f-url" class="text-input" value="${escapeHtml(f.manageUrl)}" placeholder="Auto o inserisci URL" />
      </div>

      <div class="form-row">
        <span class="form-label">Colore</span>
        <div class="color-dots">
          ${COLORS.map((c) => `<button class="color-dot ${f.color===c?'active':''}" style="background:${c}" data-color="${c}" type="button"></button>`).join('')}
        </div>
      </div>
    </div>

    <div class="chart-card" style="margin-top:16px;">
      <div style="font-size:20px;font-weight:800;">Data di rinnovo</div>
      <div class="item-sub" style="margin-bottom:10px;">Scegli il prossimo addebito</div>
      ${calendarHtml({ year: f.pickerYear, month: f.pickerMonth, selectedDate: f.nextDate, idPrefix: 'picker' })}
      <div style="text-align:center;font-size:13px;color:var(--text-secondary);margin-top:10px;">${formatDateLongIT(f.nextDate)}</div>
      <button class="btn-primary" id="save-form-btn" type="button">Salva abbonamento</button>
    </div>
  `;

  document.getElementById('close-form-btn').onclick = () => modal.classList.add('hidden');
  document.getElementById('save-form-top-btn').onclick = saveForm;
  document.getElementById('save-form-btn').onclick = saveForm;

  const syncInputs = () => {
    f.name = document.getElementById('f-name').value;
    f.plan = document.getElementById('f-plan').value;
    f.price = document.getElementById('f-price').value;
    f.manageUrl = document.getElementById('f-url').value;
  };

  document.getElementById('f-photo')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    syncInputs();
    handlePhotoFile(file, (dataUrl) => {
      f.customIcon = dataUrl;
      renderForm();
    });
  });

  document.getElementById('remove-photo-btn')?.addEventListener('click', () => {
    syncInputs();
    f.customIcon = '';
    renderForm();
  });

  document.getElementById('f-name').addEventListener('input', (e) => {
    f.name = e.target.value;
    const m = matchKnownService(f.name);
    if (m) {
      f.domain = m.domain;
      if (!f.manageUrl) f.manageUrl = m.manageUrl;
      f.icon = m.icon;
      f.color = m.color;
      f.category = m.category;
    }
  });

  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.onclick = () => {
      const p = KNOWN_SERVICES.find((x) => x.name === btn.dataset.preset);
      if (!p) return;
      Object.assign(f, { name: p.name, plan: p.plan, icon: p.icon, customIcon: '', price: p.price, category: p.category, color: p.color, domain: p.domain, manageUrl: p.manageUrl });
      renderForm();
    };
  });

  document.getElementById('preset-custom-btn')?.addEventListener('click', () => {
    Object.assign(f, {
      name: '',
      plan: '',
      icon: 'card-outline',
      customIcon: '',
      price: '',
      category: 'Altro',
      color: '#0A84FF',
      domain: '',
      manageUrl: '',
      picker: null
    });
    renderForm();
    document.getElementById('f-name')?.focus();
  });

  document.querySelectorAll('[data-pick]').forEach((row) => {
    row.onclick = () => { syncInputs(); f.picker = f.picker === row.dataset.pick ? null : row.dataset.pick; renderForm(); };
  });
  document.querySelectorAll('[data-val-cycle]').forEach((b) => b.onclick = () => { syncInputs(); f.cycle = b.dataset.valCycle; f.picker = null; renderForm(); });
  document.querySelectorAll('[data-val-cat]').forEach((b) => b.onclick = () => { syncInputs(); f.category = b.dataset.valCat; f.picker = null; renderForm(); });
  document.querySelectorAll('[data-val-rem]').forEach((b) => b.onclick = () => { syncInputs(); f.reminderDays = Number(b.dataset.valRem); f.picker = null; renderForm(); });

  const fHour = document.getElementById('f-hour');
  const fMin = document.getElementById('f-min');
  fHour?.addEventListener('change', () => {
    syncInputs();
    const m = fMin?.value || '00';
    f.reminderTime = `${fHour.value}:${m}`;
    renderForm();
  });
  fMin?.addEventListener('change', () => {
    syncInputs();
    const h = fHour?.value || '09';
    f.reminderTime = `${h}:${fMin.value}`;
    f.picker = null;
    renderForm();
  });

  document.querySelectorAll('[data-color]').forEach((b) => b.onclick = () => { syncInputs(); f.color = b.dataset.color; renderForm(); });

  box.querySelectorAll('[data-cal-delta]').forEach((btn) => {
    btn.onclick = () => {
      syncInputs();
      const delta = Number(btn.dataset.calDelta);
      let m = f.pickerMonth + delta, y = f.pickerYear;
      if (m < 0) { m = 11; y--; } else if (m > 11) { m = 0; y++; }
      f.pickerMonth = m; f.pickerYear = y;
      renderForm();
    };
  });
  box.querySelectorAll('[data-cal-date]').forEach((cell) => {
    cell.onclick = () => { syncInputs(); f.nextDate = cell.dataset.calDate; renderForm(); };
  });
}

function saveForm() {
  const f = state.form;
  f.name = document.getElementById('f-name').value.trim();
  f.plan = document.getElementById('f-plan').value.trim();
  f.price = document.getElementById('f-price').value.trim();
  f.manageUrl = document.getElementById('f-url').value.trim();

  const numericPrice = parseFloat(f.price.replace(',', '.'));
  if (!f.name || isNaN(numericPrice) || numericPrice < 0) {
    alert('Inserisci il nome del servizio e un importo valido.');
    return;
  }

  const matched = matchKnownService(f.name);
  const subObj = {
    id: f.id || String(Date.now()),
    name: f.name,
    plan: f.plan || (f.cycle === 'yearly' ? 'Annuale' : 'Standard'),
    icon: f.icon || matched?.icon || 'tv-outline',
    customIcon: f.customIcon || '',
    price: numericPrice,
    cycle: f.cycle,
    nextDate: f.nextDate,
    startDate: f.startDate,
    reminderDays: f.reminderDays,
    reminderTime: /^\d{2}:\d{2}$/.test(f.reminderTime) ? f.reminderTime : '09:00',
    category: f.category,
    color: f.color,
    domain: f.domain || matched?.domain || '',
    manageUrl: f.manageUrl || matched?.manageUrl || '',
    active: true
  };

  if (f.id) {
    state.subscriptions = state.subscriptions.map((s) => s.id === f.id ? subObj : s);
  } else {
    state.subscriptions.push(subObj);
  }
  state.selectedSlice = null;
  saveSubscriptions();
  document.getElementById('form-modal').classList.add('hidden');
  render();
  checkDueRenewalsNotifications();
  syncPushSubscriptions();
  showToast(`${subObj.name} salvato!`);
}

function openNameModal(required) {
  const modal = document.getElementById('name-modal');
  const input = document.getElementById('temp-name-input');
  const cancelBtn = document.getElementById('cancel-name-btn');
  input.value = state.userName || '';
  cancelBtn.classList.toggle('hidden', required || !state.userName);
  modal.classList.remove('hidden');
  input.focus();
}

function runSplash() {
  const splash = document.getElementById('lup-splash');
  const stage = document.getElementById('splash-stage');
  const u = document.getElementById('splash-u');
  const l = document.getElementById('splash-l');
  const p = document.getElementById('splash-p');
  const smile = document.getElementById('splash-smile-wrap');
  const slogan = document.getElementById('splash-slogan');

  setTimeout(() => u.classList.add('show'), 60);
  setTimeout(() => {
    stage.classList.add('centered');
    l.classList.add('show');
    p.classList.add('show');
  }, 420);
  setTimeout(() => {
    smile.classList.add('show');
    slogan.classList.add('show');
  }, 820);
  setTimeout(() => {
    splash.classList.add('fade-out');
    setTimeout(() => splash.remove(), 460);
  }, 2150);
}

loadSubscriptions();
updateNotifBanner();
render();
runSplash();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW error:', e));
    navigator.serviceWorker.addEventListener('message', (ev) => {
      if (ev.data?.type === 'OPEN_RENEWALS') {
        state.activeTab = 'renewals';
        render();
      }
    });
  });
}

checkDueRenewalsNotifications();

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => { state.activeTab = btn.dataset.tab; render(); });
});
document.getElementById('enable-notif-btn').addEventListener('click', requestNotificationPermission);
document.getElementById('cancel-name-btn').addEventListener('click', () => document.getElementById('name-modal').classList.add('hidden'));
document.getElementById('save-name-btn').addEventListener('click', () => {
  const clean = document.getElementById('temp-name-input').value.trim();
  if (!clean) { alert('Scrivi almeno un nome o soprannome per continuare.'); return; }
  state.userName = clean;
  localStorage.setItem(USER_NAME_KEY, clean);
  document.getElementById('name-modal').classList.add('hidden');
  render();
});

if (!state.userName) {
  setTimeout(() => openNameModal(true), 600);
}