(() => {
  // Demo lokal. Ganti penyimpanan dan pemeriksaan peran dengan API terautentikasi.
  const admin = new URLSearchParams(location.search).get('mode') === 'admin';
  const get = id => document.getElementById(id);
  document.body.append(get('news-dialogs').content);
  const reader = get('reader'), publisher = get('publisher');
  const form = publisher.querySelector('form');
  const list = get('news-list'), status = get('news-status'), topic = get('topic');
  const store = 'stibajra.news.v1';
  const accounts = [
    {id:'demo-01',name:'Adi Pratama',group:'X PPLG'},
    {id:'demo-02',name:'Siswa Demo 2',group:'XI DKV'}
  ];
  const sessionKey = 'stibajra.demo.student';
  let student, pending, reporting;
  try { if (!admin) student = accounts.find(a => a.id === sessionStorage.getItem(sessionKey)); } catch {}
  const login = get('news-login'), report = get('news-report');
  const accountButton = get('news-account');
  const keyFor = (id,account) => 'stibajra.news-log.'+id+'.'+account.id;
  const logFor = (id,account) => JSON.parse(localStorage.getItem(keyFor(id,account)) || 'null') || {};
  function record(id,acknowledge = false) {
    const log = logFor(id,student);
    const now = new Date().toISOString();
    if (acknowledge) log.confirmed ||= now;
    else {
      log.first ||= now;
      log.last = now;
    }
    localStorage.setItem(keyFor(id,student),JSON.stringify(log));
  }
  const stamp = value => new Date(value).toLocaleString('id-ID',{
    timeZone:'Asia/Makassar',dateStyle:'medium',timeStyle:'medium'
  });
  function updateReport() {
    const rows = get('report-rows');
    rows.replaceChildren();
    for (const account of accounts) {
      const log = logFor(reporting.id,account);
      if (!log.first) continue;
      const row = el('li','');
      row.append(el('strong',account.name+' · '+account.group),
        el('p','Pertama dibuka · '+stamp(log.first)));
      if (log.last !== log.first) row.append(el('p','Terakhir dibuka · '+stamp(log.last)));
      row.append(el('p',log.confirmed ? 'Sudah baca penuh · '+stamp(log.confirmed) : 'Belum dikonfirmasi'));
      rows.append(row);
    }
    if (!rows.childElementCount) rows.append(el('li','Belum ada siswa yang membuka pengumuman ini.'));
  }
  function signIn(id) {
    pending = id;
    login.querySelector('[role=alert]').textContent = '';
    login.showModal();
  }
  if (!admin) {
    for (const account of accounts) get('student-id').add(new Option(account.name+' · '+account.group,account.id));
    accountButton.onclick = () => {
      if (!student) return;
      sessionStorage.removeItem(sessionKey);
      student = null;
      view = 'all';
      refresh();
    };
    login.querySelector('form').onsubmit = event => {
      event.preventDefault();
      const id = get('student-id').value;
      try { sessionStorage.setItem(sessionKey,id); }
      catch {
        login.querySelector('[role=alert]').textContent = 'Izinkan penyimpanan browser untuk masuk.';
        return;
      }
      student = accounts.find(a => a.id === id);
      login.close();
      refresh();
      const item = records.find(x => x.id === pending);
      if (item) open(item);
    };
    get('cancel-login').onclick = () => login.close();
    for (const link of document.querySelectorAll('header a[href="dashboard.html"]')) {
      link.addEventListener('click',event => {
        if (!student) { event.preventDefault(); signIn(); }
      });
    }
  } else accountButton.hidden = true;
  const heading = document.querySelector('.news-top h1');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let lastTitle, timer;
  function animateFilter() {
    const suffix = {all:'',new:'Belum Dibaca',read:'Sudah Dibaca'}[view];
    const title = [admin?'Kelola pengumuman':'Pengumuman',topic.value,suffix].filter(Boolean).join(' ');
    if (lastTitle === title) return;
    const animate = lastTitle && !reduced.matches;
    lastTitle = title;
    clearTimeout(timer);
    heading.setAttribute('aria-label',title);
    heading.dataset.full = title;
    const span = heading.firstElementChild;
    const old = span.textContent;
    let i = 0;
    while (i < title.length && old[i] === title[i]) i++;
    if (!animate) i = title.length;
    function type() {
      span.textContent = title.slice(0,i);
      span.classList.toggle('typing',i < title.length);
      if (i++ < title.length) timer = setTimeout(type,32);
    }
    type();
    if (!animate) return;
    const target = list.childElementCount ? list : status;
    target.getAnimations().forEach(a => a.cancel());
    target.animate([{opacity:.15,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],
      {duration:320,easing:'cubic-bezier(.2,.8,.2,1)'});
  }
  const examples = [
    {id:'demo-osis',topic:'OSIS',headline:'Rapat persiapan kegiatan OSIS',date:'2026-12-21',start:'08:00',end:'09:30',place:'Aula sekolah',outfit:'Seragam putih abu-abu',teacher:'Pembina OSIS',admin:'Admin sekolah',body:'Setiap perwakilan kelas membawa usulan kegiatan. Peserta akan menyusun jadwal dan membagi tugas panitia.'},
    {id:'demo-lomba',topic:'Lomba',headline:'Seleksi lomba desain poster',date:'2026-12-22',start:'10:00',end:'12:00',place:'Laboratorium komputer',outfit:'Seragam jurusan',teacher:'Guru DKV',admin:'Admin sekolah',body:'Peserta membuat poster bertema lingkungan sekolah. Bawa alat tulis dan sketsa awal.'}
  ];
  let view = 'all', opened, records = [];
  const read = id => !!student && !!logFor(id,student).confirmed;
  const fetchList = () => JSON.parse(localStorage.getItem(store) || 'null') ?? examples;
  const date = (item,long=false) => new Date(item.date+'T12:00:00+08:00').toLocaleDateString('id-ID',{
    timeZone:'Asia/Makassar',dateStyle:long?'full':'medium'
  });
  const hours = item => item.start+' – '+item.end+' WITA';
  const source = item => (item.teacher ? 'Guru: '+item.teacher+' · ' : '')+'Admin: '+item.admin;
  const category = item => item.topic+(item.id.startsWith('demo-')?' · Contoh':'');
  function el(tag, text, cls) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function render() {
    accountButton.hidden = admin || !student;
    if (student) accountButton.textContent = student.name+' · Keluar';
    if (!admin) {
      for (const link of document.querySelectorAll('header a[href="dashboard.html"]')) {
        link.lastChild.textContent = student ? 'Portal' : 'Login';
        link.title = student ? 'Buka portal siswa' : 'Login siswa';
      }
    }
    trigger.textContent = topic.selectedOptions[0].text;
    choices.forEach((button,i) => button.setAttribute('aria-pressed', i === topic.selectedIndex));
    list.replaceChildren();
    for (const tab of get('read-filter').querySelectorAll('button')) tab.setAttribute('aria-pressed',tab.dataset.view === view);
    for (const item of records) {
      const seen = read(item.id);
      if (topic.value && topic.value !== item.topic) continue;
      if (!student && !admin && view !== 'all') continue;
      if (view === 'new' && seen || view === 'read' && !seen) continue;
      const row = el('li','','news-item');
      const button = el('button','','news-open');
      const when = el('span',date(item),'news-date');
      when.append(el('small',hours(item)));
      const copy = el('span','','news-copy');
      copy.append(el('strong',item.headline),el('small',category(item)+' · '+source(item)));
      button.append(when,copy,el('span',admin?'Pratinjau':!student?'Masuk':seen?'Sudah dibaca':'Baru',admin || seen?'news-meta':'news-meta fresh'));
      button.onclick = () => open(item);
      row.append(button);
      if (admin) {
        const history = el('button','Pembaca','news-history');
        history.setAttribute('aria-label','Pembaca '+item.headline);
        history.onclick = () => {
          reporting = item;
          get('report-name').textContent = item.headline;
          updateReport();
          report.showModal();
        };
        row.append(history);
        const remove = el('button','Hapus','news-remove');
        remove.setAttribute('aria-label','Hapus '+item.headline);
        remove.onclick = () => {
          if (!confirm('Hapus “'+item.headline+'” dari daftar siswa?')) return;
          try {
            localStorage.setItem(store,JSON.stringify(fetchList().filter(x => x.id !== item.id)));
            for (const account of accounts) localStorage.removeItem(keyFor(item.id,account));
            refresh();
            status.textContent = 'Pengumuman dihapus.';
          } catch { status.textContent = 'Pengumuman gagal dihapus. Periksa penyimpanan browser.'; }
        };
        row.append(remove);
      }
      list.append(row);
    }
    status.textContent = !student && !admin && view !== 'all' ? 'Masuk untuk melihat status baca akunmu.' : list.childElementCount ? (admin?'Demo admin. Perubahan tersimpan di browser ini.':'') :
      !records.length?'Belum ada pengumuman dari sekolah.':'Tidak ada pengumuman yang cocok dengan filter ini.';
    animateFilter();
    if (report.open) {
      if (records.some(x => x.id === reporting.id)) updateReport();
      else report.close();
    }
  }
  function refresh() {
    try {
      records = fetchList();
      render();
      if (reader.open && !records.some(x => x.id === opened.id)) {
        reader.close();
        status.textContent = 'Admin telah menghapus pengumuman ini.';
      }
    } catch { status.textContent = 'Pengumuman tidak dapat dimuat. Periksa penyimpanan browser.'; }
  }
  function open(item) {
    if (!admin && !student) return signIn(item.id);
    opened = item;
    get('headline').textContent = item.headline;
    get('origin').textContent = category(item);
    get('author').textContent = source(item);
    get('description').textContent = item.body;
    get('facts').replaceChildren();
    for (const [label,value] of [['Tanggal',date(item,true)],['Waktu',hours(item)],['Lokasi',item.place],['Pakaian',item.outfit]]) {
      get('facts').append(el('dt',label),el('dd',value));
    }
    reader.querySelector('[role=alert]').textContent = '';
    get('ack').textContent = admin || read(item.id) ? 'Tutup pengumuman' : 'Sudah baca penuh';
    reader.showModal();
    if (!admin) {
      try { record(item.id); }
      catch { reader.querySelector('[role=alert]').textContent = 'Waktu buka gagal disimpan.'; }
    }
    reader.focus({preventScroll:true});
    reader.scrollTop = 0;
  }
  reader.oncancel = event => {
    if (!admin && !read(opened.id)) event.preventDefault();
  };
  get('ack').onclick = () => {
    if (!admin) {
      try { record(opened.id,true); }
      catch {
        reader.querySelector('[role=alert]').textContent = 'Status baca tidak tersimpan. Izinkan penyimpanan browser lalu coba lagi.';
        return;
      }
    }
    reader.close();
    refresh();
  };
  if (admin) {
    document.querySelector('#news h1').textContent = 'Kelola pengumuman';
    get('read-filter').hidden = true;
    get('compose').hidden = false;
    const alert = form.querySelector('[role=alert]');
    form.elements.topic.append(...Array.from(topic.options).slice(1).map(option => option.cloneNode(true)));
    get('compose').onclick = () => {
      form.reset();
      alert.textContent = '';
      if (topic.value) form.elements.topic.value = topic.value;
      publisher.showModal();
    };
    get('dismiss').onclick = () => publisher.close();
    form.onsubmit = event => {
      event.preventDefault();
      const item = Object.fromEntries(new FormData(form));
      if (item.end <= item.start || !item.body.trim()) {
        alert.textContent = item.end <= item.start ? 'Jam selesai harus setelah jam mulai.' : 'Isi rincian kegiatan.';
        return;
      }
      try {
        item.id = crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-');
        localStorage.setItem(store,JSON.stringify([item,...fetchList()]));
        topic.value = '';
        publisher.close();
        refresh();
        status.textContent = 'Pengumuman diterbitkan.';
      } catch { alert.textContent = 'Gagal menerbitkan. Periksa penyimpanan browser.'; }
    };
  } else {
    publisher.remove();
    get('compose').remove();
  }
  const picker = get('topic-picker');
  const trigger = get('topic-toggle');
  const menu = get('topic-menu');
  const lens = menu.querySelector('.lens');
  function highlight(button) {
    lens.style.transform = 'translateY('+button.offsetTop+'px)';
  }
  function closeMenu(restore = false) {
    trigger.setAttribute('aria-expanded','false');
    menu.hidden = true;
    if (restore) trigger.focus({preventScroll:true});
  }
  const choices = Array.from(topic.options, option => {
    const button = el('button',option.text);
    button.onpointerenter = button.onfocus = () => highlight(button);
    button.onclick = () => {
      if (menu.hidden) return;
      topic.value = option.value;
      closeMenu(true);
      render();
    };
    menu.append(button);
    return button;
  });
  let gesture;
  menu.onpointerdown = event => {
    const button = event.target.closest('button');
    if (!button || !event.isPrimary || event.button !== 0) return;
    button.setPointerCapture(event.pointerId);
    gesture = {id:event.pointerId, y:event.clientY, moved:false};
  };
  menu.onpointermove = event => {
    if (gesture?.id !== event.pointerId) return;
    if (!gesture.moved && Math.abs(event.clientY-gesture.y)<5) return;
    gesture.moved = true;
    menu.classList.add('tracking');
    const top = event.clientY-menu.getBoundingClientRect().top+menu.scrollTop-22;
    lens.style.transform = 'translateY('+Math.max(8,Math.min(top,choices.at(-1).offsetTop))+'px)';
  };
  function endGesture(event) {
    if (gesture?.id !== event.pointerId) return;
    const moved = gesture.moved;
    gesture = null;
    menu.classList.remove('tracking');
    if (!moved) return;
    const target = document.elementFromPoint(event.clientX,event.clientY)?.closest('button');
    if (event.type === 'pointerup' && choices.includes(target)) target.click();
    else highlight(choices[topic.selectedIndex]);
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) menu.addEventListener(name,endGesture);
  function showMenu() {
    menu.hidden = false;
    trigger.setAttribute('aria-expanded','true');
    const active = choices[topic.selectedIndex];
    active.focus({preventScroll:true});
    highlight(active);
    menu.scrollTop = Math.max(0,active.offsetTop-menu.clientHeight+52);
  }
  trigger.onclick = () => menu.hidden ? showMenu() : closeMenu();
  menu.onpointerleave = () => highlight(choices[topic.selectedIndex]);
  picker.onkeydown = event => {
    const index = choices.indexOf(event.target);
    if (event.key === 'Escape' && !menu.hidden) return closeMenu(true);
    if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
    event.preventDefault();
    if (menu.hidden) return showMenu();
    const next = {Home:0,End:choices.length-1,ArrowDown:index+1,ArrowUp:index-1};
    choices[(next[event.key]+choices.length)%choices.length].focus();
  };
  picker.onfocusout = event => {
    if (!picker.contains(event.relatedTarget)) closeMenu();
  };
  document.addEventListener('pointerdown',event => {
    if (!menu.hidden && !picker.contains(event.target)) closeMenu();
  });
  topic.hidden = true;
  picker.hidden = false;
  if (!admin) enableReadFilter(get('read-filter'));
  function enableReadFilter(categories) {
    const tabs = [...categories.querySelectorAll('button')];
    const glass = el('span','','lens');
    glass.setAttribute('aria-hidden','true');
    categories.append(glass);
    const activeTab = () => tabs.find(tab => tab.dataset.view === view);
    function slideTo(tab) {
      glass.style.width = tab.offsetWidth + 'px';
      glass.style.transform = 'translateX(' + tab.offsetLeft + 'px)';
    }
    new ResizeObserver(() => slideTo(activeTab())).observe(categories);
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
        select(target);
      } else if (event.type !== 'pointerup') slideTo(activeTab());
    }
    for (const name of ['pointerup','pointercancel','lostpointercapture']) categories.addEventListener(name,release);
    for (const tab of tabs) {
      tab.onpointerenter = e => { if (!drag && e.pointerType === 'mouse') slideTo(tab); };
      tab.onfocus = () => { if (!drag) slideTo(tab); };
    }
    categories.onpointerleave = categories.onfocusout = () => { if (!drag) slideTo(activeTab()); };
    slideTo(activeTab());
    function select(tab) {
      view = tab.dataset.view;
      slideTo(tab);
      render();
    }
    for (const tab of tabs) tab.onclick = event => {
      if (!event.detail || !skipClick) select(tab);
    };
  }
  window.addEventListener('storage',event => {
    if (!event.key || event.key === store || event.key.startsWith('stibajra.news-log.')) refresh();
  });
  window.addEventListener('pageshow',refresh);
  refresh();
})();