(() => {
  const get = id => document.getElementById(id);
  const key = 'stibajra.calendar.personal.v1';
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Makassar'}).format(new Date());
  const parse = day => new Date(day + 'T12:00:00Z');
  const iso = date => date.toISOString().slice(0,10);
  const format = (date, options) => date.toLocaleDateString('id-ID',{...options,timeZone:'UTC'});
  const full = date => format(date,{dateStyle:'full'});
  const labels = {holiday:'Libur nasional',leave:'Cuti bersama',observance:'Peringatan',academic:'Akademik',bali:'Kalender Bali',personal:'Pengingat pribadi'};
  let selected = today, category = 'all', editing;
  let school = [], personal;
  const dialog = get('editor').content.firstElementChild;
  document.body.append(dialog);
  const form = dialog.querySelector('form');
  const fields = form.elements;
  const error = form.querySelector('[role=alert]');
  const add = get('add-event');
  get("type-label").hidden = true;
  fields.kind.disabled = true;

  function read(name, fallback) {
    const value = JSON.parse(localStorage.getItem(name) || 'null') ?? fallback;
    if (!Array.isArray(value)) throw Error('Invalid data');
    return value;
  }
  function load() {
    try {
      personal = read(key,[]);
      add.disabled = false;
      get('notice').textContent = 'Agenda sekolah terkunci. Pengingat pribadi tersimpan di browser ini dan tetap terlihat di semua filter.';
    } catch {
      personal = [];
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
      const meta = node('div',labels[item.kind]+(item.demo?' · Contoh':'')+(fixed || isSchool?' · Terkunci':''),'event-meta');
      meta.prepend(mark(item));
      row.append(meta,node('h3',item.title),node('p',fixed ? 'Sepanjang hari' : item.start+(item.end?' – '+item.end:'')+' WITA'+(item.place?' · '+item.place:'')));
      if (item.notes) row.append(node('p',item.notes));
      if (!fixed && !isSchool) {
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
  const alignFilter = setupGlassFilter(categories, tab => filter(tab.dataset.kind));
  let typingTimer;
  function updateHeading() {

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
  function filter(kind) {
    if (category !== kind) {
      category = kind;
      updateHeading();
    }
    for (const b of tabs) b.setAttribute('aria-pressed',b.dataset.kind === kind);
    alignFilter();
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
    get('edit-heading').textContent = (item?'Ubah ':'Tambah ')+'pengingat';
    const data = item || {date:selected,start:'08:00',color:'#d49635',kind:category === 'bali'?'bali':'academic'};
    for (const name of ['date','start','end','place','notes','title','color','kind']) {
      if (data[name]) fields.namedItem(name).value = data[name];
    }
    dialog.showModal();
  }
  function save(old, item) {
    const source = personal;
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
    item.kind = 'personal';
    save(editing,item);
  };
  get('cancel-edit').onclick = () => dialog.close();
  add.onclick = () => openEditor(null);
  get('prev').onclick = () => move(-1);
  get('next').onclick = () => move(1);
  get('today').onclick = () => choose(today);

  window.addEventListener('storage',e => {
    if (!e.key || e.key === key) load();
  });
  load();
  let syncing = false;
  async function syncSchool(){
    if (syncing || document.hidden) return;
    syncing = true;
    try {
      const {events} = await requestPortal('calendar');
      if (JSON.stringify(events) !== JSON.stringify(school)) {
        school = events;
        render();
      }
      get('sync-error').hidden = true;
    } catch {
      get('sync-error').hidden = false;
    } finally { syncing = false; }
  }
  window.addEventListener('pageshow',syncSchool);
  document.addEventListener('visibilitychange',syncSchool);
  if (!preview) setInterval(syncSchool,10000);
})();