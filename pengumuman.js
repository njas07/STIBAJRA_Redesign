(() => {
  const get = id => document.getElementById(id);
  document.body.append(get('news-dialogs').content);
  const reader = get('reader');
  const list = get('news-list'), status = get('news-status'), topic = get('topic');
  const accounts = [
    {id:'demo-01',name:'Adi Pratama',group:'X PPLG'},
    {id:'demo-02',name:'Siswa Demo 2',group:'XI DKV'}
  ];
  let snapshot,student,records=[],view='all',opened,serial=0
  const accountButton=get('news-account')
  accountButton.onclick=async()=>{
    await requestPortal('logout')
    sessionStorage.removeItem('stibajra.demo.student')
    refresh()
  }
  const read=id=>records.find(item=>item.id===id)?.confirmed
  const heading = document.querySelector('.news-top h1');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let lastTitle, timer;
  function animateFilter() {
    const suffix = {all:'',new:'Belum Dibaca',read:'Sudah Dibaca'}[view];
    const title = ['Pengumuman',topic.value,suffix].filter(Boolean).join(' ');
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
    accountButton.hidden = !student || preview;
    if(preview){accountButton.hidden=false;accountButton.textContent='Demo siswa · Kembali ke admin';accountButton.onclick=()=>location.assign('admin.html#news')}
    else if (student) accountButton.textContent = student.name+' · Keluar';
      for (const link of document.querySelectorAll('header a[href^="login.html"],header a[href="dashboard.html"]')) {
        link.href=student?'dashboard.html':'login.html?from=pengumuman'
        link.lastChild.textContent = student ? 'Portal' : 'Login';
        link.title = student ? 'Buka portal siswa' : 'Login siswa';
    }
    trigger.textContent = topic.selectedOptions[0].text;
    choices.forEach((button,i) => button.setAttribute('aria-pressed', i === topic.selectedIndex));
    list.replaceChildren();
    for (const tab of get('read-filter').querySelectorAll('button')) tab.setAttribute('aria-pressed',tab.dataset.view === view);
    for (const item of records) {
      const seen = read(item.id);
      if (topic.value && topic.value !== item.topic) continue;
      if (!student && view !== 'all') continue;
      if (view === 'new' && seen || view === 'read' && !seen) continue;
      const row = el('li','','news-item');
      const button = el('button','','news-open');
      const when = el('span',date(item),'news-date');
      when.append(el('small',hours(item)));
      const copy = el('span','','news-copy');
      copy.append(el('strong',item.headline),el('small',category(item)+' · '+source(item)));
      button.append(when,copy,el('span',!student?'Masuk':seen?'Sudah dibaca':'Baru',seen?'news-meta':'news-meta fresh'));
      button.dataset.id=item.id; button.onclick = () => open(item);
      row.append(button);
      list.append(row);
    }
    status.textContent = !student && view !== 'all' ? 'Masuk untuk melihat status baca akunmu.' : list.childElementCount ? '' :
      !records.length?'Belum ada pengumuman dari sekolah.':'Tidak ada pengumuman yang cocok dengan filter ini.';
    animateFilter();

  }
  async function refresh(){
    const version=++serial
    if(!portalReady&&!preview){status.textContent='Server pengumuman belum terhubung.';return}
    try{
      const feed=await requestPortal('feed')
      if(version!==serial)return
      const key=JSON.stringify(feed)
      if(snapshot===key)return
      snapshot=key
      student=feed.student&&(accounts.find(a=>a.id===feed.student)||{name:feed.student})
      records=feed.items
      const focused=document.activeElement.closest('.news-open')?.dataset.id
      render()
      if(focused)Array.from(list.querySelectorAll('button')).find(b=>b.dataset.id===focused)?.focus({preventScroll:true})
      if(reader.open&&(!student||!records.some(x=>x.id===opened.id&&x.revision===opened.revision))){
        reader.close()
        status.textContent='Pengumuman atau sesi berubah. Silakan periksa daftar terbaru.'
      }
    }catch{snapshot=null;status.textContent='Koneksi terputus. Mencoba kembali…'}
  }
  function open(item){
    if(!student){location.href='login.html?from=pengumuman';return}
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
    get('ack').textContent = read(item.id) ? 'Tutup pengumuman' : 'Sudah baca penuh';
    reader.showModal();

    requestPortal('open',{id:item.id,revision:item.revision}).catch(()=>reader.querySelector('[role=alert]').textContent='Waktu buka belum tersimpan.')
    reader.focus({preventScroll:true})
    reader.scrollTop=0
  }
  reader.oncancel=e=>{if(!read(opened.id))e.preventDefault()}
  get('ack').onclick=async()=>{
    const item=opened
    try{
      if(!read(item.id))await requestPortal('confirm',{id:item.id,revision:item.revision})
      if(item===opened)reader.close()
      refresh()
    }catch{reader.querySelector('[role=alert]').textContent='Belum tersimpan. Coba lagi.'}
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
  setupGlassFilter(get('read-filter'), tab => {
    view = tab.dataset.view;
    render();
  });
  window.addEventListener('pageshow',refresh)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
  if(!preview)setInterval(()=>{if(!document.hidden)refresh()},10000)
})()
