// Malaebna Application Controller
let STATE = loadState();
let timerId = null;
let secondsLeft = 300;
let ownerTarget = null;
let activeModalVenueId = null;
let activeModalTime = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.venues && parsed.venues[0]?.name?.en) return parsed;
    }
  } catch (e) {}
  return createInitialState();
}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE)); } catch (e) {}
}

function t(key) {
  return (I18N[STATE.lang] && I18N[STATE.lang][key]) || I18N.en[key] || key;
}

function L(obj) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[STATE.lang] || obj.en || '';
}

function dateLabel(dateId) {
  const d = DATES.find(x => x.id === dateId);
  return d ? d[STATE.lang] : dateId;
}

function sportLabel(sport) {
  if (sport === 'Football') return t('sportFootball');
  if (sport === 'Padel') return t('sportPadel');
  if (sport === 'Basketball') return t('sportBasketball');
  return sport;
}

function skillLabel(skill) {
  if (skill === 'Casual') return t('skillCasual');
  if (skill === 'Intermediate') return t('skillIntermediate');
  if (skill === 'Competitive') return t('skillCompetitive');
  return skill;
}

function payLabel(status) {
  if (status === 'Paid via CliQ') return t('paidCliq');
  if (status === 'Cash on Arrival' || status === 'Cash Pledge') return t('cashPledge');
  return t('pendingPay');
}

function posLabel(pos) {
  if (pos === 'GK') return t('posGK');
  if (pos === 'DEF') return t('posDEF');
  if (pos === 'MID') return t('posMID');
  if (pos === 'FWD') return t('posFWD');
  return t('posANY');
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
}

function applyLanguage() {
  const isAr = STATE.lang === 'ar';
  document.documentElement.lang = isAr ? 'ar' : 'en';
  document.documentElement.dir = isAr ? 'rtl' : 'ltr';

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (key === 'signInOtp' && STATE.signedIn) {
      el.textContent = t('signedIn');
    } else {
      el.textContent = t(key);
    }
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });

  // Translate area filter options cleanly
  const areaMap = {
    'Al-Madina St.': { en: 'Al-Madina Al-Munawwara St.', ar: 'شارع المدينة المنورة' },
    'West Amman': { en: 'West Amman', ar: 'عمّان الغربية' },
    Trax: { en: 'Trax Sports Hub', ar: 'مجمع تراكس الرياضي' }
  };
  document.querySelectorAll('#areaFilter option[data-area]').forEach(opt => {
    const k = opt.dataset.area;
    if (areaMap[k]) opt.textContent = areaMap[k][STATE.lang];
  });

  renderExploreDateStrip();
  renderVenues();
  renderOpenMatches();
  renderMyLobby();
  renderOwnerSchedule();
  syncProfileUI();
}

function isGuest() {
  return !STATE.signedIn;
}

function requirePlayerAuth() {
  if (isGuest()) {
    showToast(t('toastGuestRestricted'));
    openAuthModal('player');
    return false;
  }
  return true;
}

function setRole(role) {
  if (role === 'owner' && (!STATE.signedIn || STATE.accountRole !== 'owner')) {
    showToast(t('toastStaffRestricted'));
    openAuthModal('owner');
    return;
  }
  STATE.role = role;
  saveState();
  const isOwner = role === 'owner';

  document.getElementById('desktopNav').classList.toggle('hidden', isOwner);
  document.getElementById('bottomNav').classList.toggle('hidden', isOwner);
  document.getElementById('rolePlayerBtn').className = isOwner ? 'role-btn' : 'role-btn active-player';
  document.getElementById('roleOwnerBtn').className = isOwner ? 'role-btn active-staff' : 'role-btn';

  ['explore', 'open', 'my', 'profile', 'owner'].forEach(v => {
    document.getElementById('view-' + v).classList.add('hidden');
  });

  if (isOwner) {
    document.getElementById('view-owner').classList.remove('hidden');
    renderOwnerSchedule();
  } else {
    switchTab(STATE.activeTab || 'explore');
  }
}

function switchTab(tab) {
  if ((tab === 'my' || tab === 'profile') && !requirePlayerAuth()) return;
  STATE.activeTab = tab;
  saveState();
  ['explore', 'open', 'my', 'profile', 'owner'].forEach(v => {
    document.getElementById('view-' + v).classList.add('hidden');
  });
  document.getElementById('view-' + tab).classList.remove('hidden');

  document.querySelectorAll('#desktopNav .nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.querySelectorAll('#bottomNav .bottom-nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  if (tab === 'explore') renderVenues();
  if (tab === 'open') renderOpenMatches();
  if (tab === 'my') renderMyLobby();
  if (tab === 'profile') syncProfileUI();
}

function renderExploreDateStrip() {
  document.getElementById('exploreDateStrip').innerHTML = DATES.map(d => {
    const active = STATE.selectedDate === d.id;
    return `<button type="button" onclick="setExploreDate('${d.id}')" class="date-pill ${active ? 'active' : ''}">${d[STATE.lang]}</button>`;
  }).join('');
}

window.setExploreDate = function(dateId) {
  STATE.selectedDate = dateId;
  saveState();
  renderExploreDateStrip();
  renderVenues();
};

function renderVenues() {
  const grid = document.getElementById('venuesGrid');
  const q = STATE.search.trim().toLowerCase();
  const filtered = STATE.venues.filter(v => {
    const okSport = STATE.sport === 'all' || v.sport === STATE.sport;
    const okArea = STATE.area === 'all' || v.areaKey === STATE.area;
    const nameMatch = v.name.en.toLowerCase().includes(q) || v.name.ar.includes(q);
    const areaMatch = v.area.en.toLowerCase().includes(q) || v.area.ar.includes(q);
    return okSport && okArea && (!q || nameMatch || areaMatch);
  });

  if (!filtered.length) {
    grid.innerHTML = `<div class="panel" style="grid-column:1/-1;text-align:center;padding:36px;color:var(--text-muted);font-weight:600;">${t('noVenues')}</div>`;
    return;
  }

  grid.innerHTML = filtered.map(v => {
    const slots = v.schedule[STATE.selectedDate] || [];
    return `
      <article class="card">
        <div class="venue-media">
          <img src="${v.img}" alt="${L(v.name)}" />
          <span class="sport-tag">${sportLabel(v.sport)} · ★ ${v.rating}</span>
          <span class="price-tag">${v.price} ${t('perHour')}</span>
        </div>
        <div class="card-body">
          <div>
            <h3 class="card-title">${L(v.name)}</h3>
            <p class="card-meta">${L(v.area)} · ${L(v.surface)}</p>
          </div>
          <div class="slots-row">
            ${slots.map(s => {
              if (s.status === 'open') return `<button type="button" onclick="openVenueSlot('${v.id}','${s.time}')" class="slot-btn slot-open">${s.time}</button>`;
              if (s.status === 'waitlist') return `<button type="button" onclick="setWaitlist('${v.id}','${s.time}')" class="slot-btn slot-wait">${s.time}</button>`;
              return `<button type="button" disabled class="slot-btn slot-booked">${s.time}</button>`;
            }).join('')}
          </div>
          <button type="button" onclick="openVenueModal('${v.id}')" class="btn-primary">${t('liveCalendarBtn')}</button>
        </div>
      </article>`;
  }).join('');
}

window.openVenueSlot = function(venueId, time) {
  openVenueModal(venueId);
  startCheckout(venueId, time);
};

window.openVenueModal = function(venueId) {
  const v = STATE.venues.find(x => x.id === venueId);
  if (!v) return;
  activeModalVenueId = venueId;
  activeModalTime = null;
  document.getElementById('modalVenueImg').src = v.img;
  document.getElementById('modalVenueTitle').textContent = L(v.name);
  document.getElementById('modalVenueMeta').textContent = `${sportLabel(v.sport)} · ${L(v.area)} · ${v.price} ${t('perHour')}`;
  renderCalendarStep(v);
  document.getElementById('bookingModal').classList.remove('hidden');
};

function renderCalendarStep(v) {
  const daySlots = v.schedule[STATE.selectedDate] || [];
  document.getElementById('modalBody').innerHTML = `
    <div style="display:grid;gap:14px;">
      <div class="date-strip">
        ${DATES.map(d => `<button type="button" onclick="selectModalDate('${v.id}','${d.id}')" class="date-pill ${STATE.selectedDate === d.id ? 'active' : ''}">${d[STATE.lang]}</button>`).join('')}
      </div>
      <p style="margin:0;font-size:12.5px;font-weight:600;color:var(--text-muted);">${t('tapGreenSlot')}</p>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
        ${daySlots.map(s => {
          if (s.status === 'open') return `<button type="button" onclick="startCheckout('${v.id}','${s.time}')" class="slot-btn slot-open" style="padding:10px 6px;">${s.time}<br><span style="font-size:11px;font-weight:600;">${t('legendOpen')}</span></button>`;
          if (s.status === 'waitlist') return `<button type="button" onclick="setWaitlist('${v.id}','${s.time}')" class="slot-btn slot-wait" style="padding:10px 6px;">${s.time}<br><span style="font-size:11px;font-weight:600;">${t('legendWaitlist')}</span></button>`;
          return `<button type="button" disabled class="slot-btn slot-booked" style="padding:10px 6px;">${s.time}<br><span style="font-size:11px;">${t('legendBooked')}</span></button>`;
        }).join('')}
      </div>
    </div>`;
}

window.selectModalDate = function(venueId, dateId) {
  STATE.selectedDate = dateId;
  saveState();
  renderExploreDateStrip();
  renderVenues();
  const v = STATE.venues.find(x => x.id === venueId);
  if (v) renderCalendarStep(v);
};

window.setWaitlist = function(venueId, time) {
  const v = STATE.venues.find(x => x.id === venueId);
  document.getElementById('bookingModal').classList.add('hidden');
  showToast(`${t('toastWaitlist')} ${L(v?.name)} (${dateLabel(STATE.selectedDate)} · ${time})`);
};

window.startCheckout = function(venueId, time) {
  if (!requirePlayerAuth()) {
    document.getElementById('bookingModal').classList.add('hidden');
    return;
  }
  const v = STATE.venues.find(x => x.id === venueId);
  if (!v) return;
  activeModalTime = time;
  secondsLeft = 300;
  clearInterval(timerId);

  document.getElementById('modalBody').innerHTML = `
    <div style="display:grid;gap:14px;">
      <div style="display:flex;align-items:center;justify-content:space-between;background:var(--amber-soft);border:1px solid var(--amber-border);border-radius:10px;padding:10px 12px;">
        <span style="font-size:12.5px;font-weight:700;color:var(--amber);">${t('slotHoldLabel')} (${dateLabel(STATE.selectedDate)} · ${time})</span>
        <span id="countdownClock" class="mono" style="font-size:14px;font-weight:800;color:var(--amber);">05:00</span>
      </div>
      <div style="background:var(--surface-muted);border:1px solid var(--border);border-radius:12px;padding:12px;">
        <div style="display:flex;justify-content:space-between;font-size:13.5px;font-weight:700;margin-bottom:6px;">
          <span>${t('splitAcross')} ${v.price} ${t('acrossPlayers')}</span>
          <span id="splitCountLabel" style="color:var(--primary);">10 ${t('playersUnit')}</span>
        </div>
        <input id="splitSlider" type="range" min="2" max="14" value="10" style="width:100%;accent-color:var(--primary);" />
        <p style="margin:6px 0 0;font-size:12.5px;color:var(--text-muted);">${t('perPlayerShare')} <strong id="perPlayerFee" style="color:var(--primary);">${(v.price / 10).toFixed(2)} JOD</strong></p>
      </div>
      <div>
        <label style="display:block;font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">${t('paymentMethodLabel')}</label>
        <select id="payMethod" class="select-field">
          <option value="Paid via CliQ">${t('payCliqOpt')} (${STATE.user.cliq})</option>
          <option value="Cash on Arrival">${t('payCashOpt')}</option>
        </select>
      </div>
      <div style="display:flex;gap:8px;">
        <button type="button" onclick="openVenueModal('${v.id}')" class="btn-soft">${t('backBtn')}</button>
        <button type="button" onclick="confirmBooking('${v.id}','${time}')" class="btn-primary" style="flex:1;">${t('confirmIssueBtn')}</button>
      </div>
    </div>`;

  const slider = document.getElementById('splitSlider');
  slider.addEventListener('input', () => {
    const n = parseInt(slider.value, 10) || 10;
    document.getElementById('splitCountLabel').textContent = `${n} ${t('playersUnit')}`;
    document.getElementById('perPlayerFee').textContent = `${(v.price / n).toFixed(2)} ${t('currency')}`;
  });

  timerId = setInterval(() => {
    secondsLeft--;
    const el = document.getElementById('countdownClock');
    if (!el) { clearInterval(timerId); return; }
    el.textContent = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`;
    if (secondsLeft <= 0) {
      clearInterval(timerId);
      document.getElementById('modalBody').innerHTML = `
        <div style="text-align:center;padding:16px 8px;display:grid;gap:10px;justify-items:center;">
          <div style="width:44px;height:44px;border-radius:50%;background:var(--danger-soft);color:var(--danger);display:grid;place-items:center;font-weight:800;font-size:20px;">!</div>
          <h4 style="margin:0;font-size:16px;font-weight:800;color:var(--danger);">${t('holdExpiredTitle')}</h4>
          <p style="margin:0;font-size:13px;color:var(--text-muted);">${t('holdExpiredDesc')}</p>
          <button type="button" onclick="openVenueModal('${v.id}')" class="btn-primary" style="width:auto;padding:9px 20px;">${t('backToSlotsBtn')}</button>
        </div>`;
    }
  }, 1000);
};

window.confirmBooking = function(venueId, time) {
  clearInterval(timerId);
  const v = STATE.venues.find(x => x.id === venueId);
  const payStatus = document.getElementById('payMethod').value;
  const splitCount = parseInt(document.getElementById('splitSlider')?.value || '10', 10) || 10;
  const slot = (v.schedule[STATE.selectedDate] || []).find(s => s.time === time);
  if (slot && slot.status === 'booked') {
    showToast(t('toastSlotAlreadyBooked'));
    openVenueModal(v.id);
    return;
  }
  const code = 'MALA-' + Math.floor(1000 + Math.random() * 9000);
  if (slot) { slot.status = 'booked'; slot.note = `${code} · ${STATE.user.name}`; }

  STATE.bookings.unshift({
    id: code,
    venueId: v.id,
    venue: v.name,
    date: STATE.selectedDate,
    time,
    totalPrice: v.price,
    splitCount,
    openMatchmaking: false,
    missingSpots: Math.max(0, splitCount - 1),
    roster: [{ name: STATE.user.name, pos: 'MID', status: payStatus }],
    requests: [],
    chat: [{ sender: STATE.user.name.split(' ')[0], time: 'Now', text: { en: `${v.name.en} · ${STATE.selectedDate} ${time}`, ar: `${v.name.ar} · ${dateLabel(STATE.selectedDate)} ${time}` } }]
  });
  STATE.activeBookingIdx = 0;
  saveState();
  renderVenues();
  document.getElementById('myBadge').textContent = STATE.bookings.length;

  document.getElementById('modalBody').innerHTML = `
    <div style="text-align:center;display:grid;gap:12px;padding:8px 0;">
      <div style="width:84px;height:84px;margin:0 auto;border-radius:14px;background:var(--primary-soft);border:2px solid var(--primary);display:grid;place-items:center;">
        <svg viewBox="0 0 64 64" width="54" height="54" fill="#166534">
          <rect x="6" y="6" width="18" height="18" rx="2"/><rect x="40" y="6" width="18" height="18" rx="2"/>
          <rect x="6" y="40" width="18" height="18" rx="2"/><rect x="30" y="30" width="8" height="8"/>
          <rect x="42" y="42" width="16" height="16" rx="2"/>
        </svg>
      </div>
      <h4 style="margin:0;font-size:17px;font-weight:800;color:var(--primary);">${t('bookingConfirmedTitle')} · ${code}</h4>
      <p style="margin:0;font-size:13px;color:var(--text-muted);">${L(v.name)} · ${dateLabel(STATE.selectedDate)} · ${time} (${v.price} ${t('currency')})</p>
      <div style="display:flex;gap:8px;margin-top:4px;">
        <button type="button" onclick="copyInvite('${v.id}','${STATE.selectedDate}','${time}')" class="btn-soft" style="flex:1;">${t('copyWhatsappBtn')}</button>
        <button type="button" onclick="goToLobby()" class="btn-primary" style="flex:1;">${t('manageLobbyBtn')}</button>
      </div>
    </div>`;
};

window.copyInvite = function(venueId, dateId, time) {
  const v = STATE.venues.find(x => x.id === venueId);
  const txt = `${L(v?.name)} (${dateLabel(dateId)} ${time}) - Malaebna`;
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(() => {});
  showToast(t('toastWhatsappCopied'));
};

window.goToLobby = function() {
  document.getElementById('bookingModal').classList.add('hidden');
  switchTab('my');
};

function renderOpenMatches() {
  const grid = document.getElementById('openMatchesGrid');
  const list = STATE.openMatches.filter(m => STATE.skillFilter === 'all' || m.skill === STATE.skillFilter);
  document.getElementById('openBadge').textContent = list.length;

  if (!list.length) {
    grid.innerHTML = `<div class="panel" style="grid-column:1/-1;text-align:center;padding:36px;color:var(--text-muted);">${t('noOpenMatches')}</div>`;
    return;
  }

  grid.innerHTML = list.map(m => {
    const left = Math.max(0, m.total - m.joined);
    const pct = Math.min(100, Math.round((m.joined / m.total) * 100));
    const leftTxt = left === 1 ? t('spotLeftSingle') : (left > 1 ? `${left} ${t('spotsLeftPlural')}` : t('matchFull'));
    return `
      <article class="card">
        <div class="card-body">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
            <div>
              <span class="pill-badge pill-cliq">${sportLabel(m.sport)} · ${skillLabel(m.skill)}</span>
              <h3 class="card-title" style="margin-top:8px;">${L(m.venue)}</h3>
              <p class="card-meta">${L(m.time)} · ${m.distance}</p>
            </div>
            <div style="text-align:end;">
              <strong style="font-size:18px;color:var(--primary);">${m.costPerPlayer.toFixed(2)}</strong>
              <div style="font-size:11px;color:var(--text-muted);">${t('perPlayer')}</div>
            </div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:5px;">
              <span>${m.joined}/${m.total} ${t('playersJoined')}</span>
              <span style="color:${left > 0 ? 'var(--amber)' : 'var(--text-muted)'};">${leftTxt}</span>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
          </div>
          <p style="margin:0;font-size:12.5px;color:var(--text-muted);">${left > 0 ? `<strong>${t('neededLabel')}</strong> ${L(m.neededPos)}` : `<strong>${t('allSpotsFilled')}</strong>`}</p>
          <button type="button" onclick="openJoinModal('${m.id}')" ${m.userJoined || left === 0 ? 'disabled' : ''} class="btn-primary">
            ${m.userJoined ? t('joinedBtn') : t('claimSpotBtn')}
          </button>
        </div>
      </article>`;
  }).join('');
}

window.openJoinModal = function(matchId) {
  if (!requirePlayerAuth()) return;
  const m = STATE.openMatches.find(x => x.id === matchId);
  if (!m) return;
  document.getElementById('joinModalBody').innerHTML = `
    <div style="display:grid;gap:12px;">
      <div style="background:var(--surface-muted);border:1px solid var(--border);border-radius:10px;padding:12px;">
        <p style="margin:0;font-weight:800;">${L(m.venue)}</p>
        <p style="margin:4px 0 0;font-size:12.5px;color:var(--text-muted);">${L(m.time)} · ${m.costPerPlayer.toFixed(2)} ${t('perPlayer')}</p>
      </div>
      <div>
        <label style="display:block;font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">${t('pledgeMethodLabel')}</label>
        <select id="joinPayMethod" class="select-field">
          <option value="cliq">${t('payCliqOpt')} (${STATE.user.cliq})</option>
          <option value="cash">${t('payCashOpt')}</option>
        </select>
      </div>
      <button type="button" onclick="confirmJoinMatch('${m.id}')" class="btn-primary">${t('confirmJoinBtn')}</button>
    </div>`;
  document.getElementById('joinModal').classList.remove('hidden');
};

window.confirmJoinMatch = function(matchId) {
  const m = STATE.openMatches.find(x => x.id === matchId);
  if (m && !m.userJoined) {
    m.joined = Math.min(m.total, m.joined + 1);
    m.userJoined = true;

    const payChoice = document.getElementById('joinPayMethod')?.value === 'cash' ? 'Cash on Arrival' : 'Paid via CliQ';
    const v = STATE.venues.find(x => x.id === m.venueId);
    const leftAfter = Math.max(0, m.total - m.joined);
    if (v && m.date && m.slotTime && leftAfter === 0) {
      const slot = (v.schedule[m.date] || []).find(s => s.time === m.slotTime);
      if (slot) { slot.status = 'booked'; slot.note = `${m.venue.en} (${t('matchFull')})`; }
    }

    const code = 'OPEN-' + Math.floor(1000 + Math.random() * 9000);
    STATE.bookings.unshift({
      id: code,
      venueId: m.venueId || 'v1',
      venue: m.venue,
      date: m.date || 'Today',
      time: m.slotTime || '20:00',
      totalPrice: Math.round(m.costPerPlayer * m.total),
      splitCount: m.total,
      openMatchmaking: leftAfter > 0,
      missingSpots: leftAfter,
      roster: [
        { name: STATE.user.name, roleTag: 'you', pos: 'ANY', status: payChoice }
      ],
      requests: [],
      chat: [{ sender: STATE.user.name.split(' ')[0], time: 'Now', text: { en: 'Joined this open match!', ar: 'تم الانضمام لهذه المباراة المفتوحة!' } }]
    });
    STATE.activeBookingIdx = 0;

    saveState();
    renderVenues();
    renderOpenMatches();
    document.getElementById('myBadge').textContent = STATE.bookings.length;
    showToast(t('toastJoinedAddedToBookings'));
  }
  document.getElementById('joinModal').classList.add('hidden');
};

function renderMyLobby() {
  const container = document.getElementById('myMatchesContainer');
  document.getElementById('myBadge').textContent = STATE.bookings.length;

  if (!STATE.bookings.length) {
    container.innerHTML = `
      <div class="panel" style="text-align:center;padding:42px;">
        <p style="margin:0 0 12px;color:var(--text-muted);font-weight:600;">${t('noBookingsTitle')}</p>
        <button type="button" onclick="switchTab('explore')" class="btn-primary" style="width:auto;padding:9px 22px;">${t('explorePitchesBtn')}</button>
      </div>`;
    return;
  }

  const idx = Math.min(STATE.activeBookingIdx, STATE.bookings.length - 1);
  const l = STATE.bookings[idx];
  const divisor = Math.max(l.roster.length, l.splitCount || 1);
  const share = (l.totalPrice / divisor).toFixed(2);

  container.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
      ${STATE.bookings.map((b, i) => `<button type="button" onclick="selectBooking(${i})" class="date-pill ${i === idx ? 'active' : ''}">${L(b.venue)} · ${dateLabel(b.date)} ${b.time}</button>`).join('')}
    </div>
    <div class="lobby-grid">
      <div class="panel" style="display:grid;gap:14px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:10px;padding-bottom:12px;border-bottom:1px solid var(--border);">
          <div>
            <span class="pill-badge pill-cliq">${t('passLabel')} ${l.id}</span>
            <h3 style="margin:8px 0 2px;font-size:18px;font-weight:800;">${L(l.venue)}</h3>
            <p style="margin:0;font-size:12.5px;color:var(--text-muted);">${dateLabel(l.date)} · ${l.time} · ${l.totalPrice} ${t('currency')} (${share} ${t('perPlayer')} · ${divisor} ${t('plannedLabel')})</p>
          </div>
          <button type="button" onclick="cancelBooking(${idx})" class="btn-danger-soft">${t('cancelBookingBtn')}</button>
        </div>

        <div style="background:var(--surface-muted);border:1px solid var(--border);border-radius:12px;padding:12px;display:grid;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <div>
              <strong style="font-size:13.5px;">${t('openMatchmakingLabel')}</strong>
              <div style="font-size:12px;color:var(--text-muted);">${t('openMatchmakingSub')}</div>
            </div>
            <button type="button" onclick="toggleOpenMatch()" class="btn-soft" style="${l.openMatchmaking ? 'background:var(--primary);color:#fff;border-color:var(--primary);' : ''}">${l.openMatchmaking ? t('toggleOn') : t('toggleOff')}</button>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:12.5px;font-weight:700;">${t('spotsNeededLabel')}</span>
            <div style="display:flex;align-items:center;gap:8px;">
              <button type="button" onclick="stepSpots(-1)" class="btn-soft" style="padding:4px 10px;">-</button>
              <strong style="font-size:13px;">${l.missingSpots} ${t('spotsUnit')}</strong>
              <button type="button" onclick="stepSpots(1)" class="btn-soft" style="padding:4px 10px;">+</button>
            </div>
          </div>
        </div>

        ${l.requests && l.requests.length ? `
          <div style="background:var(--info-soft);border:1px solid var(--info-border);border-radius:12px;padding:12px;display:grid;gap:8px;">
            <strong style="font-size:12.5px;color:var(--info);">${t('incomingRequests')}</strong>
            ${l.requests.map((r, rIdx) => `
              <div style="display:flex;justify-content:space-between;align-items:center;background:#fff;padding:8px 10px;border-radius:8px;font-size:12.5px;">
                <span><strong>${r.name}</strong> (${posLabel(r.pos)} · ${r.rating} ${t('reliableLabel')})</span>
                <div style="display:flex;gap:6px;">
                  <button type="button" onclick="approveRequest(${rIdx})" class="btn-primary" style="width:auto;min-height:30px;padding:4px 10px;font-size:12px;">${t('approveBtn')}</button>
                  <button type="button" onclick="declineRequest(${rIdx})" class="btn-soft" style="min-height:30px;padding:4px 10px;font-size:12px;">${t('skipBtn')}</button>
                </div>
              </div>`).join('')}
          </div>` : ''}

        <div style="display:grid;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:12.5px;color:var(--text-muted);text-transform:uppercase;">${t('rosterPayments')}</strong>
            <button type="button" onclick="addTeammatePrompt()" class="btn-soft" style="padding:4px 10px;font-size:12px;">${t('addFriendBtn')}</button>
          </div>
          <form id="addFriendForm" class="hidden" style="display:flex;gap:6px;">
            <input id="friendNameInput" type="text" class="input-field" style="min-height:36px;" placeholder="${t('teammatePlaceholder')}" />
            <button type="submit" class="btn-primary" style="width:auto;min-height:36px;padding:0 14px;">${t('addBtn')}</button>
          </form>
          <p id="addFriendError" class="error-msg hidden"></p>
          ${l.roster.map((p, pIdx) => {
            const cls = p.status === 'Paid via CliQ' ? 'pill-cliq' : (p.status === 'Cash on Arrival' || p.status === 'Cash Pledge' ? 'pill-cash' : 'pill-pending');
            const tagTxt = p.roleTag === 'captain' ? ` (${t('tagCaptain')})` : (p.roleTag === 'you' ? ` (${t('tagYou')})` : '');
            return `
              <div class="roster-item">
                <div><strong>${p.name}${tagTxt}</strong> <span style="font-size:11px;color:var(--text-muted);font-weight:700;">(${posLabel(p.pos)})</span></div>
                <button type="button" onclick="cyclePayStatus(${pIdx})" class="pill-badge ${cls}">${payLabel(p.status)}</button>
              </div>`;
          }).join('')}
        </div>
      </div>

      <div class="panel" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:12px;">
            <div>
              <h4 style="margin:0;font-size:15.5px;font-weight:800;">${t('matchChatTitle')}</h4>
              <p style="margin:2px 0 0;font-size:11.5px;color:var(--text-muted);">${t('chatParticipantsPrefix')} ${l.roster.map(p => p.name.split(' ')[0]).join(', ')}</p>
            </div>
            <button type="button" onclick="copyInvite('${l.venueId}','${l.date}','${l.time}')" class="btn-soft" style="padding:4px 10px;font-size:12px;white-space:nowrap;">${t('shareWhatsapp')}</button>
          </div>
          <div style="display:grid;gap:8px;max-height:280px;overflow-y:auto;">
            ${l.chat.map(c => `
              <div style="background:var(--surface-muted);border:1px solid var(--border);border-radius:10px;padding:10px;">
                <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:2px;">
                  <strong style="color:var(--primary);">${c.sender}</strong>
                  <span style="color:var(--text-muted);">${c.time === 'Now' ? t('timeNow') : c.time}</span>
                </div>
                <p style="margin:0;font-size:13.5px;">${L(c.text)}</p>
              </div>`).join('')}
          </div>
        </div>
        <form id="chatForm" style="display:flex;gap:8px;">
          <input id="chatInput" type="text" class="input-field" placeholder="${t('chatPlaceholder')}" />
          <button type="submit" class="btn-primary" style="width:auto;padding:0 18px;">${t('sendBtn')}</button>
        </form>
      </div>
    </div>`;

  document.getElementById('chatForm').addEventListener('submit', e => {
    e.preventDefault();
    const inp = document.getElementById('chatInput');
    if (!inp.value.trim()) return;
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    l.chat.push({
      sender: STATE.user.name.split(' ')[0],
      time: timeStr,
      text: inp.value.trim()
    });
    saveState();
    renderMyLobby();

    // Simulated teammate reply in prototype
    const teammates = l.roster.filter(p => !p.name.startsWith(STATE.user.name.split(' ')[0]));
    if (teammates.length) {
      const mate = teammates[l.chat.length % teammates.length].name.split(' ')[0];
      const replies = [t('chatAutoReply1'), t('chatAutoReply2'), t('chatAutoReply3')];
      const replyText = replies[l.chat.length % replies.length];
      setTimeout(() => {
        l.chat.push({ sender: mate, time: timeStr, text: replyText });
        saveState();
        if (STATE.activeTab === 'my') renderMyLobby();
      }, 750);
    }
  });

  document.getElementById('addFriendForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = document.getElementById('friendNameInput');
    const err = document.getElementById('addFriendError');
    if (!f.value.trim()) {
      f.classList.add('input-error');
      err.textContent = t('errFriendEmpty');
      err.classList.remove('hidden');
      return;
    }
    f.classList.remove('input-error');
    err.classList.add('hidden');
    l.roster.push({ name: f.value.trim(), pos: 'ANY', status: 'Pending' });
    saveState();
    renderMyLobby();
  });
}

window.selectBooking = function(i) { STATE.activeBookingIdx = i; saveState(); renderMyLobby(); };
window.cancelBooking = function(i) {
  if (!window.confirm(t('confirmCancelMsg'))) return;
  const b = STATE.bookings[i];
  const v = STATE.venues.find(x => x.id === b.venueId);
  if (v && v.schedule[b.date]) {
    const s = v.schedule[b.date].find(sl => sl.time === b.time);
    if (s) { s.status = 'open'; s.note = ''; }
  }
  STATE.bookings.splice(i, 1);
  STATE.activeBookingIdx = 0;
  saveState();
  renderVenues();
  renderMyLobby();
  showToast(t('toastCanceled'));
};
window.addTeammatePrompt = function() {
  document.getElementById('addFriendForm').classList.toggle('hidden');
  document.getElementById('addFriendError').classList.add('hidden');
};
window.approveRequest = function(rIdx) {
  const l = STATE.bookings[STATE.activeBookingIdx];
  const req = l.requests.splice(rIdx, 1)[0];
  if (req) {
    l.roster.push({ name: req.name, pos: req.pos, status: 'Cash on Arrival' });
    l.missingSpots = Math.max(0, l.missingSpots - 1);
    saveState();
    renderMyLobby();
    showToast(`${t('toastApproved')} ${req.name}`);
  }
};
window.declineRequest = function(rIdx) { STATE.bookings[STATE.activeBookingIdx].requests.splice(rIdx, 1); saveState(); renderMyLobby(); };
window.toggleOpenMatch = function() { const l = STATE.bookings[STATE.activeBookingIdx]; l.openMatchmaking = !l.openMatchmaking; saveState(); renderMyLobby(); };
window.stepSpots = function(delta) { const l = STATE.bookings[STATE.activeBookingIdx]; l.missingSpots = Math.max(0, Math.min(8, l.missingSpots + delta)); saveState(); renderMyLobby(); };
window.cyclePayStatus = function(idx) {
  const l = STATE.bookings[STATE.activeBookingIdx];
  const order = ['Pending', 'Cash on Arrival', 'Paid via CliQ'];
  const cur = l.roster[idx].status === 'Cash Pledge' ? 'Cash on Arrival' : l.roster[idx].status;
  l.roster[idx].status = order[(order.indexOf(cur) + 1) % order.length];
  saveState();
  renderMyLobby();
};

function renderOwnerSchedule() {
  const sel = document.getElementById('ownerVenueSelect');
  sel.innerHTML = STATE.venues.map(v => `<option value="${v.id}" ${v.id === STATE.ownerVenueId ? 'selected' : ''}>${L(v.name)} (${sportLabel(v.sport)})</option>`).join('');

  const dateSel = document.getElementById('ownerDateSelect');
  dateSel.innerHTML = DATES.map(d => `<option value="${d.id}" ${d.id === STATE.ownerDate ? 'selected' : ''}>${d[STATE.lang]}</option>`).join('');

  const v = STATE.venues.find(x => x.id === STATE.ownerVenueId) || STATE.venues[0];
  const daySlots = v.schedule[STATE.ownerDate] || [];
  const bookedCount = daySlots.filter(s => s.status === 'booked').length;
  const paidCount = daySlots.filter(s => s.status === 'booked' && s.note !== 'Maintenance').length;

  document.getElementById('kpiOccupancy').textContent = Math.round((bookedCount / daySlots.length) * 100) + '%';
  document.getElementById('kpiRevenue').textContent = `${paidCount * v.price} ${t('currency')}`;

  document.getElementById('ownerScheduleGrid').innerHTML = `
    <table class="staff-table">
      <thead>
        <tr>
          <th>${t('thHour')}</th>
          <th>${t('thStatus')}</th>
          <th>${t('thAction')}</th>
        </tr>
      </thead>
      <tbody>
        ${daySlots.map(s => {
          const stText = s.status === 'open' ? t('statusOPEN') : (s.status === 'waitlist' ? t('statusWAITLIST') : t('statusBOOKED'));
          const badgeCls = s.status === 'open' ? 'pill-cliq' : (s.status === 'waitlist' ? 'pill-pending' : 'pill-cash');
          const noteTxt = s.note ? (STATE.lang === 'ar' ? s.note.replace('waiting', t('waitingSuffix')) : s.note) : '';
          return `
            <tr>
              <td class="mono" style="font-weight:800;">${s.time}</td>
              <td><span class="pill-badge ${badgeCls}">${stText}${noteTxt ? ' · ' + noteTxt : ''}</span></td>
              <td>
                ${s.status === 'open'
                  ? `<button type="button" onclick="openOwnerModal('${v.id}','${s.time}')" class="btn-staff">${t('logWalkinBtn')}</button>`
                  : `<button type="button" onclick="releaseSlot('${v.id}','${s.time}')" class="btn-soft">${t('releaseSlotBtn')}</button>`}
              </td>
            </tr>`;
        }).join('')}
      </tbody>
    </table>`;
}

window.openOwnerModal = function(venueId, time) {
  ownerTarget = { venueId, time };
  document.getElementById('ownerModalSlot').textContent = `${t('selectedSlotPrefix')} ${dateLabel(STATE.ownerDate)} · ${time}`;
  const inp = document.getElementById('walkinNameInput');
  inp.value = '';
  inp.classList.remove('input-error');
  document.getElementById('walkinPhoneInput').value = '';
  document.getElementById('ownerModalError').classList.add('hidden');
  document.getElementById('ownerModal').classList.remove('hidden');
};

window.releaseSlot = function(venueId, time) {
  if (!window.confirm(t('confirmReleaseMsg'))) return;
  const v = STATE.venues.find(x => x.id === venueId);
  const s = (v.schedule[STATE.ownerDate] || []).find(x => x.time === time);
  if (s) { s.status = 'open'; s.note = ''; }
  saveState();
  renderOwnerSchedule();
  showToast(t('toastReleased'));
};

function syncProfileUI() {
  document.getElementById('profileDisplayName').textContent = STATE.user.name;
  const fullPhone = `${STATE.user.countryCode || '+962'}${(STATE.user.localPhone || '790000000').replace(/\D/g, '')}`;
  STATE.user.phone = fullPhone;
  document.getElementById('profileDisplayPhone').innerHTML = `<span class="ltr-num">${fullPhone}</span> · ${t('cityAmman')}`;
  const parts = STATE.user.name.trim().split(' ');
  document.getElementById('profileAvatar').textContent = (parts[0]?.[0] || 'U') + (parts[1]?.[0] || '');
  document.getElementById('profileNameInput').value = STATE.user.name;
  document.getElementById('profileCountryCode').value = STATE.user.countryCode || '+962';
  document.getElementById('profilePhoneInput').value = (STATE.user.localPhone || '790000000').replace(/\D/g, '');
  document.getElementById('cliqAliasInput').value = STATE.user.cliq;
  document.getElementById('profileSkillSelect').value = STATE.user.skill;
}

// Keep phone inputs digits-only (no spaces/dashes)
['otpPhoneInput', 'profilePhoneInput'].forEach(id => {
  document.getElementById(id).addEventListener('input', e => {
    e.target.value = e.target.value.replace(/\D/g, '');
  });
});

// Event Listeners
document.querySelectorAll('#desktopNav .nav-btn, #bottomNav .bottom-nav-btn').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

document.getElementById('rolePlayerBtn').addEventListener('click', () => setRole('player'));
document.getElementById('roleOwnerBtn').addEventListener('click', () => setRole('owner'));

document.getElementById('searchInput').addEventListener('input', e => { STATE.search = e.target.value; renderVenues(); });
document.getElementById('areaFilter').addEventListener('change', e => { STATE.area = e.target.value; renderVenues(); });
document.getElementById('skillFilter').addEventListener('change', e => { STATE.skillFilter = e.target.value; renderOpenMatches(); });
document.getElementById('ownerVenueSelect').addEventListener('change', e => { STATE.ownerVenueId = e.target.value; saveState(); renderOwnerSchedule(); });
document.getElementById('ownerDateSelect').addEventListener('change', e => { STATE.ownerDate = e.target.value; saveState(); renderOwnerSchedule(); });

document.querySelectorAll('#sportChips .chip-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    STATE.sport = btn.dataset.sport;
    document.querySelectorAll('#sportChips .chip-btn').forEach(b => b.classList.toggle('active', b.dataset.sport === STATE.sport));
    renderVenues();
  });
});

function openAuthModal(presetRole) {
  document.getElementById('otpPhoneInput').classList.remove('input-error');
  document.getElementById('otpCountryCode').value = STATE.user.countryCode || '+962';
  document.getElementById('otpPhoneInput').value = (STATE.user.localPhone || '790000000').replace(/\D/g, '');
  document.getElementById('otpError').classList.add('hidden');
  document.getElementById('otpCodeError').classList.add('hidden');
  document.getElementById('otpCodeInput').classList.remove('input-error');
  document.getElementById('otpCodeInput').value = '';
  if (presetRole) document.getElementById('otpRoleSelect').value = presetRole;
  document.getElementById('authStep1').classList.remove('hidden');
  document.getElementById('authStep2').classList.add('hidden');
  document.getElementById('authModal').classList.remove('hidden');
}

document.getElementById('authBtn').addEventListener('click', () => openAuthModal());
document.getElementById('closeAuthModalBtn').addEventListener('click', () => document.getElementById('authModal').classList.add('hidden'));
document.getElementById('guestBrowseBtn').addEventListener('click', () => {
  STATE.guestMode = true;
  STATE.signedIn = false;
  STATE.accountRole = 'guest';
  STATE.role = 'player';
  STATE.activeTab = 'explore';
  saveState();
  document.getElementById('authModal').classList.add('hidden');
  document.getElementById('authBtn').textContent = t('signInOtp');
  setRole('player');
});

document.getElementById('sendOtpBtn').addEventListener('click', () => {
  const inp = document.getElementById('otpPhoneInput');
  const err = document.getElementById('otpError');
  const digits = inp.value.replace(/\D/g, '');
  inp.value = digits;
  if (!digits || digits.length < 7) {
    inp.classList.add('input-error');
    err.textContent = t('errInvalidPhone');
    err.classList.remove('hidden');
    return;
  }
  inp.classList.remove('input-error');
  err.classList.add('hidden');
  document.getElementById('authStep1').classList.add('hidden');
  document.getElementById('authStep2').classList.remove('hidden');
  document.getElementById('otpCodeInput').focus();
});

document.getElementById('backToPhoneBtn').addEventListener('click', () => {
  document.getElementById('authStep2').classList.add('hidden');
  document.getElementById('authStep1').classList.remove('hidden');
});

document.getElementById('verifyOtpBtn').addEventListener('click', () => {
  const codeInp = document.getElementById('otpCodeInput');
  const codeErr = document.getElementById('otpCodeError');
  if (codeInp.value.trim() !== '1234') {
    codeInp.classList.add('input-error');
    codeErr.textContent = t('errWrongOtp');
    codeErr.classList.remove('hidden');
    return;
  }
  codeInp.classList.remove('input-error');
  codeErr.classList.add('hidden');
  const code = document.getElementById('otpCountryCode').value || '+962';
  const localDigits = document.getElementById('otpPhoneInput').value.replace(/\D/g, '');
  STATE.user.countryCode = code;
  STATE.user.localPhone = localDigits;
  STATE.user.phone = `${code}${localDigits}`;
  STATE.signedIn = true;
  STATE.guestMode = false;
  const role = document.getElementById('otpRoleSelect').value;
  STATE.accountRole = role;
  document.getElementById('authModal').classList.add('hidden');
  document.getElementById('authBtn').textContent = t('signedIn');
  syncProfileUI();
  setRole(role);
  showToast(`${t('toastSignedIn')} ${role === 'owner' ? t('roleStaff') : t('rolePlayer')}`);
});

// Close modals on backdrop click or Escape key
['authModal', 'bookingModal', 'joinModal', 'ownerModal'].forEach(id => {
  document.getElementById(id).addEventListener('click', e => {
    if (e.target.id === id) {
      if (id === 'bookingModal') clearInterval(timerId);
      document.getElementById(id).classList.add('hidden');
    }
  });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    clearInterval(timerId);
    ['authModal', 'bookingModal', 'joinModal', 'ownerModal'].forEach(id => {
      document.getElementById(id).classList.add('hidden');
    });
  }
});

document.getElementById('closeModalBtn').addEventListener('click', () => { clearInterval(timerId); document.getElementById('bookingModal').classList.add('hidden'); });
document.getElementById('closeJoinModalBtn').addEventListener('click', () => document.getElementById('joinModal').classList.add('hidden'));
document.getElementById('closeOwnerModalBtn').addEventListener('click', () => document.getElementById('ownerModal').classList.add('hidden'));

document.getElementById('confirmWalkinBtn').addEventListener('click', () => {
  const { venueId, time } = ownerTarget || {};
  const nameInp = document.getElementById('walkinNameInput');
  const err = document.getElementById('ownerModalError');
  const name = nameInp.value.trim();
  if (!name) {
    nameInp.classList.add('input-error');
    err.textContent = t('errWalkinName');
    err.classList.remove('hidden');
    return;
  }
  nameInp.classList.remove('input-error');
  err.classList.add('hidden');
  const v = STATE.venues.find(x => x.id === venueId);
  const s = v && (v.schedule[STATE.ownerDate] || []).find(x => x.time === time);
  const phone = document.getElementById('walkinPhoneInput').value.trim();
  if (s) { s.status = 'booked'; s.note = phone ? `${name} (${phone})` : name; }
  saveState();
  document.getElementById('ownerModal').classList.add('hidden');
  renderOwnerSchedule();
  showToast(`${t('toastWalkinSaved')} ${dateLabel(STATE.ownerDate)} · ${time}`);
});

document.getElementById('confirmMaintBtn').addEventListener('click', () => {
  const { venueId, time } = ownerTarget || {};
  const v = STATE.venues.find(x => x.id === venueId);
  const s = v && (v.schedule[STATE.ownerDate] || []).find(x => x.time === time);
  if (s) { s.status = 'booked'; s.note = 'Maintenance'; }
  saveState();
  document.getElementById('ownerModal').classList.add('hidden');
  renderOwnerSchedule();
  showToast(`${t('toastMaintSaved')} ${time}`);
});

document.getElementById('saveProfileBtn').addEventListener('click', () => {
  const nameInp = document.getElementById('profileNameInput');
  const cliqInp = document.getElementById('cliqAliasInput');
  const err = document.getElementById('profileError');
  if (!nameInp.value.trim() || !cliqInp.value.trim()) {
    nameInp.classList.toggle('input-error', !nameInp.value.trim());
    cliqInp.classList.toggle('input-error', !cliqInp.value.trim());
    err.textContent = t('errProfileRequired');
    err.classList.remove('hidden');
    return;
  }
  nameInp.classList.remove('input-error');
  cliqInp.classList.remove('input-error');
  err.classList.add('hidden');
  STATE.user.name = nameInp.value.trim();
  const pCode = document.getElementById('profileCountryCode').value || '+962';
  const pDigits = document.getElementById('profilePhoneInput').value.replace(/\D/g, '') || STATE.user.localPhone || '790000000';
  STATE.user.countryCode = pCode;
  STATE.user.localPhone = pDigits;
  STATE.user.phone = `${pCode}${pDigits}`;
  STATE.user.cliq = cliqInp.value.trim();
  STATE.user.skill = document.getElementById('profileSkillSelect').value;
  saveState();
  syncProfileUI();
  showToast(t('toastProfileSaved'));
});

document.getElementById('resetDemoBtn').addEventListener('click', () => {
  const currentLang = STATE.lang;
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
  STATE = createInitialState();
  STATE.lang = currentLang;
  document.getElementById('searchInput').value = '';
  document.getElementById('areaFilter').value = 'all';
  document.getElementById('skillFilter').value = 'all';
  document.querySelectorAll('#sportChips .chip-btn').forEach(b => b.classList.toggle('active', b.dataset.sport === 'all'));
  applyLanguage();
  showToast(t('toastDemoReset'));
});

document.getElementById('langToggleBtn').addEventListener('click', () => {
  STATE.lang = STATE.lang === 'en' ? 'ar' : 'en';
  saveState();
  applyLanguage();
});

function performLogout() {
  STATE.signedIn = false;
  STATE.guestMode = true;
  STATE.accountRole = 'guest';
  STATE.role = 'player';
  STATE.activeTab = 'explore';
  saveState();
  document.getElementById('authBtn').textContent = t('signInOtp');
  setRole('player');
  showToast(t('toastLoggedOut'));
}

document.getElementById('logoutBtn').addEventListener('click', performLogout);
document.getElementById('staffLogoutBtn').addEventListener('click', performLogout);

// Init
applyLanguage();
setRole(STATE.role);
if (!STATE.signedIn && !STATE.guestMode) {
  openAuthModal();
}
