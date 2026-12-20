(() => {
  const get = id => document.getElementById(id);
  // Preview only. Replace these stores with authenticated API calls before deployment.
  const admin = new URLSearchParams(location.search).get('mode') === 'admin';
  const schoolKey = 'stibajra.calendar.school.v1';
  const personalKey = 'stibajra.calendar.personal.v1';
  const key = admin ? schoolKey : personalKey;
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Makassar'}).format(new Date());
  const parse = day => new Date(day + 'T12:00:00Z');
  const iso = date => date.toISOString().slice(0,10);
  const format = (date, options) => date.toLocaleDateString('id-ID',{...options,timeZone:'UTC'});
  const full = date => format(date,{dateStyle:'full'});
  const labels = {holiday:'Libur nasional',leave:'Cuti bersama',observance:'Peringatan',academic:'Akademik',bali:'Kalender Bali',personal:'Pengingat pribadi'};
  const demo = [
    {date:today, kind:'academic', title:'Pengarahan PKL', start:'08:00',end:'09:00',place:'Aula sekolah',color:'#5689e8',demo:true},
    {date:today, kind:'bali', title:'Persiapan persembahyangan',start:'10:00',place:'Pura sekolah',color:'#2fae96',demo:true}
  ];
  let selected = today, category = 'all', editing;
  let school, personal;
  const dialog = get('editor').content.firstElementChild;
  document.body.append(dialog);
  const form = dialog.querySelector('form');
  const fields = form.elements;
  const error = form.querySelector('[role=alert]');
  const add = get('add-event');
  if (admin) {
    document.querySelector('.cal-top h1').textContent = 'Panel kalender';
    add.textContent = '+ Tambah agenda';
  }
  get('type-label').hidden = !admin;
  fields.kind.disabled = !admin;

  function read(name, fallback) {
    const value = JSON.parse(localStorage.getItem(name) || 'null') ?? fallback;
    if (!Array.isArray(value)) throw Error('Invalid data');
    return value;
  }
  function load() {
    try {
      school = read(schoolKey,demo);
      personal = admin ? [] : read(personalKey,[]);
      add.disabled = false;
      get('notice').textContent = admin
        ? 'Demo admin. Perubahan agenda hanya berlaku di browser ini.'
        : 'Agenda sekolah terkunci. Pengingat pribadi tersimpan di browser ini dan tetap terlihat di semua filter.';
    } catch {
      school = personal = [];
      add.disabled = true;
      get('notice').textContent = 'Kalender tidak dapat membaca data. Periksa penyimpanan browser dan muat ulang.';
    }
    render();
  }
  function node(tag,text,cls) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function mark(item) {
    const dot = node('i','');
    dot.style.setProperty('--mark',item.color);
    return dot;
  }
  function choose(day) {
    selected = day;
    render();
  }
  function render() {
    const date = parse(selected);
    const month = date.getUTCMonth();
    const first = parse(selected.slice(0,8)+'01');
    const size = new Date(Date.UTC(date.getUTCFullYear(),month+1,0)).getUTCDate();
    const official = nationalDates.filter(e => category === 'all' || (category === 'bali' && e.bali));
    get('holiday-info').textContent = category === 'academic' ? 'Pilih Semua untuk melihat hari libur nasional.' :
      nationalDates.some(e => e.date.startsWith(selected.slice(0,4))) ?
      'Merah untuk libur nasional, jingga untuk cuti bersama. Jadwal masuk mengikuti pengumuman sekolah.' :
      'Data libur nasional tersedia untuk 2026 dan 2027.';
    const keyBox = get('bali-key');
    keyBox.hidden = category === 'academic' || !['2026','2027'].includes(selected.slice(0,4));
    if (!keyBox.hidden) official.push(...baliDates);
    if (category === 'bali') get('holiday-info').textContent = keyBox.hidden ?
      'Data hari suci Bali tersedia untuk 2026 dan 2027.' : 'Hari suci Bali tidak selalu menjadi hari libur sekolah.';
    const items = school.filter(e => category === 'all' || e.kind === category)
      .concat(personal,official).sort((a,b) => a.start.localeCompare(b.start));
    get('period').textContent = format(date,{month:'long',year:'numeric'});
    get('chosen').textContent = full(date);
    const grid = get('dates');
    grid.replaceChildren();
    for (let i = -first.getUTCDay(); i < size || (i + first.getUTCDay()) % 7; i++) {
      const d = new Date(first.getTime()+i*86400000);
      const day = iso(d);
      const events = items.filter(e => e.date === day);
      const button = node('button',d.getUTCDate(),d.getUTCMonth() === month ? '' : 'outside');
      button.setAttribute('aria-pressed',day === selected);
      button.setAttribute('aria-label',full(d) + (events.length ? ', '+events.length+' agenda' : ''));
      if (day === today) button.setAttribute('aria-current','date');
      const dots = node('span','');
      dots.append(...events.slice(0,3).map(mark));
      button.append(dots);
      button.onclick = () => {
        choose(day);
        grid.querySelector('[aria-pressed=true]').focus({preventScroll:true});
      };
      grid.append(button);
    }
    const list = get('agenda');
    list.replaceChildren();
    for (const item of items.filter(e => e.date === selected)) {
      const row = node('div','');
      const isSchool = school.includes(item);
      const fixed = official.includes(item);
      const meta = node('div',labels[item.kind]+(item.demo?' · Contoh':'')+(fixed || isSchool && !admin?' · Terkunci':''),'event-meta');
      meta.prepend(mark(item));
      row.append(meta,node('h3',item.title),node('p',fixed ? 'Sepanjang hari' : item.start+(item.end?' – '+item.end:'')+' WITA'+(item.place?' · '+item.place:'')));
      if (item.notes) row.append(node('p',item.notes));
      if (!fixed && admin === isSchool) {
        const tools = node('div','','cal-tools');
        const edit = node('button','Ubah'), remove = node('button','Hapus');
        edit.onclick = () => openEditor(item);
        remove.onclick = () => {
          if (confirm('Hapus “'+item.title+'”?')) save(item,null);
        };
        tools.append(edit,remove);
        row.append(tools);
      }
      list.append(row);
    }
    if (!list.childElementCount) list.append(node('p','Tidak ada agenda untuk tanggal dan filter ini.'));
  }
  const colors = new Set();
  for (const item of baliDates) {
    if (colors.has(item.color)) continue;
    colors.add(item.color);
    const label = node('span',item.title === 'Saraswati' ? 'Hari suci lainnya' : item.title);
    label.prepend(mark(item));
    get('bali-key').append(label);
  }
  const categories = get('categories');
  const tabs = [...categories.querySelectorAll('button')];
  const heading = document.querySelector('.cal-top h1');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const glass = node('span','','lens');
  glass.setAttribute('aria-hidden','true');
  categories.append(glass);
  const activeTab = () => tabs.find(tab => tab.dataset.kind === category);
  function slideTo(tab) {
    glass.style.width = tab.offsetWidth + 'px';
    glass.style.transform = 'translateX(' + tab.offsetLeft + 'px)';
  }
  new ResizeObserver(() => slideTo(activeTab())).observe(categories);
  let typingTimer;
  function updateHeading() {
    if (admin) return;
    const title = {all:'Kalender',academic:'Kalender Akademik',bali:'Kalender Bali'}[category];
    clearTimeout(typingTimer);
    heading.setAttribute('aria-label',title);
    document.title = title + ' | SMK TI Bali Global Jimbaran';
    heading.classList.toggle('writing',!motion.matches);
    function type() {
      const current = heading.textContent;
      if (motion.matches) heading.textContent = title;
      else if (!title.startsWith(current)) heading.textContent = current.slice(0,-1);
      else heading.textContent = title.slice(0,current.length+1);
      if (heading.textContent === title) heading.classList.remove('writing');
      else typingTimer = setTimeout(type,title.startsWith(heading.textContent) ? 36 : 18);
    }
    type();
  }
  let drag, skipClick = false;
  function at(x) {
    return tabs.find(tab => x <= tab.offsetLeft + tab.offsetWidth) || tabs.at(-1);
  }
  function localX(event) {
    return event.clientX - categories.getBoundingClientRect().left - categories.clientLeft;
  }
  categories.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    const tab = event.target.closest('button');
    if (!tab) return;
    skipClick = false;
    drag = {id:event.pointerId, start:event.clientX, moving:false};
    tab.setPointerCapture(event.pointerId);
    slideTo(tab);
  };
  categories.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    if (!drag.moving && Math.abs(event.clientX-drag.start)<5) return;
    drag.moving = true;
    const x = localX(event);
    // Interpolate between tab centres so the glass never jumps at a boundary.
    const center = tab => tab.offsetLeft + tab.offsetWidth / 2;
    let width = tabs[0].offsetWidth;
    for (let i = 1; i < tabs.length; i++) {
      const a = tabs[i-1], b = tabs[i];
      const ratio = Math.max(0,Math.min(1,(x-center(a))/(center(b)-center(a))));
      width += (b.offsetWidth-a.offsetWidth)*ratio;
    }
    const left = Math.max(4, Math.min(x-width/2,categories.clientWidth-width-4));
    categories.classList.add('tracking');
    glass.style.width = width+'px';
    glass.style.transform = 'translateX('+left+'px)';
  };
  function release(event) {
    if (drag?.id !== event.pointerId) return;
    const moved = drag.moving;
    skipClick = moved;
    drag = null;
    categories.classList.remove('tracking');
    if (event.type === 'pointerup' && moved) {
      const target = at(localX(event));
      target.focus({preventScroll:true});
      filter(target.dataset.kind);
    } else if (event.type !== 'pointerup') slideTo(activeTab());
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) categories.addEventListener(name,release);
  for (const tab of tabs) {
    tab.onpointerenter = e => { if (!drag && e.pointerType === 'mouse') slideTo(tab); };
    tab.onfocus = () => { if (!drag) slideTo(tab); };
  }
  categories.onpointerleave = categories.onfocusout = () => { if (!drag) slideTo(activeTab()); };
  slideTo(activeTab());
  function filter(kind) {
    if (category !== kind) {
      category = kind;
      updateHeading();
    }
    slideTo(activeTab());
    for (const b of tabs) b.setAttribute('aria-pressed',b.dataset.kind === kind);
    render();
  }
  function move(delta) {
    const date = parse(selected);
    const day = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth()+delta);
    const last = new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0));
    date.setUTCDate(Math.min(day,last.getUTCDate()));
    if (date.getUTCFullYear() >= 1000 && date.getUTCFullYear() <= 9999) choose(iso(date));
  }
  function openEditor(item) {
    editing = item;
    form.reset();
    error.textContent = '';
    get('edit-heading').textContent = (item?'Ubah ':'Tambah ')+(admin?'agenda':'pengingat');
    const data = item || {date:selected,start:'08:00',color:admin?'#5689e8':'#d49635',kind:category === 'bali'?'bali':'academic'};
    for (const name of ['date','start','end','place','notes','title','color','kind']) {
      if (data[name]) fields.namedItem(name).value = data[name];
    }
    dialog.showModal();
  }
  function save(old, item) {
    const source = admin ? school : personal;
    if (old && !source.includes(old)) {
      error.textContent = 'Agenda berubah di tab lain. Tutup lalu buka kembali.';
      return;
    }
    const next = source.filter(e => e !== old);
    if (item) next.push(item);
    try {
      localStorage.setItem(key,JSON.stringify(next));
    } catch {
      (dialog.open ? error : get('notice')).textContent = 'Gagal menyimpan. Periksa ruang dan izin penyimpanan browser.';
      return;
    }
    if (item) {
      selected = item.date;
      if (admin && category !== 'all') filter(item.kind);
      dialog.close();
    }
    load();
  }
  form.onsubmit = event => {
    event.preventDefault();
    const item = Object.fromEntries(new FormData(form));
    if (item.end && item.end <= item.start) {
      error.textContent = 'Jam selesai harus setelah jam mulai.';
      return;
    }
    if (!admin) item.kind = 'personal';
    save(editing,item);
  };
  get('cancel-edit').onclick = () => dialog.close();
  add.onclick = () => openEditor(null);
  get('prev').onclick = () => move(-1);
  get('next').onclick = () => move(1);
  get('today').onclick = () => choose(today);
  for (const button of tabs) button.onclick = event => { if (!event.detail || !skipClick) filter(button.dataset.kind); };
  window.addEventListener('storage',e => {
    if (!e.key || e.key === schoolKey || e.key === personalKey) load();
  });
  load();
})();