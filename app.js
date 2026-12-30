(() => {
  'use strict';

  const CONFIG = {
    apiBaseUrl: 'https://sslphones.cc/api/mk59',
    publicSiteUrl: 'https://tanculic.github.io/masterclass5-9/',
    singlePrice: 1300,
    fullPassPrice: 6000,
    storageKey: 'tu_mk59_booking_v1',
  };

  const STUDIO_CONFIG = {
    twoGisOrgUrl: 'https://go.2gis.com/76TKV',
    twoGisRouteUrl: 'https://2gis.ru/ufa/directions/points/%7C55.999282%2C54.7491%3B70000001104503207?m=55.999282%2C54.7491%2F17',
    yandexOrgUrl: 'https://yandex.ru/maps/org/tantsuli/179143636535/?ll=55.999282%2C54.7491&z=17',
    yandexRouteUrl: 'https://yandex.ru/maps/?mode=routes&rtext=~54.7491%2C55.999282&rtt=auto&ll=55.999282%2C54.7491&z=17',
  };

  const CLASSES = [
    { id: 'jan05_c1', dateLabel: '5 января, вт', time: '11:00', day: '5 января · 11:00', title: 'Координация', coach: 'Даша Демидчик', price: 1300 },
    { id: 'jan05_c2', dateLabel: '5 января, вт', time: '13:00', day: '5 января · 13:00', title: 'Изоляция. Фиксация', coach: 'Амиров Роберт', price: 1300 },
    { id: 'jan06_c1', dateLabel: '6 января, ср', time: '12:00', day: '6 января · 12:00', title: 'New Style. Детальный Hip-Hop', coach: 'Роман Дормидонтов', price: 1300 },
    { id: 'jan06_c2', dateLabel: '6 января, ср', time: '14:00', day: '6 января · 14:00', title: 'Стилизация. Современная хореография (фолк)', coach: 'Дормидонтова Галина', price: 1300 },
    { id: 'jan08_c1', dateLabel: '8 января, пт', time: '11:00', day: '8 января · 11:00', title: 'Импровизация', coach: 'Кинзина Зарина', price: 1300 },
    { id: 'jan09_c1', dateLabel: '9 января, сб', time: '11:00', day: '9 января · 11:00', title: 'Классический танец', coach: 'Захарова Маргарита', price: 1300 },
  ];

  const EMAIL_DOMAIN_FIXES = {
    'gmial.com': 'gmail.com',
    'gmal.com': 'gmail.com',
    'gmai.com': 'gmail.com',
    'gnail.com': 'gmail.com',
    'gamil.com': 'gmail.com',
    'gmaill.com': 'gmail.com',
    'gmail.ru': 'gmail.com',
    'gmail.co': 'gmail.com',
    'gmail.con': 'gmail.com',
    'gmail.cmo': 'gmail.com',
    'gmail.om': 'gmail.com',
    'yadnex.ru': 'yandex.ru',
    'yndex.ru': 'yandex.ru',
    'yanex.ru': 'yandex.ru',
    'yande.ru': 'yandex.ru',
    'yandx.ru': 'yandex.ru',
    'yandex.r': 'yandex.ru',
    'yandex.ry': 'yandex.ru',
    'ya.r': 'ya.ru',
    'mial.ru': 'mail.ru',
    'mai.ru': 'mail.ru',
    'mal.ru': 'mail.ru',
    'maill.ru': 'mail.ru',
    'mail.r': 'mail.ru',
    'mail.ry': 'mail.ru',
    'mail.co': 'mail.ru',
    'iclod.com': 'icloud.com',
    'icoud.com': 'icloud.com',
    'icloud.con': 'icloud.com',
    'icloud.ru': 'icloud.com',
    'outlok.com': 'outlook.com',
    'hotmial.com': 'hotmail.com',
    'bk.r': 'bk.ru',
    'list.r': 'list.ru',
    'inbox.r': 'inbox.ru',
    'rambler.r': 'rambler.ru',
  };

  const CYRILLIC_RE = /[а-яА-ЯёЁ]/;
  const STRICT_ASCII_EMAIL_RE = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,24}$/i;
  const CYR_LOOKALIKES = {
    'а': 'a', 'е': 'e', 'ё': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x',
  };
  const RU_QWERTY_TO_EN = {
    'й': 'q', 'ц': 'w', 'у': 'e', 'к': 'r', 'е': 't', 'н': 'y', 'г': 'u', 'ш': 'i', 'щ': 'o', 'з': 'p',
    'ф': 'a', 'ы': 's', 'в': 'd', 'а': 'f', 'п': 'g', 'р': 'h', 'о': 'j', 'л': 'k', 'д': 'l',
    'я': 'z', 'ч': 'x', 'с': 'c', 'м': 'v', 'и': 'b', 'т': 'n', 'ь': 'm', 'ю': '.', 'б': ',', '"': '@',
  };
  const KNOWN_LAYOUT_TLDS = new Set(['ru', 'com', 'net', 'org', 'io', 'me', 'su', 'by', 'kz', 'co']);

  const state = {
    mode: 'single', // 'single' | 'fullpass'
    selected: new Set(),
    autoUpgraded: false,
    booking: null,
    editingBooking: null,
    pendingForm: null,
    manageNotice: '',
    confirmDifferentPerson: false,
    phoneConflictCtx: null,
  };

  let bookingStateVersion = 0;
  let activeLoadSeq = 0;
  let rescheduleInFlight = false;
  let sendCodeInFlight = false;
  let verifyOtpInFlight = false;
  let cancelInFlight = false;
  let contactsSaveInFlight = false;

  const isMutationInFlight = () =>
    rescheduleInFlight || verifyOtpInFlight || cancelInFlight || contactsSaveInFlight;

  const isValidBooking = (b) => Boolean(b && typeof b === 'object' && !Array.isArray(b) && Array.isArray(b.classes));

  const saveLocalBooking = (booking) => {
    bookingStateVersion += 1;
    state.booking = booking;
    try {
      if (booking) {
        localStorage.setItem(CONFIG.storageKey, JSON.stringify(booking));
      } else {
        localStorage.removeItem(CONFIG.storageKey);
      }
    } catch {}
  };

  try {
    const saved = localStorage.getItem(CONFIG.storageKey);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (isValidBooking(parsed)) state.booking = parsed;
    }
  } catch {}

  const esc = (v) => String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
  const fmt = (n) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0')}\u00A0₽`;
  const checkSvg = '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 8.5 6.5 12 13 4.5"/></svg>';

  /* -------------------------------------------------------
     Russian Typography Guard (no hanging prepositions)
     ------------------------------------------------------- */
  const RU_PREP = 'в|во|к|ко|с|со|у|о|об|от|до|по|за|на|не|ни|но|и|а|я|из|да|то|ну|для|без|под|над|при|про|как|что|или|обо|изо|из-за|из-под';
  const RU_PREP_RE = new RegExp(`(^|[\\s\\u00A0(«„—–])(${RU_PREP}) (?=[\\p{L}\\d«„(])`, 'giu');
  const RU_PREP_TRAIL_RE = new RegExp(`(^|[\\s\\u00A0(«„—–])(${RU_PREP}) $`, 'giu');
  const RU_ENCLITIC_RE = /([\p{L}]) (ли|бы|же)(?=[\s.,!?:;—–)]|$)/giu;
  const RU_UNIT_RE = /(\d) (₽|%|МК|класса|классов|класс|лет|года|год|мин|раз|раза|ч|м|с|сек)(?=[^\p{L}]|$)/giu;
  const RU_ABBR_RE = /(^|[\s\u00A0(«„])(г\.|ул\.|№) (?=[\p{L}\d])/giu;
  const INLINE_SIBLINGS = new Set(['STRONG', 'B', 'EM', 'I', 'SPAN', 'A']);
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'INPUT', 'TEXTAREA', 'SELECT', 'OPTION', 'CODE', 'PRE']);

  function applyRuTypograf(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || SKIP_TAGS.has(parent.tagName) || parent.closest('.leaflet-container')) {
          return NodeFilter.FILTER_REJECT;
        }
        return node.nodeValue && node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      },
    });
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach((node) => {
      let t = node.nodeValue;
      const orig = t;
      t = t.replace(RU_ENCLITIC_RE, '$1\u00A0$2');
      for (let pass = 0; pass < 3; pass++) {
        t = t.replace(RU_PREP_RE, '$1$2\u00A0');
      }
      t = t.replace(RU_UNIT_RE, '$1\u00A0$2');
      t = t.replace(/ —/g, '\u00A0—');
      t = t.replace(RU_ABBR_RE, '$1$2\u00A0');
      const nextEl = node.nextSibling;
      if (nextEl && nextEl.nodeType === 1 && INLINE_SIBLINGS.has(nextEl.tagName)) {
        t = t.replace(RU_PREP_TRAIL_RE, '$1$2\u00A0');
      }
      if (t !== orig) node.nodeValue = t;
    });
  }

  /* -------------------------------------------------------
     API Client Helper
     ------------------------------------------------------- */
  async function apiCall(path, options = {}) {
    const hasBody = options.body !== undefined;
    const headers = {
      ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    };
    let res;
    try {
      res = await fetch(`${CONFIG.apiBaseUrl}${path}`, {
        method: options.method || 'GET',
        headers,
        body: hasBody ? JSON.stringify(options.body) : undefined,
      });
    } catch {
      const netErr = new Error('Нет соединения с сервером. Проверьте интернет и попробуйте ещё раз.');
      netErr.code = 'NETWORK_ERROR';
      netErr.payload = {};
      netErr.status = 0;
      throw netErr;
    }
    let data = {};
    try {
      data = await res.json();
    } catch {}
    if (!res.ok || data.ok === false) {
      const err = new Error(data.message || 'Ошибка соединения с сервером. Попробуйте ещё раз.');
      err.code = data.error || `HTTP_${res.status}`;
      err.payload = data;
      err.status = res.status;
      throw err;
    }
    return data;
  }

  const getBookingShareUrl = (token) => {
    const isLocal = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
    const base = isLocal ? `${window.location.origin}${window.location.pathname}` : CONFIG.publicSiteUrl;
    return `${base}?booking=${encodeURIComponent(token)}`;
  };

  const clearUrlBookingParam = () => {
    try {
      const url = new URL(window.location.href);
      if (!url.searchParams.has('booking')) return;
      url.searchParams.delete('booking');
      const nextSearch = url.searchParams.toString();
      const nextUrl = `${url.pathname}${nextSearch ? `?${nextSearch}` : ''}${url.hash}`;
      window.history.replaceState({}, '', nextUrl);
    } catch {}
  };

  const syncUrlBookingParam = (token) => {
    if (!token) return;
    try {
      const url = new URL(window.location.href);
      if (!url.searchParams.has('booking')) return;
      if (url.searchParams.get('booking') === token) return;
      url.searchParams.set('booking', token);
      window.history.replaceState({}, '', `${url.pathname}?${url.searchParams.toString()}${url.hash}`);
    } catch {}
  };

  /* -------------------------------------------------------
     Email Layout/Typo Detector & Russian Phone Formatter
     ------------------------------------------------------- */
  const cleanEmailRaw = (raw) => String(raw || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim();

  const suggestEmailFix = (rawEmail) => {
    const val = cleanEmailRaw(rawEmail).toLowerCase();
    const atIdx = val.lastIndexOf('@');
    if (atIdx <= 0 || atIdx === val.length - 1) return '';
    const local = val.slice(0, atIdx);
    const rawDomain = val.slice(atIdx + 1);
    const normDomain = rawDomain.replace(/,/g, '.').replace(/\.+$/, '');
    const fixedDomain = EMAIL_DOMAIN_FIXES[normDomain] || (normDomain !== rawDomain ? normDomain : '');
    if (!fixedDomain) return '';
    const candidate = `${local}@${fixedDomain}`;
    return STRICT_ASCII_EMAIL_RE.test(candidate) && candidate !== val ? candidate : '';
  };

  const inferAsciiFromCyrillicEmail = (val) => {
    const lower = val.toLowerCase();
    const cyrChars = lower.match(/[а-яё]/g) || [];
    if (!cyrChars.length) return '';

    // 1. Mixed Latin + Cyrillic lookalike homoglyphs (e.g., ivan@gmail.cоm)
    if (lower.includes('@') && cyrChars.every((ch) => Boolean(CYR_LOOKALIKES[ch]))) {
      const replaced = lower.replace(/[а-яё]/g, (ch) => CYR_LOOKALIKES[ch] || ch);
      const withDomainFix = suggestEmailFix(replaced) || replaced;
      if (STRICT_ASCII_EMAIL_RE.test(withDomainFix)) return withDomainFix;
    }

    // 2. Full Russian keyboard layout accident (e.g., шмфт@пьфшд.сщь)
    if (lower.includes('@') || lower.includes('"')) {
      const mapped = Array.from(lower).map((ch) => RU_QWERTY_TO_EN[ch] || ch).join('');
      const withDomainFix = suggestEmailFix(mapped) || mapped;
      if (STRICT_ASCII_EMAIL_RE.test(withDomainFix)) {
        const tld = withDomainFix.split('.').pop() || '';
        if (KNOWN_LAYOUT_TLDS.has(tld)) return withDomainFix;
      }
    }
    return '';
  };

  const analyzeEmailInput = (rawEmail) => {
    const val = cleanEmailRaw(rawEmail);
    if (!val) return { kind: 'ok', suggested: '' };
    if (CYRILLIC_RE.test(val)) {
      return { kind: 'cyrillic', suggested: inferAsciiFromCyrillicEmail(val) };
    }
    const suggestion = suggestEmailFix(val);
    if (suggestion && suggestion !== val.toLowerCase()) {
      return { kind: 'typo', suggested: suggestion };
    }
    return { kind: 'ok', suggested: '' };
  };

  const updateEmailAssistUI = (inputEl, hintEl) => {
    if (!inputEl || !hintEl) return;
    const info = analyzeEmailInput(inputEl.value);
    if (info.kind === 'cyrillic') {
      hintEl.dataset.suggested = info.suggested || '';
      hintEl.classList.toggle('typo-hint--static', !info.suggested);
      hintEl.innerHTML = info.suggested
        ? `В&nbsp;адресе почты есть русские буквы&nbsp;— переключите раскладку на&nbsp;английскую. Заменить на&nbsp;<strong>${esc(info.suggested)}</strong>?`
        : 'В&nbsp;адресе почты есть русские буквы&nbsp;— переключите раскладку на&nbsp;английскую';
      hintEl.hidden = false;
    } else if (info.kind === 'typo') {
      hintEl.dataset.suggested = info.suggested;
      hintEl.classList.remove('typo-hint--static');
      hintEl.innerHTML = `Возможно, вы имели в&nbsp;виду <strong>${esc(info.suggested)}</strong>? Исправить`;
      hintEl.hidden = false;
    } else {
      hintEl.hidden = true;
      hintEl.dataset.suggested = '';
      hintEl.classList.remove('typo-hint--static');
    }
  };

  const bindEmailAssist = (inputEl, hintEl, onInputExtra) => {
    if (!inputEl || !hintEl) return;
    const refresh = () => updateEmailAssistUI(inputEl, hintEl);
    inputEl.addEventListener('input', () => {
      refresh();
      if (typeof onInputExtra === 'function') onInputExtra();
    });
    inputEl.addEventListener('blur', refresh);
    hintEl.addEventListener('click', () => {
      if (hintEl.dataset.suggested) {
        inputEl.value = hintEl.dataset.suggested;
        refresh();
        if (typeof onInputExtra === 'function') onInputExtra();
      }
      inputEl.focus();
    });
  };

  const validateEmailValue = (rawEmail) => {
    const cleaned = cleanEmailRaw(rawEmail);
    if (CYRILLIC_RE.test(cleaned)) {
      return 'В адресе почты есть русские буквы — переключите раскладку на английскую.';
    }
    const lower = cleaned.toLowerCase();
    if (!lower || /[^\x20-\x7E]/.test(lower) || !STRICT_ASCII_EMAIL_RE.test(lower)) {
      return 'Проверьте адрес электронной почты.';
    }
    return '';
  };

  const formatRuPhoneInput = (raw) => {
    const trimmed = String(raw || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
    if (!trimmed) return '';
    const digits = trimmed.replace(/\D/g, '');
    if (!digits) return trimmed.startsWith('+') ? '+' : '';
    const hasPlus = trimmed.startsWith('+');
    if (
      (digits[0] === '7' && digits.length <= 11) ||
      (!hasPlus && digits[0] === '8' && digits.length <= 11) ||
      (!hasPlus && digits[0] === '9' && digits.length <= 10)
    ) {
      const core = (digits[0] === '7' || digits[0] === '8') ? digits.slice(1, 11) : digits.slice(0, 10);
      if (!core.length) return '+7';
      if (core.length < 4) return `+7 ${core}`;
      let out = `+7 (${core.slice(0, 3)}) ${core.slice(3, 6)}`;
      if (core.length >= 7) out += `-${core.slice(6, 8)}`;
      if (core.length >= 9) out += `-${core.slice(8, 10)}`;
      return out;
    }
    return trimmed.replace(/[^\d+() -]/g, '').replace(/\s+/g, ' ').trim();
  };

  const validatePhoneInput = (raw) => {
    const trimmed = String(raw || '').trim();
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      return 'Укажите корректный номер телефона.';
    }
    const isRuKz = trimmed.startsWith('+7') || (!trimmed.startsWith('+') && (digits[0] === '7' || digits[0] === '8'));
    if (isRuKz) {
      if (digits.length !== 11) {
        return 'Проверьте номер телефона: в формате +7 должно быть 11 цифр.';
      }
      const sub = digits.slice(1);
      if (!/^[346789]/.test(sub) || /^(\d)\1{9}$/.test(sub)) {
        return 'Укажите реальный контактный номер телефона.';
      }
    } else if (/^(\d)\1+$/.test(digits)) {
      return 'Укажите реальный контактный номер телефона.';
    }
    return '';
  };

  /* -------------------------------------------------------
     Schedule Selection & Persistent DOM Rendering
     ------------------------------------------------------- */
  const checkoutBarEl = document.getElementById('checkoutBar');
  const rowsEl = document.getElementById('ticketRows');
  const fpBtnEl = document.getElementById('fullPassBtn');
  const fpPriceEl = document.getElementById('fullPassPrice');
  const classesStatusEl = document.getElementById('classesStatus');
  const barSum = document.getElementById('barSum');
  const barSub = document.getElementById('barSub');
  const barBtn = document.getElementById('barBtn');
  const barCancelEdit = document.getElementById('barCancelEdit');
  const myBtn = document.getElementById('openMyBooking');

  const getSelection = () => {
    if (state.mode === 'fullpass') {
      return {
        mode: 'fullpass',
        title: 'FULL PASS (6 классов)',
        classes: CLASSES,
        ids: CLASSES.map((c) => c.id),
        total: CONFIG.fullPassPrice,
        count: 6,
      };
    }
    const list = CLASSES.filter((c) => state.selected.has(c.id));
    return {
      mode: 'single',
      title: `Выбрано: ${list.length}`,
      classes: list,
      ids: list.map((c) => c.id),
      total: list.length * CONFIG.singlePrice,
      count: list.length,
    };
  };

  const handlePick = (id) => {
    if (rescheduleInFlight) return;
    if (id === 'fullpass') {
      if (state.mode === 'fullpass') {
        state.mode = 'single';
        state.selected.clear();
      } else {
        state.mode = 'fullpass';
        state.selected.clear();
      }
      state.autoUpgraded = false;
    } else {
      if (state.mode === 'fullpass') {
        // Clicking any checked class while FULL PASS is active removes just that 1 class and keeps the remaining 5
        state.mode = 'single';
        state.selected = new Set(CLASSES.filter((c) => c.id !== id).map((c) => c.id));
        state.autoUpgraded = false;
      } else {
        if (state.selected.has(id)) {
          state.selected.delete(id);
        } else {
          state.selected.add(id);
        }
        if (state.selected.size === CLASSES.length) {
          state.mode = 'fullpass';
          state.selected.clear();
          state.autoUpgraded = true;
        }
      }
    }
    render();
  };

  let rowsInitialized = false;

  const initRows = () => {
    if (rowsInitialized) return;

    if (fpPriceEl) fpPriceEl.textContent = fmt(CONFIG.fullPassPrice);
    if (fpBtnEl) {
      fpBtnEl.addEventListener('click', () => handlePick('fullpass'));
    }

    if (rowsEl) {
      const classRows = CLASSES.map((c) => `
        <button class="row row--class" type="button" data-pick="${c.id}" aria-pressed="false">
          <div class="row__left">
            <div class="row__when">
              <span class="row__time num">${esc(c.time)}</span>
              <span class="row__date">${esc(c.dateLabel)}</span>
            </div>
            <div class="row__info">
              <div class="row__title">${esc(c.title)}</div>
              <div class="row__sub">${esc(c.coach)}</div>
            </div>
          </div>
          <div class="row__right">
            <span class="row__price num" data-price-for="${c.id}">${fmt(c.price)}</span>
            <span class="check">${checkSvg}</span>
          </div>
        </button>
      `).join('');

      rowsEl.innerHTML = classRows;
      rowsEl.querySelectorAll('[data-pick]').forEach((btn) => {
        btn.addEventListener('click', () => handlePick(btn.dataset.pick));
      });
      applyRuTypograf(rowsEl);
    }

    rowsInitialized = true;
  };

  const render = () => {
    initRows();
    const isFp = state.mode === 'fullpass';
    const isEditing = Boolean(state.editingBooking);

    if (fpBtnEl) {
      fpBtnEl.classList.toggle('is-selected', isFp);
      fpBtnEl.setAttribute('aria-pressed', String(isFp));
    }

    if (classesStatusEl) {
      if (isFp) {
        classesStatusEl.textContent = 'Все 6\u00A0в\u00A0FULL PASS';
        classesStatusEl.dataset.state = 'fullpass';
      } else if (state.selected.size > 0) {
        classesStatusEl.textContent = `Выбрано: ${state.selected.size}\u00A0из\u00A0${CLASSES.length}`;
        classesStatusEl.dataset.state = 'active';
      } else {
        classesStatusEl.textContent = '';
        classesStatusEl.dataset.state = 'idle';
      }
    }

    if (rowsEl) {
      CLASSES.forEach((c) => {
        const btn = rowsEl.querySelector(`[data-pick="${c.id}"]`);
        const priceEl = rowsEl.querySelector(`[data-price-for="${c.id}"]`);
        if (!btn) return;
        const sel = !isFp && state.selected.has(c.id);
        btn.classList.toggle('is-selected', sel);
        btn.classList.toggle('is-dim', isFp);
        btn.setAttribute('aria-pressed', String(sel || isFp));
        if (priceEl) priceEl.textContent = isFp ? 'в\u00A0пакете' : fmt(c.price);
      });
    }

    const s = getSelection();
    if (checkoutBarEl) checkoutBarEl.classList.toggle('is-editing', isEditing);
    if (barCancelEdit) {
      barCancelEdit.hidden = !isEditing;
      barCancelEdit.disabled = rescheduleInFlight;
    }

    if (barSum) barSum.textContent = fmt(s.total);
    if (barSub) {
      if (isEditing) {
        const editId = state.editingBooking.id ? `№ ${state.editingBooking.id}` : 'брони';
        barSub.textContent = s.count > 0
          ? `Изменение ${editId} · ${s.title}`
          : `Изменение ${editId} · выберите классы`;
      } else {
        barSub.textContent = s.count > 0 ? `${s.title} · перевод на\u00A0Сбер` : 'Выберите классы или FULL PASS';
      }
      applyRuTypograf(barSub);
    }

    if (barBtn) {
      barBtn.classList.toggle('btn--neutral', isEditing);
      if (!rescheduleInFlight) {
        barBtn.textContent = isEditing ? 'Сохранить' : 'Забронировать';
      }
      barBtn.disabled = rescheduleInFlight || s.count === 0;
    }

    if (myBtn) myBtn.classList.toggle('has-booking', Boolean(state.booking && state.booking.status === 'active'));
  };

  /* -------------------------------------------------------
     Unified Modal Scroll-Lock, Focus Trap & Escape Manager
     ------------------------------------------------------- */
  const bModal = document.getElementById('bookingModal');
  const mModal = document.getElementById('manageModal');
  let lastTriggerEl = null;

  const FOCUSABLE_SEL = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const getFocusable = (container) =>
    Array.from(container.querySelectorAll(FOCUSABLE_SEL)).filter(
      (el) => !el.hasAttribute('hidden') && !el.closest('[hidden]') && el.getClientRects().length > 0
    );

  const getActiveOverlay = () => document.querySelector('.modal.is-open');

  const trapFocus = (container, e) => {
    if (e.key !== 'Tab' || !container) return;
    const items = getFocusable(container);
    if (!items.length) {
      e.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first || !container.contains(document.activeElement)) {
        e.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last || !container.contains(document.activeElement)) {
      e.preventDefault();
      first.focus();
    }
  };

  const syncBodyScrollLock = () => {
    const anyOpen = Boolean(document.querySelector('.modal.is-open'));
    document.body.style.overflow = anyOpen ? 'hidden' : '';
  };

  const openModal = (el, focusSelector = '[data-close-modal]') => {
    if (!el) return;
    const active = document.activeElement;
    if (!document.querySelector('.modal.is-open') && (!active || !active.closest('.modal'))) {
      lastTriggerEl = active;
    }
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    syncBodyScrollLock();
    const focusTarget = el.querySelector(focusSelector) || el.querySelector('[data-close-modal]');
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  };

  let recTimerId = null;
  const stopRecTimer = () => {
    if (recTimerId) {
      clearInterval(recTimerId);
      recTimerId = null;
    }
  };

  const releaseModalFocus = (restoreFocus) => {
    const active = document.activeElement;
    if (active && active.closest && active.closest('.modal.is-open')) {
      if (restoreFocus && lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
        lastTriggerEl.focus({ preventScroll: true });
      } else if (typeof active.blur === 'function') {
        active.blur();
      }
    } else if (restoreFocus && lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus({ preventScroll: true });
    }
  };

  const closeAllModals = (restoreFocus = true) => {
    if (isMutationInFlight()) return;
    stopOtpTimer();
    stopRecTimer();
    releaseModalFocus(restoreFocus);
    document.querySelectorAll('.modal.is-open').forEach((m) => {
      m.classList.remove('is-open');
      m.setAttribute('aria-hidden', 'true');
    });
    syncBodyScrollLock();
  };

  const forceCloseAllModals = () => {
    stopOtpTimer();
    stopRecTimer();
    releaseModalFocus(false);
    document.querySelectorAll('.modal.is-open').forEach((m) => {
      m.classList.remove('is-open');
      m.setAttribute('aria-hidden', 'true');
    });
    syncBodyScrollLock();
  };

  document.querySelectorAll('.modal').forEach((m) => {
    m.addEventListener('click', (e) => { if (e.target === m) closeAllModals(true); });
  });
  document.querySelectorAll('[data-close-modal]').forEach((b) => {
    b.addEventListener('click', () => closeAllModals(true));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (document.querySelector('.modal.is-open')) closeAllModals(true);
      return;
    }
    if (e.key === 'Tab') {
      const activeOverlay = getActiveOverlay();
      if (activeOverlay) trapFocus(activeOverlay, e);
    }
  });

  /* -------------------------------------------------------
     2-Step Booking Form + 4-Digit Email OTP
     ------------------------------------------------------- */
  const bookingForm = document.getElementById('bookingForm');
  const otpForm = document.getElementById('otpForm');
  const activeBookingGuard = document.getElementById('activeBookingGuard');
  const abgTitle = document.getElementById('abgTitle');
  const abgSub = document.getElementById('abgSub');
  const abgErr = document.getElementById('abgErr');
  const abgReplaceBtn = document.getElementById('abgReplaceBtn');
  const abgMergeBtn = document.getElementById('abgMergeBtn');
  const abgOtherPersonBtn = document.getElementById('abgOtherPersonBtn');
  const otherPersonBar = document.getElementById('otherPersonBar');
  const backToGuardBtn = document.getElementById('backToGuardBtn');

  const phoneConflictBox = document.getElementById('phoneConflictBox');
  const phoneConflictText = document.getElementById('phoneConflictText');
  const phoneConflictSub = document.getElementById('phoneConflictSub');
  const btnPhoneLoginExisting = document.getElementById('btnPhoneLoginExisting');
  const btnPhoneConfirmOther = document.getElementById('btnPhoneConfirmOther');

  const fName = document.getElementById('fName');
  const fPhone = document.getElementById('fPhone');
  const fEmail = document.getElementById('fEmail');
  const fHp = document.getElementById('fHp');
  const fConsent = document.getElementById('fConsent');
  const fSubmit = document.getElementById('fSubmit');
  const formErr = document.getElementById('formErr');
  const openManageFromErr = document.getElementById('openManageFromErr');
  const emailTypoHint = document.getElementById('emailTypoHint');

  const otpEmailLabel = document.getElementById('otpEmailLabel');
  const otpChangeEmail = document.getElementById('otpChangeEmail');
  const fOtpCode = document.getElementById('fOtpCode');
  const otpDevHint = document.getElementById('otpDevHint');
  const otpErr = document.getElementById('otpErr');
  const otpSubmit = document.getElementById('otpSubmit');
  const otpResend = document.getElementById('otpResend');

  let otpTimerId = null;
  let otpSecondsLeft = 0;

  function stopOtpTimer() {
    if (otpTimerId) {
      clearInterval(otpTimerId);
      otpTimerId = null;
    }
  }

  const hidePhoneConflict = () => {
    state.phoneConflictCtx = null;
    if (phoneConflictBox) phoneConflictBox.hidden = true;
  };

  const getBookingIds = (b) => {
    if (!b) return [];
    if (b.mode === 'fullpass') return CLASSES.map((c) => c.id);
    if (Array.isArray(b.ids) && b.ids.length) {
      return b.ids.filter((id) => CLASSES.some((c) => c.id === id));
    }
    if (Array.isArray(b.classes)) {
      return b.classes.map((c) => c && c.id).filter((id) => CLASSES.some((c) => c.id === id));
    }
    return [];
  };

  const updateResendButtonText = () => {
    if (!otpResend) return;
    if (otpSecondsLeft > 0) {
      otpResend.disabled = true;
      otpResend.textContent = `Отправить код повторно (${otpSecondsLeft}\u00A0с)`;
    } else {
      otpResend.disabled = false;
      otpResend.textContent = 'Отправить код повторно';
    }
  };

  const startOtpTimer = (seconds = 30) => {
    stopOtpTimer();
    otpSecondsLeft = Math.max(0, Math.round(seconds));
    updateResendButtonText();
    if (otpSecondsLeft > 0) {
      otpTimerId = setInterval(() => {
        otpSecondsLeft -= 1;
        updateResendButtonText();
        if (otpSecondsLeft <= 0) stopOtpTimer();
      }, 1000);
    }
  };

  const showBookingStep1 = () => {
    stopOtpTimer();
    hidePhoneConflict();
    if (activeBookingGuard) activeBookingGuard.hidden = true;
    if (bookingForm) bookingForm.hidden = false;
    if (otpForm) otpForm.hidden = true;
    if (otpErr) otpErr.hidden = true;
    if (otpDevHint) otpDevHint.hidden = true;
  };

  const showBookingStep2 = (email, resendSec = 30, devCode = '') => {
    hidePhoneConflict();
    if (activeBookingGuard) activeBookingGuard.hidden = true;
    if (bookingForm) bookingForm.hidden = true;
    if (otpForm) otpForm.hidden = false;
    if (otpEmailLabel) otpEmailLabel.textContent = email;
    if (otpErr) otpErr.hidden = true;
    if (fOtpCode) {
      fOtpCode.value = '';
      setTimeout(() => {
        if (bModal?.classList.contains('is-open') && otpForm && !otpForm.hidden) {
          fOtpCode.focus({ preventScroll: true });
        }
      }, 40);
    }
    if (otpDevHint) {
      if (devCode) {
        otpDevHint.textContent = `Локальный предпросмотр (до подключения SMTP): код ${devCode}`;
        otpDevHint.hidden = false;
      } else {
        otpDevHint.hidden = true;
      }
    }
    startOtpTimer(resendSec);
  };

  const showActiveBookingGuard = (selection) => {
    const b = state.booking;
    if (!b || b.status !== 'active' || !b.token || !activeBookingGuard) {
      showBookingStep1();
      return;
    }
    stopOtpTimer();
    hidePhoneConflict();
    if (bookingForm) bookingForm.hidden = true;
    if (otpForm) otpForm.hidden = true;
    if (abgErr) abgErr.hidden = true;
    activeBookingGuard.hidden = false;

    const existingIds = getBookingIds(b);
    const existingSet = new Set(existingIds);
    const selectedSet = new Set(selection.ids);
    const sameSet =
      existingSet.size === selectedSet.size &&
      selection.ids.every((id) => existingSet.has(id));
    const unionIds = CLASSES
      .filter((c) => existingSet.has(c.id) || selectedSet.has(c.id))
      .map((c) => c.id);
    const canOfferMerge =
      !sameSet &&
      unionIds.length > existingSet.size &&
      unionIds.length > selectedSet.size;

    if (abgTitle) {
      abgTitle.textContent = `У вас уже оформлена бронь${b.id ? ` № ${b.id}` : ''}`;
    }
    if (abgSub) {
      const who = typeof b.name === 'string' && b.name.trim() ? `${b.name.trim()} · ` : '';
      if (sameSet) {
        abgSub.textContent = `${who}вы уже записаны на эти же мастер-классы.`;
      } else {
        const curLabel = (b.mode === 'fullpass' || existingIds.length === CLASSES.length)
          ? 'FULL PASS (6 классов)'
          : CLASSES.filter((c) => existingSet.has(c.id)).map((c) => `${c.dateLabel.split(',')[0]} ${c.time}`).join(', ');
        abgSub.textContent = canOfferMerge
          ? `${who}сейчас в брони: ${curLabel}. Вы можете добавить новые классы к текущим или полностью заменить список:`
          : `${who}сейчас в брони: ${curLabel}. Список классов в вашей брони будет заменён на выбранный выше.`;
      }
    }
    if (abgReplaceBtn) {
      abgReplaceBtn.dataset.sameSet = sameSet ? '1' : '';
      abgReplaceBtn.textContent = sameSet
        ? 'Открыть мою бронь'
        : 'Заменить классы в\u00A0моей брони';
    }
    if (abgMergeBtn) {
      if (canOfferMerge) {
        const mergedLabel = unionIds.length === CLASSES.length
          ? 'FULL\u00A0PASS'
          : `${unionIds.length}\u00A0МК`;
        abgMergeBtn.textContent = `Добавить к\u00A0моей брони (будет\u00A0${mergedLabel})`;
        abgMergeBtn.dataset.mergeIds = JSON.stringify(unionIds);
        abgMergeBtn.hidden = false;
      } else {
        abgMergeBtn.hidden = true;
        abgMergeBtn.dataset.mergeIds = '';
      }
    }
    applyRuTypograf(activeBookingGuard);
  };

  bindEmailAssist(fEmail, emailTypoHint, () => {
    hidePhoneConflict();
    if (openManageFromErr && !openManageFromErr.hidden) {
      openManageFromErr.hidden = true;
      if (formErr) formErr.hidden = true;
    }
  });

  fName?.addEventListener('input', () => {
    if (state.phoneConflictCtx && !state.phoneConflictCtx.canConfirm) {
      hidePhoneConflict();
    }
    if (formErr && !formErr.hidden) formErr.hidden = true;
  });

  fPhone?.addEventListener('input', () => {
    state.confirmDifferentPerson = false;
    hidePhoneConflict();
    if (formErr && !formErr.hidden) formErr.hidden = true;
  });

  fPhone?.addEventListener('blur', () => {
    if (fPhone.value.trim()) {
      fPhone.value = formatRuPhoneInput(fPhone.value);
    }
  });

  fOtpCode?.addEventListener('input', () => {
    fOtpCode.value = fOtpCode.value.replace(/\D/g, '').slice(0, 4);
    hidePhoneConflict();
  });

  otpChangeEmail?.addEventListener('click', () => {
    if (verifyOtpInFlight) return;
    showBookingStep1();
    setTimeout(() => fEmail?.focus({ preventScroll: true }), 30);
  });

  /* -------------------------------------------------------
     Checkout Bar CTA (New Booking OR Save Reschedule)
     ------------------------------------------------------- */
  const exitEditMode = () => {
    state.editingBooking = null;
    state.selected.clear();
    state.mode = 'single';
    state.autoUpgraded = false;
    render();
  };

  barCancelEdit?.addEventListener('click', () => {
    if (rescheduleInFlight) return;
    exitEditMode();
    if (state.booking && state.booking.status === 'active') {
      renderManage();
      openModal(mModal);
    }
  });

  const executeReschedule = async (token, targetMode, targetIds, source = 'bar') => {
    if (rescheduleInFlight || !token || !targetIds.length) return;
    rescheduleInFlight = true;
    if (abgErr) abgErr.hidden = true;
    if (abgReplaceBtn) abgReplaceBtn.disabled = true;
    if (abgMergeBtn) abgMergeBtn.disabled = true;
    if (abgOtherPersonBtn) abgOtherPersonBtn.disabled = true;
    if (source === 'guard-replace' && abgReplaceBtn) abgReplaceBtn.textContent = 'Обновляем бронь...';
    if (source === 'guard-merge' && abgMergeBtn) abgMergeBtn.textContent = 'Добавляем классы...';
    if (source === 'bar' && barBtn) barBtn.textContent = 'Сохраняем...';
    render();

    try {
      const res = await apiCall(`/bookings/${encodeURIComponent(token)}/reschedule`, {
        method: 'POST',
        body: { mode: targetMode, classIds: targetIds },
      });
      if (!isValidBooking(res.booking)) {
        throw new Error('Не удалось обновить бронь. Попробуйте ещё раз.');
      }
      saveLocalBooking(res.booking);
      syncUrlBookingParam(res.booking.token);
      state.manageNotice = res.unchanged
        ? 'Эти мастер-классы уже записаны в вашей брони.'
        : `Бронь обновлена · новый номер № ${res.booking.id}`;
      rescheduleInFlight = false;
      exitEditMode();
      forceCloseAllModals();
      renderManage();
      openModal(mModal);
      return;
    } catch (err) {
      rescheduleInFlight = false;
      if (err.status === 404 || err.code === 'NOT_FOUND') {
        if (state.booking && state.booking.token === token) saveLocalBooking(null);
        state.editingBooking = null;
        render();
        if (source !== 'bar' && bModal?.classList.contains('is-open')) {
          if (otherPersonBar) otherPersonBar.hidden = true;
          showBookingStep1();
          if (formErr) {
            formErr.textContent = 'Прежняя бронь не найдена — заполните форму для новой записи.';
            formErr.hidden = false;
          }
          fName?.focus();
          return;
        }
      } else if (err.code === 'NOT_ACTIVE' && err.payload?.currentBooking) {
        const cur = err.payload.currentBooking;
        saveLocalBooking(cur);
        syncUrlBookingParam(cur.token);
        if (cur.status === 'active') {
          if (state.editingBooking) state.editingBooking = cur;
          render();
          if (source !== 'bar' && bModal?.classList.contains('is-open')) {
            showActiveBookingGuard(getSelection());
            if (abgErr) {
              abgErr.textContent = 'Бронь была обновлена в другой вкладке — проверьте данные и нажмите ещё раз.';
              abgErr.hidden = false;
            }
            return;
          }
        } else {
          state.editingBooking = null;
          render();
          if (source !== 'bar' && bModal?.classList.contains('is-open')) {
            if (otherPersonBar) otherPersonBar.hidden = true;
            showBookingStep1();
            if (formErr) {
              formErr.textContent = 'Прежняя бронь уже отменена — заполните форму для новой записи.';
              formErr.hidden = false;
            }
            fName?.focus();
            return;
          }
        }
      }

      if (source !== 'bar' && bModal?.classList.contains('is-open')) {
        if (abgErr) {
          abgErr.textContent = err.message || 'Не удалось обновить бронь.';
          abgErr.hidden = false;
        }
      } else {
        exitEditMode();
        state.manageNotice = err.message || 'Не удалось обновить бронь.';
        renderManage();
        openModal(mModal);
      }
    } finally {
      rescheduleInFlight = false;
      if (abgReplaceBtn) {
        abgReplaceBtn.disabled = false;
        abgReplaceBtn.textContent = abgReplaceBtn.dataset.sameSet === '1'
          ? 'Открыть мою бронь'
          : 'Заменить классы в\u00A0моей брони';
      }
      if (abgMergeBtn) {
        abgMergeBtn.disabled = false;
        if (!abgMergeBtn.hidden && abgMergeBtn.dataset.mergeIds) {
          try {
            const ids = JSON.parse(abgMergeBtn.dataset.mergeIds);
            const lbl = ids.length === CLASSES.length ? 'FULL\u00A0PASS' : `${ids.length}\u00A0МК`;
            abgMergeBtn.textContent = `Добавить к\u00A0моей брони (будет\u00A0${lbl})`;
          } catch {}
        }
      }
      if (abgOtherPersonBtn) abgOtherPersonBtn.disabled = false;
      render();
    }
  };

  abgReplaceBtn?.addEventListener('click', () => {
    const b = state.booking;
    const s = getSelection();
    if (!b || !b.token || !s.count) return;
    if (abgReplaceBtn.dataset.sameSet === '1') {
      exitEditMode();
      forceCloseAllModals();
      renderManage();
      openModal(mModal);
      return;
    }
    executeReschedule(b.token, s.mode, s.ids, 'guard-replace');
  });

  abgMergeBtn?.addEventListener('click', () => {
    const b = state.booking;
    if (!b || !b.token || !abgMergeBtn.dataset.mergeIds) return;
    try {
      const ids = JSON.parse(abgMergeBtn.dataset.mergeIds);
      if (Array.isArray(ids) && ids.length) {
        const mode = ids.length === CLASSES.length ? 'fullpass' : 'single';
        executeReschedule(b.token, mode, ids, 'guard-merge');
      }
    } catch {}
  });

  abgOtherPersonBtn?.addEventListener('click', () => {
    state.confirmDifferentPerson = false;
    if (fName) fName.value = '';
    if (fPhone) fPhone.value = '';
    if (fEmail) fEmail.value = '';
    if (formErr) formErr.hidden = true;
    if (openManageFromErr) openManageFromErr.hidden = true;
    updateEmailAssistUI(fEmail, emailTypoHint);
    if (otherPersonBar) {
      const bid = state.booking && state.booking.id ? ` № ${state.booking.id}` : '';
      if (backToGuardBtn) backToGuardBtn.textContent = `К\u00A0моей брони${bid}`;
      otherPersonBar.hidden = false;
    }
    showBookingStep1();
    setTimeout(() => fName?.focus({ preventScroll: true }), 30);
  });

  backToGuardBtn?.addEventListener('click', () => {
    const s = getSelection();
    if (state.booking && state.booking.status === 'active' && state.booking.token && s.count > 0) {
      showActiveBookingGuard(s);
      setTimeout(() => abgReplaceBtn?.focus({ preventScroll: true }), 30);
    }
  });

  barBtn?.addEventListener('click', async () => {
    if (rescheduleInFlight) return;
    const s = getSelection();
    if (!s.count) return;

    // Reschedule mode: save directly via existing booking token
    if (state.editingBooking && state.editingBooking.token) {
      await executeReschedule(state.editingBooking.token, s.mode, s.ids, 'bar');
      return;
    }

    // Normal mode: open Booking Modal
    const mTariff = document.getElementById('mTariff');
    const mTotal = document.getElementById('mTotal');
    const mList = document.getElementById('mList');

    if (mTariff) mTariff.textContent = s.title;
    if (mTotal) mTotal.textContent = fmt(s.total);
    if (mList) {
      mList.innerHTML = s.classes.map((c) => `<li><strong>${esc(c.day)}</strong> — ${esc(c.title)}</li>`).join('');
      applyRuTypograf(mList);
    }
    if (formErr) formErr.hidden = true;
    if (openManageFromErr) openManageFromErr.hidden = true;
    if (otherPersonBar) otherPersonBar.hidden = true;
    state.confirmDifferentPerson = false;
    hidePhoneConflict();

    // Active booking guard: protect forgetful client from re-typing form and hitting 409
    if (state.booking && state.booking.status === 'active' && state.booking.token) {
      showActiveBookingGuard(s);
      openModal(bModal, '#abgReplaceBtn');
      return;
    }

    showBookingStep1();

    // Only pre-fill contacts if previous booking was cancelled (do not invite duplicate booking on an already-active email)
    if (state.booking && state.booking.status === 'cancelled' && !fName?.value) {
      if (fName) fName.value = state.booking.name || '';
      if (fPhone) fPhone.value = state.booking.phone || '';
      if (fEmail) fEmail.value = state.booking.email || '';
    }
    updateEmailAssistUI(fEmail, emailTypoHint);
    openModal(bModal, '#fName');
  });

  openManageFromErr?.addEventListener('click', () => {
    const typedEmail = cleanEmailRaw(fEmail?.value || '').toLowerCase();
    forceCloseAllModals();
    renderManage(typedEmail, { openRecovery: Boolean(typedEmail) });
    openModal(mModal);
  });

  const showPhoneConflict = (err, step) => {
    const payload = err.payload || {};
    const maskedEmail = typeof payload.maskedEmail === 'string' ? payload.maskedEmail.trim() : '';
    const bookingId = typeof payload.bookingId === 'string' ? payload.bookingId.trim() : '';
    const sameName = Boolean(payload.sameName);
    const canConfirm = payload.canConfirmDifferentPerson !== undefined
      ? Boolean(payload.canConfirmDifferentPerson)
      : !sameName;

    state.phoneConflictCtx = { step, maskedEmail, bookingId, sameName, canConfirm };

    if (formErr) formErr.hidden = true;
    if (otpErr) otpErr.hidden = true;

    if (phoneConflictText) {
      phoneConflictText.textContent = maskedEmail
        ? `На этот телефон уже есть бронь${bookingId ? ` № ${bookingId}` : ''} на почту ${maskedEmail}.`
        : (err.message || 'На этот телефон уже есть активная бронь на другую почту.');
    }
    if (phoneConflictSub) {
      phoneConflictSub.textContent = canConfirm
        ? 'Если это ваша запись — войдите в неё. Если вы записываете другого человека (например, ребёнка) на этот же номер — подтвердите ниже.'
        : 'Если это ваша запись — войдите в неё, чтобы не создавать дубль. Для записи другого человека на этот же номер укажите его имя и фамилию.';
    }
    if (btnPhoneConfirmOther) {
      btnPhoneConfirmOther.textContent = canConfirm
        ? 'Это другой человек — продолжить'
        : 'Записать другого человека';
    }
    if (phoneConflictBox) {
      phoneConflictBox.hidden = false;
      applyRuTypograf(phoneConflictBox);
      setTimeout(() => {
        phoneConflictBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 20);
    }
  };

  const submitBookingStep1 = async (forceConfirmDiff = false) => {
    if (sendCodeInFlight) return;
    updateEmailAssistUI(fEmail, emailTypoHint);
    const name = fName ? fName.value.trim().replace(/\s+/g, ' ') : '';
    const phone = fPhone ? formatRuPhoneInput(fPhone.value) : '';
    if (fPhone && phone) fPhone.value = phone;
    const rawEmail = fEmail ? cleanEmailRaw(fEmail.value) : '';
    const email = rawEmail.toLowerCase();
    const consent = fConsent ? fConsent.checked : false;
    const hp = fHp ? fHp.value : '';
    const confirmDifferentPerson = Boolean(forceConfirmDiff || state.confirmDifferentPerson);

    if (name.length < 2) {
      if (formErr) { formErr.textContent = 'Укажите ваше имя и фамилию.'; formErr.hidden = false; }
      fName?.focus();
      return;
    }
    if (name.length > 120) {
      if (formErr) { formErr.textContent = 'Имя слишком длинное (максимум 120 символов).'; formErr.hidden = false; }
      fName?.focus();
      return;
    }
    const phoneErr = validatePhoneInput(phone);
    if (phoneErr) {
      if (formErr) { formErr.textContent = phoneErr; formErr.hidden = false; }
      fPhone?.focus();
      return;
    }
    const emailErr = validateEmailValue(rawEmail);
    if (emailErr) {
      if (formErr) { formErr.textContent = emailErr; formErr.hidden = false; }
      fEmail?.focus();
      return;
    }
    if (!consent) {
      if (formErr) { formErr.textContent = 'Отметьте согласие на обработку персональных данных.'; formErr.hidden = false; }
      return;
    }
    if (formErr) formErr.hidden = true;
    if (openManageFromErr) openManageFromErr.hidden = true;
    hidePhoneConflict();

    const s = getSelection();
    if (!s.count) return;

    state.pendingForm = {
      name,
      phone,
      email,
      consent,
      hp,
      confirmDifferentPerson,
      selectionMode: s.mode,
      selectionIds: [...s.ids],
    };
    sendCodeInFlight = true;
    if (fSubmit) {
      fSubmit.disabled = true;
      fSubmit.textContent = 'Отправляем код...';
    }
    try {
      const res = await apiCall('/send-code', {
        method: 'POST',
        body: { email, purpose: 'booking', name, phone, confirmDifferentPerson, hp },
      });
      showBookingStep2(email, res.resendAfterSec || 30, res.devPreviewCode || '');
    } catch (err) {
      if (err.code === 'COOLDOWN') {
        showBookingStep2(email, err.payload?.retryAfterSec || 25, '');
      } else if (err.code === 'PHONE_ALREADY_HAS_BOOKING') {
        showPhoneConflict(err, 'step1');
      } else {
        if (formErr) {
          formErr.textContent = err.message;
          formErr.hidden = false;
          setTimeout(() => formErr.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 20);
        }
        if (err.code === 'EMAIL_ALREADY_HAS_BOOKING' && openManageFromErr) {
          openManageFromErr.hidden = false;
        }
      }
    } finally {
      sendCodeInFlight = false;
      if (fSubmit) {
        fSubmit.disabled = false;
        fSubmit.textContent = 'Получить код на\u00A0почту';
      }
    }
  };

  bookingForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    submitBookingStep1(false);
  });

  otpResend?.addEventListener('click', async () => {
    if (!state.pendingForm || otpResend.disabled || sendCodeInFlight) return;
    sendCodeInFlight = true;
    otpResend.disabled = true;
    otpResend.textContent = 'Отправляем...';
    if (otpErr) otpErr.hidden = true;
    hidePhoneConflict();
    try {
      const res = await apiCall('/send-code', {
        method: 'POST',
        body: {
          email: state.pendingForm.email,
          purpose: 'booking',
          name: state.pendingForm.name,
          phone: state.pendingForm.phone,
          confirmDifferentPerson: Boolean(state.pendingForm.confirmDifferentPerson || state.confirmDifferentPerson),
          hp: state.pendingForm.hp,
        },
      });
      if (otpDevHint) {
        if (res.devPreviewCode) {
          otpDevHint.textContent = `Локальный предпросмотр (до подключения SMTP): код ${res.devPreviewCode}`;
          otpDevHint.hidden = false;
        } else {
          otpDevHint.hidden = true;
        }
      }
      startOtpTimer(res.resendAfterSec || 30);
    } catch (err) {
      if (err.code === 'PHONE_ALREADY_HAS_BOOKING') {
        showPhoneConflict(err, 'step2');
      } else if (otpErr) {
        otpErr.textContent = err.message;
        otpErr.hidden = false;
      }
      startOtpTimer(err.payload?.retryAfterSec || 15);
    } finally {
      sendCodeInFlight = false;
    }
  });

  const submitBookingStep2 = async (forceConfirmDiff = false) => {
    if (verifyOtpInFlight) return;
    if (!state.pendingForm) {
      showBookingStep1();
      return;
    }
    const code = (fOtpCode?.value || '').replace(/\D/g, '');
    if (code.length !== 4) {
      if (otpErr) {
        otpErr.textContent = 'Введите 4-значный код из письма.';
        otpErr.hidden = false;
      }
      fOtpCode?.focus();
      return;
    }
    if (otpErr) otpErr.hidden = true;
    hidePhoneConflict();

    const s = getSelection();
    const targetMode = state.pendingForm.selectionMode || s.mode;
    const targetIds = Array.isArray(state.pendingForm.selectionIds) && state.pendingForm.selectionIds.length
      ? state.pendingForm.selectionIds
      : s.ids;
    if (!targetIds.length) return;

    const confirmDifferentPerson = Boolean(
      forceConfirmDiff || state.confirmDifferentPerson || state.pendingForm.confirmDifferentPerson
    );
    state.pendingForm.confirmDifferentPerson = confirmDifferentPerson;

    verifyOtpInFlight = true;
    if (otpChangeEmail) otpChangeEmail.disabled = true;
    if (otpResend) otpResend.disabled = true;
    if (otpSubmit) {
      otpSubmit.disabled = true;
      otpSubmit.textContent = 'Подтверждаем...';
    }
    try {
      const res = await apiCall('/bookings', {
        method: 'POST',
        body: {
          name: state.pendingForm.name,
          phone: state.pendingForm.phone,
          email: state.pendingForm.email,
          consent: state.pendingForm.consent,
          hp: state.pendingForm.hp,
          code,
          mode: targetMode,
          classIds: targetIds,
          confirmDifferentPerson,
        },
      });
      if (!isValidBooking(res.booking)) {
        throw new Error('Не удалось подтвердить бронь. Обновите страницу и попробуйте снова.');
      }
      stopOtpTimer();
      saveLocalBooking(res.booking);
      clearUrlBookingParam();
      state.pendingForm = null;
      state.confirmDifferentPerson = false;
      if (fName) fName.value = '';
      if (fPhone) fPhone.value = '';
      if (fEmail) fEmail.value = '';
      updateEmailAssistUI(fEmail, emailTypoHint);
      state.selected.clear();
      state.mode = 'single';
      state.autoUpgraded = false;
      state.manageNotice = res.deduplicated
        ? 'Эта запись уже подтверждена и активна.'
        : 'Бронь подтверждена! Письмо с деталями отправлено на вашу почту.';
      verifyOtpInFlight = false;
      forceCloseAllModals();
      render();
      renderManage();
      openModal(mModal);
      return;
    } catch (err) {
      if (err.code === 'ALREADY_BOOKED' && err.payload?.existingBooking) {
        stopOtpTimer();
        saveLocalBooking(err.payload.existingBooking);
        state.pendingForm = null;
        state.confirmDifferentPerson = false;
        state.manageNotice = err.message;
        verifyOtpInFlight = false;
        forceCloseAllModals();
        render();
        renderManage();
        openModal(mModal);
        return;
      }
      if (err.code === 'PHONE_ALREADY_HAS_BOOKING') {
        showPhoneConflict(err, 'step2');
        return;
      }
      if (otpErr) {
        otpErr.textContent = err.message;
        otpErr.hidden = false;
      }
    } finally {
      verifyOtpInFlight = false;
      if (otpChangeEmail) otpChangeEmail.disabled = false;
      updateResendButtonText();
      if (otpSubmit) {
        otpSubmit.disabled = false;
        otpSubmit.textContent = 'Подтвердить бронь';
      }
    }
  };

  otpForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    submitBookingStep2(false);
  });

  btnPhoneLoginExisting?.addEventListener('click', () => {
    const ctx = state.phoneConflictCtx;
    hidePhoneConflict();
    forceCloseAllModals();
    if (
      state.booking &&
      state.booking.status === 'active' &&
      (!ctx?.bookingId || state.booking.id === ctx.bookingId)
    ) {
      renderManage();
      openModal(mModal);
      return;
    }
    state.manageNotice = ctx?.maskedEmail
      ? `На этот телефон уже оформлена бронь${ctx.bookingId ? ` № ${ctx.bookingId}` : ''} (почта ${ctx.maskedEmail}). Введите эту почту ниже, чтобы получить код входа.`
      : 'Введите почту, на которую оформлена ваша бронь, чтобы получить код входа.';
    renderManage('', { openRecovery: true });
    openModal(mModal, '#recEmail');
  });

  btnPhoneConfirmOther?.addEventListener('click', () => {
    const ctx = state.phoneConflictCtx;
    hidePhoneConflict();
    state.confirmDifferentPerson = true;
    if (state.pendingForm) state.pendingForm.confirmDifferentPerson = true;

    if (ctx && !ctx.canConfirm) {
      showBookingStep1();
      if (formErr) {
        formErr.textContent = 'Укажите имя и фамилию другого участника в поле выше и нажмите «Получить код на почту».';
        formErr.hidden = false;
      }
      if (fName) {
        fName.focus();
        if (typeof fName.select === 'function') fName.select();
      }
      return;
    }

    if (ctx?.step === 'step2') {
      submitBookingStep2(true);
    } else {
      submitBookingStep1(true);
    }
  });

  /* -------------------------------------------------------
     «Моя бронь» Modal: View, Reschedule, Cancel & Email Recovery
     ------------------------------------------------------- */
  const startRescheduleFromBooking = (b) => {
    if (!b || b.status !== 'active') return;
    state.editingBooking = b;
    if (b.mode === 'fullpass' || (Array.isArray(b.ids) && b.ids.length === CLASSES.length)) {
      state.mode = 'fullpass';
      state.selected.clear();
      state.autoUpgraded = false;
    } else {
      state.mode = 'single';
      const ids = Array.isArray(b.ids) && b.ids.length
        ? b.ids
        : (b.classes || []).map((c) => c.id).filter(Boolean);
      state.selected = new Set(ids);
      state.autoUpgraded = false;
    }
    closeAllModals(false);
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderEmptyAndRecovery = (body, customTitle = '', customSub = '', prefillEmail = '', forceOpenRecovery = false) => {
    const noticeHtml = state.manageNotice
      ? `<p class="manage-notice">${esc(state.manageNotice)}</p>`
      : '';
    state.manageNotice = '';

    body.innerHTML = `
      ${noticeHtml}
      <div class="manage-empty">
        <p class="manage-empty__title">${esc(customTitle || 'У вас пока нет активной брони.')}</p>
        <p class="manage-empty__sub">${esc(customSub || 'Выберите нужные классы или FULL PASS на странице и оформите бронь.')}</p>
      </div>
      <div class="recover-box">
        <button class="recover-box__toggle" id="recToggle" type="button">
          Уже бронировали? <strong>Найти по почте</strong>
        </button>
        <form class="recover-box__form" id="recEmailForm" novalidate hidden>
          <div class="field">
            <label for="recEmail">Email, указанный при бронировании</label>
            <input id="recEmail" type="email" autocomplete="email" placeholder="name@example.com" required>
            <button class="typo-hint" id="recEmailTypoHint" type="button" hidden></button>
          </div>
          <p class="form-err" id="recErr" hidden></p>
          <button class="btn btn--outline btn--sm btn--block" id="recSendBtn" type="submit">Получить код на почту</button>
        </form>
        <form class="recover-box__form" id="recCodeForm" novalidate hidden>
          <div class="otp-step__head">
            <div class="otp-step__sent">Код отправлен на <strong id="recEmailLabel"></strong></div>
            <button class="inline-link" id="recBackBtn" type="button">Изменить</button>
          </div>
          <div class="field">
            <label for="recCode">4-значный код из письма</label>
            <input id="recCode" class="otp-input num" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code" maxlength="4" placeholder="0000" required>
            <div class="field__hint">Если письма нет во «Входящих», проверьте папку «Спам».</div>
          </div>
          <p class="otp-dev-hint" id="recDevHint" hidden></p>
          <p class="form-err" id="recCodeErr" hidden></p>
          <button class="btn btn--sm btn--block" id="recVerifyBtn" type="submit">Открыть мою бронь</button>
          <button class="otp-resend" id="recResendBtn" type="button" disabled>Отправить код повторно</button>
        </form>
      </div>
    `;
    applyRuTypograf(body);
    stopRecTimer();

    const recToggle = body.querySelector('#recToggle');
    const recEmailForm = body.querySelector('#recEmailForm');
    const recCodeForm = body.querySelector('#recCodeForm');
    const recEmail = body.querySelector('#recEmail');
    const recEmailTypoHint = body.querySelector('#recEmailTypoHint');
    const recErr = body.querySelector('#recErr');
    const recSendBtn = body.querySelector('#recSendBtn');
    const recEmailLabel = body.querySelector('#recEmailLabel');
    const recBackBtn = body.querySelector('#recBackBtn');
    const recCode = body.querySelector('#recCode');
    const recDevHint = body.querySelector('#recDevHint');
    const recCodeErr = body.querySelector('#recCodeErr');
    const recVerifyBtn = body.querySelector('#recVerifyBtn');
    const recResendBtn = body.querySelector('#recResendBtn');

    let targetEmail = '';
    let recSendInFlight = false;
    let recVerifyInFlight = false;
    let recSecondsLeft = 0;

    const updateRecResendUI = () => {
      if (!recResendBtn) return;
      if (recSecondsLeft > 0) {
        recResendBtn.disabled = true;
        recResendBtn.textContent = `Отправить код повторно (${recSecondsLeft}\u00A0с)`;
      } else {
        recResendBtn.disabled = recVerifyInFlight;
        recResendBtn.textContent = 'Отправить код повторно';
      }
    };

    const startRecTimer = (seconds = 30) => {
      stopRecTimer();
      recSecondsLeft = Math.max(0, Math.round(seconds));
      updateRecResendUI();
      if (recSecondsLeft > 0) {
        recTimerId = setInterval(() => {
          recSecondsLeft -= 1;
          updateRecResendUI();
          if (recSecondsLeft <= 0) stopRecTimer();
        }, 1000);
      }
    };

    bindEmailAssist(recEmail, recEmailTypoHint, () => {
      if (recErr && !recErr.hidden) recErr.hidden = true;
    });

    recToggle?.addEventListener('click', () => {
      if (!recEmailForm) return;
      stopRecTimer();
      const open = recEmailForm.hidden;
      recEmailForm.hidden = !open;
      recCodeForm.hidden = true;
      if (open) setTimeout(() => recEmail?.focus(), 30);
    });

    if ((prefillEmail || forceOpenRecovery) && recEmailForm && recEmail) {
      recEmailForm.hidden = false;
      if (prefillEmail) {
        recEmail.value = prefillEmail;
        updateEmailAssistUI(recEmail, recEmailTypoHint);
      }
    }

    recCode?.addEventListener('input', () => {
      recCode.value = recCode.value.replace(/\D/g, '').slice(0, 4);
    });

    recBackBtn?.addEventListener('click', () => {
      if (recVerifyInFlight) return;
      stopRecTimer();
      recCodeForm.hidden = true;
      recEmailForm.hidden = false;
      recEmail?.focus();
    });

    const requestRecoveryOtp = async (em, isResend = false) => {
      if (recSendInFlight) return;
      recSendInFlight = true;
      if (isResend && recResendBtn) {
        recResendBtn.disabled = true;
        recResendBtn.textContent = 'Отправляем...';
        if (recCodeErr) recCodeErr.hidden = true;
      } else {
        recErr.hidden = true;
        recSendBtn.disabled = true;
        recSendBtn.textContent = 'Отправляем код...';
      }
      try {
        const res = await apiCall('/send-code', {
          method: 'POST',
          body: { email: em, purpose: 'recover' },
        });
        targetEmail = em;
        recEmailLabel.textContent = em;
        recEmailForm.hidden = true;
        recCodeForm.hidden = false;
        if (!isResend) recCode.value = '';
        if (recDevHint) {
          if (res.devPreviewCode) {
            recDevHint.textContent = `Локальный предпросмотр (до подключения SMTP): код ${res.devPreviewCode}`;
            recDevHint.hidden = false;
          } else {
            recDevHint.hidden = true;
          }
        }
        startRecTimer(res.resendAfterSec || 30);
        setTimeout(() => {
          if (mModal?.classList.contains('is-open')) recCode?.focus();
        }, 30);
      } catch (err) {
        if (err.code === 'COOLDOWN') {
          targetEmail = em;
          recEmailLabel.textContent = em;
          recEmailForm.hidden = true;
          recCodeForm.hidden = false;
          if (recDevHint) recDevHint.hidden = true;
          startRecTimer(err.payload?.retryAfterSec || 20);
          setTimeout(() => {
            if (mModal?.classList.contains('is-open')) recCode?.focus();
          }, 30);
        } else if (isResend) {
          if (recCodeErr) {
            recCodeErr.textContent = err.message;
            recCodeErr.hidden = false;
          }
          startRecTimer(err.payload?.retryAfterSec || 15);
        } else {
          recErr.textContent = err.message;
          recErr.hidden = false;
        }
      } finally {
        recSendInFlight = false;
        recSendBtn.disabled = false;
        recSendBtn.textContent = 'Получить код на почту';
      }
    };

    recEmailForm?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const rawEm = cleanEmailRaw(recEmail?.value || '');
      const emailErr = validateEmailValue(rawEm);
      if (emailErr) {
        recErr.textContent = emailErr;
        recErr.hidden = false;
        recEmail?.focus();
        return;
      }
      requestRecoveryOtp(rawEm.toLowerCase(), false);
    });

    recResendBtn?.addEventListener('click', () => {
      if (!targetEmail || recResendBtn.disabled || recVerifyInFlight) return;
      requestRecoveryOtp(targetEmail, true);
    });

    recCodeForm?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (recVerifyInFlight) return;
      const code = (recCode?.value || '').replace(/\D/g, '');
      if (code.length !== 4) {
        recCodeErr.textContent = 'Введите 4-значный код из письма.';
        recCodeErr.hidden = false;
        recCode?.focus();
        return;
      }
      recCodeErr.hidden = true;
      recVerifyInFlight = true;
      if (recBackBtn) recBackBtn.disabled = true;
      if (recResendBtn) recResendBtn.disabled = true;
      recVerifyBtn.disabled = true;
      recVerifyBtn.textContent = 'Проверяем...';
      try {
        const res = await apiCall('/recover/verify', {
          method: 'POST',
          body: { email: targetEmail, code },
        });
        if (!isValidBooking(res.booking)) {
          throw new Error('Не удалось загрузить бронь. Попробуйте ещё раз.');
        }
        stopRecTimer();
        saveLocalBooking(res.booking);
        clearUrlBookingParam();
        if (state.editingBooking) state.editingBooking = res.booking;
        render();
        renderManage();
      } catch (err) {
        recCodeErr.textContent = err.message;
        recCodeErr.hidden = false;
      } finally {
        recVerifyInFlight = false;
        if (recBackBtn) recBackBtn.disabled = false;
        updateRecResendUI();
        recVerifyBtn.disabled = false;
        recVerifyBtn.textContent = 'Открыть мою бронь';
      }
    });
  };

  const renderManage = (prefillEmail = '', options = {}) => {
    const body = document.getElementById('manageBody');
    const titleEl = document.getElementById('mmTitle');
    if (titleEl) titleEl.textContent = 'Моя бронь';
    if (!body) return;

    const forceOpenRecovery = Boolean(options && options.openRecovery);
    const b = state.booking;
    const mismatchPrefill = Boolean(
      prefillEmail &&
      b &&
      b.status === 'active' &&
      typeof b.email === 'string' &&
      b.email.toLowerCase() !== prefillEmail.toLowerCase()
    );
    if (!b || b.status !== 'active' || mismatchPrefill || (forceOpenRecovery && !prefillEmail)) {
      if (b && b.status === 'cancelled' && !prefillEmail && !forceOpenRecovery) {
        renderEmptyAndRecovery(
          body,
          `Бронь ${b.id ? `№ ${b.id} ` : ''}отменена.`,
          'Вы в любой момент можете выбрать классы и оформить новую запись.'
        );
      } else {
        renderEmptyAndRecovery(body, '', '', prefillEmail, forceOpenRecovery);
      }
      return;
    }

    const tariffTitle = b.title || (b.mode === 'fullpass' ? 'FULL PASS (6 классов)' : `Выбрано: ${b.classes.length}`);
    const listHtml = b.classes.map((c, idx) => {
      const legacyId = Array.isArray(b.ids) ? b.ids[idx] : undefined;
      const matched = CLASSES.find((x) =>
        (c && c.id && x.id === c.id) ||
        (legacyId && x.id === legacyId) ||
        (c && c.title && x.title === c.title)
      );
      const day = (c && c.day) || (matched && matched.day) || '';
      const title = (c && c.title) || (matched && matched.title) || '';
      const coach = (c && typeof c.coach === 'string' && c.coach.trim())
        ? c.coach.trim()
        : (matched && matched.coach ? matched.coach : '');
      return `<li><strong>${esc(day)}</strong> — ${esc(title)}${coach ? ` (${esc(coach)})` : ''}</li>`;
    }).join('');

    const participant = [b.name, b.phone]
      .map((v) => (typeof v === 'string' ? v.trim() : ''))
      .filter(Boolean)
      .join(' · ');
    const emailLine = typeof b.email === 'string' && b.email.trim() ? b.email.trim() : '';
    const noticeHtml = state.manageNotice
      ? `<p class="manage-notice">${esc(state.manageNotice)}</p>`
      : '';
    state.manageNotice = '';

    body.innerHTML = `
      ${noticeHtml}
      <span class="status-tag">Подтверждена${b.id ? ` · № ${esc(b.id)}` : ''}</span>
      <div class="summary">
        <div class="summary__top">
          <strong>${esc(tariffTitle)}</strong>
          <span class="summary__sum num">${fmt(Number(b.total) || 0)}</span>
        </div>
        <ul class="summary__list">${listHtml}</ul>
        ${(participant || emailLine || b.token) ? `
          <div class="manage-participant">
            <div class="manage-participant__head">
              <div>${participant ? esc(participant) : 'Контактные данные'}</div>
              ${b.token ? `<button class="inline-link" id="btnToggleContacts" type="button">Исправить имя / телефон</button>` : ''}
            </div>
            ${emailLine ? `<span>Почта: ${esc(emailLine)}</span>` : ''}
          </div>
        ` : ''}
        <div class="summary__note">Оплата переводом на&nbsp;Сбер по&nbsp;номеру <span class="nowrap">+7&nbsp;(927)&nbsp;927-57-36</span> (Галина)</div>
      </div>

      <div class="manage-actions" id="manageActions">
        <button class="btn btn--neutral btn--sm" id="btnEditClasses" type="button">Изменить классы</button>
        <button class="btn btn--danger-outline btn--sm" id="btnAskCancel" type="button">Отменить бронь</button>
      </div>

      <form class="manage-contacts" id="manageContactsForm" novalidate hidden>
        <div class="field">
          <label for="editContactName">Имя и фамилия</label>
          <input id="editContactName" type="text" autocomplete="name" maxlength="120" value="${esc(b.name || '')}" required>
        </div>
        <div class="field">
          <label for="editContactPhone">Телефон</label>
          <input id="editContactPhone" type="tel" autocomplete="tel" value="${esc(b.phone || '')}" required>
        </div>
        <p class="form-err" id="editContactErr" hidden></p>
        <button class="btn btn--subtle btn--sm btn--block manage-contacts__phone-confirm" id="btnConfirmContactPhone" type="button" hidden>Подтвердить этот номер для участника</button>
        <div class="manage-contacts__btns">
          <button class="btn btn--neutral btn--sm" id="btnSaveContacts" type="submit">Сохранить</button>
          <button class="btn btn--danger-outline btn--sm" id="btnCancelContacts" type="button">Отмена</button>
        </div>
      </form>

      <div class="manage-confirm" id="manageCancelConfirm" hidden>
        <p class="manage-confirm__text">Отменить бронь${b.id ? ` № ${esc(b.id)}` : ''}? Запись будет снята.</p>
        <p class="form-err" id="cancelErr" hidden></p>
        <div class="manage-confirm__btns">
          <button class="btn btn--danger-outline btn--sm" id="btnConfirmCancel" type="button">Да, отменить</button>
          <button class="btn btn--neutral btn--sm" id="btnKeepBooking" type="button">Оставить</button>
        </div>
      </div>

      ${b.token ? `
        <div class="manage-link-row">
          <span class="manage-link-row__hint">Персональная ссылка для доступа с любого устройства</span>
          <button class="inline-link" id="btnCopyManageLink" type="button">Скопировать ссылку</button>
        </div>
      ` : ''}
    `;
    applyRuTypograf(body);

    const btnEditClasses = body.querySelector('#btnEditClasses');
    const btnAskCancel = body.querySelector('#btnAskCancel');
    const manageActions = body.querySelector('#manageActions');
    const cancelBox = body.querySelector('#manageCancelConfirm');
    const btnConfirmCancel = body.querySelector('#btnConfirmCancel');
    const btnKeepBooking = body.querySelector('#btnKeepBooking');
    const cancelErr = body.querySelector('#cancelErr');
    const btnCopyManageLink = body.querySelector('#btnCopyManageLink');

    const btnToggleContacts = body.querySelector('#btnToggleContacts');
    const contactsForm = body.querySelector('#manageContactsForm');
    const editContactName = body.querySelector('#editContactName');
    const editContactPhone = body.querySelector('#editContactPhone');
    const editContactErr = body.querySelector('#editContactErr');
    const btnConfirmContactPhone = body.querySelector('#btnConfirmContactPhone');
    const btnSaveContacts = body.querySelector('#btnSaveContacts');
    const btnCancelContacts = body.querySelector('#btnCancelContacts');

    btnEditClasses?.addEventListener('click', () => startRescheduleFromBooking(b));

    btnToggleContacts?.addEventListener('click', () => {
      if (!contactsForm) return;
      const willOpen = contactsForm.hidden;
      contactsForm.hidden = !willOpen;
      if (cancelBox) cancelBox.hidden = true;
      if (manageActions) manageActions.hidden = willOpen;
      if (editContactErr) editContactErr.hidden = true;
      if (btnConfirmContactPhone) btnConfirmContactPhone.hidden = true;
      if (willOpen) {
        if (editContactName) editContactName.value = b.name || '';
        if (editContactPhone) editContactPhone.value = b.phone || '';
        setTimeout(() => editContactName?.focus({ preventScroll: true }), 30);
      }
    });

    btnCancelContacts?.addEventListener('click', () => {
      if (contactsSaveInFlight) return;
      if (contactsForm) contactsForm.hidden = true;
      if (manageActions) manageActions.hidden = false;
    });

    editContactPhone?.addEventListener('input', () => {
      if (btnConfirmContactPhone) btnConfirmContactPhone.hidden = true;
      if (editContactErr) editContactErr.hidden = true;
    });

    editContactPhone?.addEventListener('blur', () => {
      if (editContactPhone.value.trim()) {
        editContactPhone.value = formatRuPhoneInput(editContactPhone.value);
      }
    });

    const saveContacts = async (confirmDifferentPerson = false) => {
      if (contactsSaveInFlight || !b.token) return;
      const nextName = (editContactName?.value || '').trim().replace(/\s+/g, ' ');
      const nextPhone = formatRuPhoneInput(editContactPhone?.value || '');
      if (editContactPhone && nextPhone) editContactPhone.value = nextPhone;

      if (nextName.length < 2) {
        if (editContactErr) { editContactErr.textContent = 'Укажите имя и фамилию.'; editContactErr.hidden = false; }
        editContactName?.focus();
        return;
      }
      if (nextName.length > 120) {
        if (editContactErr) { editContactErr.textContent = 'Имя слишком длинное (максимум 120 символов).'; editContactErr.hidden = false; }
        editContactName?.focus();
        return;
      }
      const pErr = validatePhoneInput(nextPhone);
      if (pErr) {
        if (editContactErr) { editContactErr.textContent = pErr; editContactErr.hidden = false; }
        editContactPhone?.focus();
        return;
      }
      if (editContactErr) editContactErr.hidden = true;
      if (btnConfirmContactPhone) btnConfirmContactPhone.hidden = true;

      contactsSaveInFlight = true;
      if (btnSaveContacts) {
        btnSaveContacts.disabled = true;
        btnSaveContacts.textContent = 'Сохраняем...';
      }
      if (btnCancelContacts) btnCancelContacts.disabled = true;

      try {
        const res = await apiCall(`/bookings/${encodeURIComponent(b.token)}/contacts`, {
          method: 'PATCH',
          body: { name: nextName, phone: nextPhone, confirmDifferentPerson: Boolean(confirmDifferentPerson) },
        });
        if (!isValidBooking(res.booking)) {
          throw new Error('Не удалось сохранить контакты. Попробуйте ещё раз.');
        }
        saveLocalBooking(res.booking);
        if (state.editingBooking && state.editingBooking.token === b.token) {
          state.editingBooking = res.booking;
        }
        state.manageNotice = res.unchanged
          ? 'Контактные данные не изменились.'
          : 'Контактные данные обновлены.';
        contactsSaveInFlight = false;
        render();
        renderManage();
        return;
      } catch (err) {
        if (err.code === 'NOT_ACTIVE' && err.payload?.currentBooking) {
          saveLocalBooking(err.payload.currentBooking);
          syncUrlBookingParam(err.payload.currentBooking.token);
          if (state.editingBooking) {
            state.editingBooking = err.payload.currentBooking.status === 'active' ? err.payload.currentBooking : null;
          }
          state.manageNotice = 'Данные брони обновлены — повторите изменение контактов при необходимости.';
          contactsSaveInFlight = false;
          render();
          renderManage();
          return;
        }
        if (editContactErr) {
          editContactErr.textContent = err.message || 'Не удалось сохранить контакты.';
          editContactErr.hidden = false;
        }
        if (err.code === 'PHONE_ALREADY_HAS_BOOKING' && err.payload?.canConfirmDifferentPerson !== false && btnConfirmContactPhone) {
          btnConfirmContactPhone.hidden = false;
        }
      } finally {
        contactsSaveInFlight = false;
        if (btnSaveContacts) {
          btnSaveContacts.disabled = false;
          btnSaveContacts.textContent = 'Сохранить';
        }
        if (btnCancelContacts) btnCancelContacts.disabled = false;
      }
    };

    contactsForm?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      saveContacts(false);
    });

    btnConfirmContactPhone?.addEventListener('click', () => {
      saveContacts(true);
    });

    btnAskCancel?.addEventListener('click', () => {
      if (contactsForm) contactsForm.hidden = true;
      if (manageActions) manageActions.hidden = true;
      if (cancelBox) cancelBox.hidden = false;
    });

    btnKeepBooking?.addEventListener('click', () => {
      if (cancelInFlight) return;
      if (cancelBox) cancelBox.hidden = true;
      if (manageActions) manageActions.hidden = false;
    });

    btnConfirmCancel?.addEventListener('click', async () => {
      if (cancelInFlight) return;
      if (!b.token) {
        saveLocalBooking({ ...b, status: 'cancelled' });
        if (state.editingBooking) exitEditMode();
        render();
        renderManage();
        return;
      }
      cancelInFlight = true;
      btnConfirmCancel.disabled = true;
      btnConfirmCancel.textContent = 'Отменяем...';
      if (btnKeepBooking) btnKeepBooking.disabled = true;
      if (cancelErr) cancelErr.hidden = true;
      try {
        const res = await apiCall(`/bookings/${encodeURIComponent(b.token)}/cancel`, { method: 'POST', body: {} });
        if (!isValidBooking(res.booking)) {
          throw new Error('Не удалось отменить бронь. Попробуйте ещё раз.');
        }
        saveLocalBooking(res.booking);
        clearUrlBookingParam();
        if (state.editingBooking) exitEditMode();
        cancelInFlight = false;
        render();
        renderManage();
      } catch (err) {
        if (err.code === 'NOT_ACTIVE' && err.payload?.currentBooking) {
          saveLocalBooking(err.payload.currentBooking);
          syncUrlBookingParam(err.payload.currentBooking.token);
          if (err.payload.currentBooking.status !== 'active' && state.editingBooking) {
            exitEditMode();
          }
          cancelInFlight = false;
          render();
          renderManage();
          return;
        }
        if (cancelErr) {
          cancelErr.textContent = err.message;
          cancelErr.hidden = false;
        }
        btnConfirmCancel.disabled = false;
        btnConfirmCancel.textContent = 'Да, отменить';
        if (btnKeepBooking) btnKeepBooking.disabled = false;
      } finally {
        cancelInFlight = false;
      }
    });

    btnCopyManageLink?.addEventListener('click', async () => {
      const shareUrl = getBookingShareUrl(b.token);
      try {
        await navigator.clipboard.writeText(shareUrl);
        btnCopyManageLink.textContent = 'Ссылка скопирована ✓';
        setTimeout(() => { btnCopyManageLink.textContent = 'Скопировать ссылку'; }, 2400);
      } catch {
        window.prompt('Скопируйте ссылку на вашу бронь:', shareUrl);
      }
    });
  };

  async function loadBookingByToken(rawToken, openAfter = false, fromUrl = false) {
    const token = String(rawToken || '').trim().toLowerCase();
    if (!token || !/^[a-f0-9]{24,64}$/.test(token)) {
      if (fromUrl) clearUrlBookingParam();
      if (openAfter) {
        state.manageNotice = (state.booking && state.booking.status === 'active')
          ? 'Ссылка из адресной строки недействительна. Ниже открыта ваша сохранённая бронь.'
          : 'Ссылка на бронь недействительна или устарела.';
        renderManage();
        openModal(mModal);
      }
      return;
    }

    const startVersion = bookingStateVersion;
    const reqSeq = ++activeLoadSeq;
    let recoveryPrefill = '';

    if (openAfter) {
      const body = document.getElementById('manageBody');
      if (body) {
        body.innerHTML = '<div class="manage-empty"><p class="manage-empty__sub">Загружаем вашу бронь...</p></div>';
      }
      openModal(mModal);
    }

    try {
      const res = await apiCall(`/bookings/${encodeURIComponent(token)}`);
      if (reqSeq !== activeLoadSeq) return;
      if (!openAfter && bookingStateVersion !== startVersion) return;

      if (isValidBooking(res.booking)) {
        const incoming = res.booking;
        if (incoming.status === 'cancelled') {
          if (fromUrl) clearUrlBookingParam();
          if (fromUrl && state.booking && state.booking.status === 'active' && state.booking.id !== incoming.id) {
            // Do NOT overwrite an already-active newer booking in localStorage with an old cancelled email link
            state.manageNotice = `Ссылка из старого письма относится к отменённой брони${incoming.id ? ` № ${incoming.id}` : ''}. Ниже открыта ваша актуальная запись.`;
          } else {
            saveLocalBooking(incoming);
            if (state.editingBooking) {
              state.editingBooking = null;
              state.selected.clear();
              state.mode = 'single';
              state.autoUpgraded = false;
            }
            if (res.hasNewerActiveBooking) {
              state.manageNotice = `Эта ссылка относится к старой отменённой брони${incoming.id ? ` № ${incoming.id}` : ''}. На вашу почту уже есть новая активная запись — получите код ниже, чтобы открыть её.`;
              recoveryPrefill = typeof incoming.email === 'string' ? incoming.email : '';
            }
          }
        } else {
          saveLocalBooking(incoming);
          if (state.editingBooking) {
            if (incoming.status === 'active') {
              state.editingBooking = incoming;
            } else {
              state.editingBooking = null;
              state.selected.clear();
              state.mode = 'single';
              state.autoUpgraded = false;
            }
          }
          if (res.redirectedFromReplaced || fromUrl) {
            syncUrlBookingParam(incoming.token);
          }
        }
      }
    } catch (err) {
      if (reqSeq !== activeLoadSeq) return;
      if (err.status === 404 || err.code === 'NOT_FOUND') {
        if (fromUrl || (new URLSearchParams(window.location.search).get('booking') || '').toLowerCase() === token) {
          clearUrlBookingParam();
        }
        if (state.booking && state.booking.token === token) {
          saveLocalBooking(null);
          if (state.editingBooking) {
            state.editingBooking = null;
            state.selected.clear();
            state.mode = 'single';
            state.autoUpgraded = false;
          }
        }
      }
      if (openAfter) {
        if ((err.status === 404 || err.code === 'NOT_FOUND') && state.booking && state.booking.status === 'active') {
          state.manageNotice = 'Ссылка из адресной строки устарела или недействительна. Ниже открыта ваша сохранённая бронь.';
        } else {
          state.manageNotice = err.message || 'Не удалось найти бронь по ссылке.';
        }
      }
    }

    render();
    if (openAfter || mModal?.classList.contains('is-open')) {
      if (recoveryPrefill) {
        renderManage(recoveryPrefill, { openRecovery: true });
      } else {
        renderManage();
      }
    }
  }

  myBtn?.addEventListener('click', () => {
    if (isMutationInFlight()) return;
    renderManage();
    openModal(mModal);
    if (state.booking && state.booking.token) {
      loadBookingByToken(state.booking.token, false, false);
    }
  });

  /* -------------------------------------------------------
     Interactive Map (Leaflet + OSM + 2GIS/Yandex Routes)
     ------------------------------------------------------- */
  document.querySelectorAll('[data-gis-link]').forEach((a) => a.setAttribute('href', STUDIO_CONFIG.twoGisOrgUrl));
  document.querySelectorAll('[data-gis-route]').forEach((a) => a.setAttribute('href', STUDIO_CONFIG.twoGisRouteUrl));
  document.querySelectorAll('[data-yandex-link]').forEach((a) => a.setAttribute('href', STUDIO_CONFIG.yandexOrgUrl));
  document.querySelectorAll('[data-yandex-route]').forEach((a) => a.setAttribute('href', STUDIO_CONFIG.yandexRouteUrl));

  const mapEl = document.getElementById('map2gis');
  if (mapEl && window.L) {
    const coords = [54.7491, 55.999282];
    const map = window.L.map('map2gis', {
      center: coords,
      zoom: 17,
      scrollWheelZoom: false,
    });
    if (map.attributionControl) map.attributionControl.setPrefix(false);
    window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(map);

    const pinIcon = window.L.divIcon({
      className: '',
      html: '<div class="tu-pin"></div>',
      iconSize: [36, 36],
      iconAnchor: [18, 36],
      popupAnchor: [0, -34],
    });

    const studioMarker = window.L.marker(coords, { icon: pinIcon })
      .addTo(map)
      .bindPopup(
        '<div class="map-popup">' +
          '<strong class="map-popup__title">ТАНЦЫ УЛИЦ</strong>' +
          '<div class="map-popup__addr">Проспект Октября,&nbsp;28/2</div>' +
        '</div>',
        { maxWidth: 290, minWidth: 196 }
      )
      .openPopup();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        studioMarker.getPopup()?.update();
      });
    }
  } else if (mapEl) {
    mapEl.innerHTML = `
      <div class="map-fallback">
        <p class="map-fallback__addr">г.&nbsp;Уфа, Проспект Октября, 28/2</p>
        <div class="map-fallback__actions">
          <a class="btn" href="${STUDIO_CONFIG.twoGisOrgUrl}" target="_blank" rel="noopener">2ГИС ↗</a>
          <a class="btn btn--outline" href="${STUDIO_CONFIG.yandexOrgUrl}" target="_blank" rel="noopener">Яндекс Карты ↗</a>
        </div>
      </div>
    `;
  }

  render();
  applyRuTypograf(document.body);

  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.has('booking')) {
    loadBookingByToken(urlParams.get('booking') || '', true, true);
  } else if (state.booking && state.booking.token) {
    loadBookingByToken(state.booking.token, false, false);
  }
})();
