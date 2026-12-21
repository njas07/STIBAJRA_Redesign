const $ = selector => document.querySelector(selector);
const theme = $('#theme');
function switchTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', String(dark));
  theme.title = dark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap';
}
switchTheme(document.documentElement.dataset.theme === 'dark');
function saveTheme(dark) {
  switchTheme(dark);
  try { localStorage.setItem('stibajra-theme', document.documentElement.dataset.theme); } catch {}
}

let themeDrag, ignoreThemeClick = false;
theme.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0) return;
  ignoreThemeClick = false;
  const range = theme.clientWidth - theme.querySelector('.knob').offsetWidth;
  const origin = theme.getAttribute('aria-pressed') === 'true' ? range : 0;
  themeDrag = {id:e.pointerId, start:e.clientX, last:e, range, origin, moved:false};
  theme.setPointerCapture(e.pointerId);
  theme.classList.add('dragging');
});
theme.addEventListener('pointermove', e => {
  const d = themeDrag;
  if (!d || d.id !== e.pointerId) return;
  const dx = e.clientX - d.start;
  d.moved ||= Math.abs(dx) > 5;
  if (!d.moved) return;
  const speed = Math.abs(e.clientX-d.last.clientX)/Math.max(8,e.timeStamp-d.last.timeStamp);
  d.last = e;
  theme.style.setProperty('--drag-x',Math.max(0,Math.min(d.range,d.origin+dx))+'px');
  if (!still.matches) theme.style.setProperty('--stretch',1+Math.min(.16,speed*.13));
});
function releaseTheme(e) {
  const d = themeDrag;
  if (!d || d.id !== e.pointerId) return;
  themeDrag = null;
  ignoreThemeClick = d.moved || e.type !== 'pointerup';
  theme.classList.remove('dragging');
  theme.style.removeProperty('--drag-x');
  theme.style.removeProperty('--stretch');
  if (d.moved && e.type === 'pointerup') saveTheme(d.origin+e.clientX-d.start >= d.range/2);
}
for (const event of ['pointerup','pointercancel','lostpointercapture']) theme.addEventListener(event,releaseTheme);
theme.onclick = e => {
  if (!ignoreThemeClick || !e.detail) saveTheme(document.documentElement.dataset.theme !== 'dark');
  ignoreThemeClick = false;
};

// Satu lensa mengikuti tautan yang disorot, lalu kembali ke pilihan aktif.
const nav = $('#links');
const links = [...nav.querySelectorAll('a:not(.mobile)')];
const lens = document.createElement('span');
lens.className = 'lens';
lens.setAttribute('aria-hidden','true');
nav.append(lens);
const still = matchMedia('(prefers-reduced-motion: reduce)');
let activeLink, lensTarget, drag, suppressClick = false;
function moveLens(link, animate = true, pointer = null) {
  if (!link?.offsetWidth || !window.gsap || (drag && !pointer)) return;
  const vertical = menuLayout.matches;
  const width = link.offsetWidth, height = link.offsetHeight;
  let x = link.offsetLeft, y = link.offsetTop;
  if (pointer) {
    const rect = nav.getBoundingClientRect();
    if (vertical) y = gsap.utils.clamp(0,rect.height-height,pointer.clientY-rect.top-height/2)+nav.scrollTop;
    else x = gsap.utils.clamp(0,rect.width-width,pointer.clientX-rect.left-width/2);
  }
  const stretch = pointer && !still.matches ? Math.min(.16,drag.speed*.09) : 0;
  gsap.to(lens,{
    x,y,width,height,scaleX:1+(vertical ? -stretch/2 : stretch),
    scaleY:1+(vertical ? stretch : -stretch/2),
    duration: !animate || still.matches || !lensTarget ? 0 : pointer ? .18 : .86,
    ease:pointer ? 'power2.out' : 'power3.out',overwrite:true
  });
  lensTarget = link;
}
const menuLayout = matchMedia('(max-width:1199px)');
function linkAt(e) {
  const items = [...nav.querySelectorAll(':scope > a')].filter(a => a.offsetWidth);
  const distance = a => {
    const r = a.getBoundingClientRect();
    return Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  };
  return items.sort((a,b) => distance(a)-distance(b))[0];
}
nav.addEventListener('pointerdown', e => {
  if (programs.contains(e.target)) return;
  if (!e.isPrimary || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  suppressClick = false;
  skipProgramClick = false;
  drag = {id:e.pointerId,origin:e,last:e,speed:0,moved:false};
  (e.target.closest('a') || nav).setPointerCapture(e.pointerId);
  if (menuLayout.matches && e.target === programLink) {
    drag.fromProgram = true;
    if (programs.hidden) drag.hold = setTimeout(()=>{
      drag.opened = true;
      showPrograms(true);
    },240);
  }
  nav.classList.add('dragging');
  moveLens(linkAt(e),true,e);
});
nav.addEventListener('pointermove', e => {
  if (drag?.id !== e.pointerId) return;
  const distance = p => Math.hypot(e.clientX-p.clientX,e.clientY-p.clientY);
  drag.moved ||= distance(drag.origin)>6;
  drag.speed = distance(drag.last)/Math.max(8,e.timeStamp-drag.last.timeStamp);
  drag.last = e;
  if (drag.fromProgram && drag.moved && e.clientY > programLink.getBoundingClientRect().bottom) {
    clearTimeout(drag.hold);
    tracking = {id:e.pointerId,start:drag.origin.clientY,last:e,speed:drag.speed,moved:true};
    drag = null;
    nav.classList.remove('dragging');
    showPrograms(true);
    moveLens(programLink);
    programs.classList.add('tracking');
    followChoice(e);
    return;
  }
  moveLens(linkAt(e),true,e);
});
function endDrag(e) {
  if (drag?.id !== e.pointerId) return;
  clearTimeout(drag.hold);
  if (drag.opened) {
    drag = null;
    nav.classList.remove('dragging');
    suppressClick = true;
    moveLens(programLink);
    return;
  }
  const moved = drag.moved;
  drag = null;
  nav.classList.remove('dragging');
  const rect = nav.getBoundingClientRect();
  const inside = e.clientX>=rect.left && e.clientX<=rect.right && e.clientY>=rect.top && e.clientY<=rect.bottom;
  const drop = inside && e.type==='pointerup' ? linkAt(e) : null;
  moveLens(drop || activeLink);
  suppressClick = moved || !drop;
  if (moved && drop) drop.click();
}
for (const name of ['pointerup','pointercancel','lostpointercapture']) nav.addEventListener(name,endDrag);
nav.addEventListener('click',e=>{
  if (suppressClick && e.detail) {
    e.preventDefault();
    e.stopImmediatePropagation();
    suppressClick = false;
  }
},true);
nav.addEventListener('contextmenu',e=>{ if (drag?.origin.pointerType==='touch') e.preventDefault(); });
function selectLink(link) {
  activeLink?.removeAttribute('aria-current');
  activeLink = link;
  if (link.pathname === location.pathname && location.hash === link.hash)
    link.setAttribute('aria-current', link.hash ? 'location' : 'page');
  moveLens(link);
}
function syncHash() {
  if ($('.home') && location.hash === '#informasi') return location.replace('kalender.html');
  selectLink(links.find(link => link.pathname === location.pathname && link.hash === location.hash) || links[0]);
}
for (const link of links) {
  link.addEventListener('pointerenter', () => moveLens(link));
  link.addEventListener('focus', () => moveLens(link));
  link.addEventListener('click', () => { if (link !== programLink) selectLink(link); });
}
nav.addEventListener('pointerleave', () => moveLens(programLink.ariaExpanded === 'true' ? programLink : nav.querySelector(':scope > a:focus-visible') || activeLink));
nav.addEventListener('focusout', e => {
  if (!nav.contains(e.relatedTarget)) moveLens(activeLink);
});

window.addEventListener('hashchange', syncHash);
syncHash();
new ResizeObserver(() => moveLens(programLink.ariaExpanded === "true" ? programLink : lensTarget || activeLink, false)).observe(nav);

const menu = $('#menu');
function openMenu(open) {
  $('#links').classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  if (open) moveLens(activeLink,false);
}
const programLink = $('#program-link');
const programs = document.createElement('nav');
programs.id = 'program-list';
programs.hidden = true;
programs.setAttribute('aria-label','Pilihan jurusan');
programs.innerHTML = `
  <a href="index.html#jurusan">Semua jurusan</a>
  <a href="https://smktibg-jimbaran.sch.id/konsentrasi-rpl/">PPLG (Pengembangan Perangkat Lunak dan Gim)</a>
  <a href="https://smktibg-jimbaran.sch.id/jurusan-tjkt/">TJKT (Teknik Jaringan Komputer dan Telekomunikasi)</a>
  <a href="https://smktibg-jimbaran.sch.id/jurusan-dkv/">DKV (Desain Komunikasi Visual)</a>
  <a href="https://smktibg-jimbaran.sch.id/jurusan-akl/">AKL (Akuntansi dan Keuangan Lembaga)</a>
  <a href="https://smktibg-jimbaran.sch.id/jurusan-bisnis-digital/">BD (Bisnis Digital)</a>
  <a href="index.html#pg">PG (Pengembangan Gim)</a>`;
programLink.after(programs);
const highlight = document.createElement('span');
highlight.className = 'lens';
highlight.setAttribute('aria-hidden','true');
programs.append(highlight);
const choices = [...programs.querySelectorAll('a')];
let tracking, highlighted, skipProgramClick = false;
function illuminate(item, instant = false, pointer = null) {
  if (!item || !window.gsap) return;
  highlighted = item;
  const height = item.offsetHeight;
  const stretch = pointer && !still.matches ? Math.min(.15,tracking.speed*.12) : 0;
  const y = pointer ? gsap.utils.clamp(8,programs.scrollHeight-height-8,
    pointer.clientY-programs.getBoundingClientRect().top+programs.scrollTop-height/2) : item.offsetTop;
  gsap.to(highlight, {
    x:item.offsetLeft, y, width:item.offsetWidth, height,
    scaleX:1-stretch*.35, scaleY:1+stretch,
    duration:instant || still.matches ? 0 : pointer ? .16 : .5,
    ease:pointer ? 'power2.out' : 'power3.out', overwrite:true
  });
}
for (const item of choices) {
  item.draggable = false;
  item.addEventListener('pointerenter',()=>{ if (!tracking) illuminate(item); });
  item.addEventListener('focus',()=>{ if (!tracking) illuminate(item); });
}
function choiceAt(e) {
  const hit = document.elementFromPoint(e.clientX,e.clientY)?.closest('a');
  return choices.includes(hit) ? hit : null;
}
programs.addEventListener('pointerdown',e=>{
  if (!e.isPrimary || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const item = choiceAt(e);
  if (!item) return;
  suppressClick = false;
  skipProgramClick = false;
  tracking = {id:e.pointerId,start:e.clientY,last:e,speed:0,moved:false};
  item.setPointerCapture(e.pointerId);
  programs.classList.add('tracking');
  illuminate(item);
});
function followChoice(e) {
  if (menuLayout.matches) {
    const bounds = nav.getBoundingClientRect();
    const edge = e.clientY - bounds.top;
    if (edge < 36) nav.scrollTop -= 8;
    else if (edge > bounds.height-36) nav.scrollTop += 8;
  }
  illuminate(choiceAt(e) || highlighted,false,e);
}
nav.addEventListener('pointermove',e=>{
  if (tracking?.id !== e.pointerId) return;
  tracking.moved ||= Math.abs(e.clientY-tracking.start)>5;
  if (!tracking.moved) return;
  tracking.speed = Math.abs(e.clientY-tracking.last.clientY)/Math.max(8,e.timeStamp-tracking.last.timeStamp);
  tracking.last = e;
  followChoice(e);
});
function releaseProgram(e) {
  if (tracking?.id !== e.pointerId) return;
  const moved = tracking.moved;
  const target = e.type === 'pointerup' ? choiceAt(e) : null;
  tracking = null;
  programs.classList.remove('tracking');
  illuminate(target || highlighted);
  skipProgramClick = moved || !target;
  if (e.target === programLink) suppressClick = true;
  if (moved && target) target.click();
}
for (const event of ['pointerup','pointercancel','lostpointercapture'])
  nav.addEventListener(event,releaseProgram);
programs.addEventListener('click',e=>{
  if (skipProgramClick && e.detail) {
    e.preventDefault();
    e.stopImmediatePropagation();
    skipProgramClick = false;
  }
},true);
programs.addEventListener('contextmenu',e=>{ if (tracking) e.preventDefault(); });
let closeDelay, hoverDelay;
function showPrograms(show) {
  clearTimeout(closeDelay);
  clearTimeout(hoverDelay);
  if (show === (programLink.getAttribute('aria-expanded') === 'true')) return;
  programLink.setAttribute('aria-expanded',String(show));
  programs.inert = !show;
  if (show) {
    programs.hidden = false;
    programs.style.setProperty('--program-left',programLink.offsetLeft+'px');
    moveLens(programLink);
    illuminate(programs.firstElementChild,true);
  } else moveLens(nav.querySelector(':scope > a:hover') || activeLink);
  const finish = () => {
    programs.hidden = !show;
    programs.style.removeProperty('height');
    if (show) illuminate(tracking ? choiceAt(tracking.last) || highlighted : highlighted,true);
    if (!show && nav.classList.contains('open')) moveLens(activeLink);
  };
  if (!window.gsap || still.matches) return finish();
  gsap.killTweensOf(programs);
  if (show && !programs.style.height) gsap.set(programs,{height:0,opacity:0});
  gsap.to(programs,{
    height:show ? 'auto' : 0, opacity:show ? 1 : 0,
    duration:show ? (tracking ? .16 : .42) : .29, ease:show ? 'power3.out' : 'power2.inOut',
    onComplete:finish
  });
}
programLink.addEventListener('pointerenter', e => {
  clearTimeout(closeDelay);
  if (!menuLayout.matches && !drag && e.pointerType==='mouse')
    hoverDelay = setTimeout(()=>showPrograms(true),180);
});
for (const node of [programLink,programs]) {
  node.addEventListener('pointerleave',e=>{
    clearTimeout(hoverDelay);
    if (e.pointerType==='mouse' && !menuLayout.matches) closeDelay=setTimeout(()=>showPrograms(false),240);
  });
}
document.addEventListener('focusin',e=>{
  if (!menuLayout.matches && !programs.hidden && !programs.contains(e.target) && e.target !== programLink) showPrograms(false);
});
programs.addEventListener('pointerenter',()=>{clearTimeout(closeDelay);moveLens(programLink)});
document.addEventListener('click',e=>{
  if (programLink.contains(e.target) && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    e.preventDefault();
    const opening = programLink.getAttribute('aria-expanded') !== 'true';
    showPrograms(opening);
    if (opening && !e.detail) programs.firstElementChild.focus();
    return;
  }
  if (!programs.hidden) showPrograms(false);
  openMenu(menu.contains(e.target) && !nav.classList.contains('open'));
});
document.addEventListener('keydown',e=>{
  if (e.key !== 'Escape') return;
  if (!programs.hidden) {
    showPrograms(false);
    programLink.focus();
    return;
  } else if (nav.classList.contains('open')) menu.focus();
  openMenu(false);
});
menuLayout.addEventListener('change',()=>{showPrograms(false);openMenu(false)});

// Dua kolom independen, dengan urutan baca berbeda di HP.
const grid = $('.columns');
if (grid) {
  const desktop = matchMedia('(min-width:920px)');
  const tasks = $('#tugas'), permit = $('#izin'), account = $('#akun'), calendar = $('#kalender');
  function stack(...items) {
    const column = document.createElement('div');
    column.className = 'stack';
    column.append(...items);
    return column;
  }
  function layout() {
    if (desktop.matches) grid.replaceChildren(stack(tasks, calendar), stack(permit, account));
    else grid.replaceChildren(tasks, permit, account, calendar);
  }
  layout();
  desktop.addEventListener('change', layout);
}

document.querySelectorAll('.filters').forEach(group => {
  const cards = group.parentElement.querySelectorAll('[data-tags]');
  const buttons = [...group.children];
  buttons.forEach((button, index) => {
    button.setAttribute('aria-pressed', String(index === 0));
    button.onclick = () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      const key = button.textContent;
      cards.forEach(card => {
        card.hidden = index === 0 ? card.dataset.tags === 'Sudah Dinilai' : !card.dataset.tags.split('|').includes(key);
      });
    };
  });
});

// Simulasi lokal tanpa penyimpanan data siswa.
const modal = $('#modalTitle')?.closest('dialog');
if (modal) {
  function show(title, message, apply = false) {
    $('#modalTitle').textContent = title;
    $('#message').textContent = message;
    $('fieldset').hidden = $('fieldset').disabled = !apply;
    $('[value=send]').hidden = !apply;
    modal.returnValue = '';
    modal.showModal();
  }
  document.querySelectorAll('[data-info]').forEach(el => {
    el.onclick = () => show(el.querySelector('h3')?.textContent || el.textContent, el.dataset.info);
  });
  $('#apply').onclick = () => show('Ajukan izin', 'Gunakan data fiktif. Formulir ini hanya simulasi.', true);
  modal.onclose = () => {
    if (modal.returnValue === 'send') $('#status').textContent = 'Status contoh — menunggu Guru Piket';
    $('form').reset();
  };
}

// Animasi GSAP lokal. Konten tetap terlihat tanpa GSAP.
if (!$('.home') && window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(e => e.isIntersecting).map(e => e.target);
      visible.forEach(card => observer.unobserve(card));
      if (visible.length) gsap.from(visible, {
        x:-14,y:16,opacity:0,duration:.55,stagger:.065,ease:'power2.out',clearProps:'transform,opacity'
      });
    }, {threshold:.08});
    document.querySelectorAll('article,.card').forEach(card => observer.observe(card));
  }
}

const hero = $('.hero');
if (hero && window.gsap) {
  const video = hero.querySelector('video');
  video.muted = true;
  const media = [video, ...hero.querySelectorAll('.scenery img')];
  const locationLabel = hero.querySelector('.location');
  const greeting = locationLabel.textContent;
  const reduced = still.matches;
  const title = hero.querySelector('h1');
  let titleTween, introTimeline;
  function revealTitle() {
    if (!window.SplitText || still.matches || titleTween) return;
    gsap.registerPlugin(SplitText);
    const split = SplitText.create(title,{type:'words,chars',tag:'span'});
    titleTween = gsap.from(split.chars,{
      yPercent:75,opacity:0,stagger:.033,duration:.58,ease:'power3.out',
      onComplete:()=>split.revert()
    });
  }
  still.addEventListener('change',()=>{
    if (!still.matches) return;
    introTimeline?.progress(1);
    titleTween?.progress(1);
    slide?.progress(1);
    toggle(true);
    gsap.killTweensOf('.scenery');
    gsap.set('.scenery',{y:0});
  });
  let index = 0, paused = reduced, timer, slide;

  function schedule() {
    timer = gsap.delayedCall(6, () => change(1)).paused(paused);
  }
  function change(direction) {
    slide?.progress(1);
    timer?.kill();
    const old = media[index];
    if (old === video) video.pause();
    index = (index + direction + media.length) % media.length;
    const next = media[index];
    locationLabel.textContent = next === video ? greeting : 'Jimbaran, Bali';
    next.hidden = false;
    slide = gsap.timeline({
      defaults:{duration:still.matches ? 0 : 1.15,ease:'power3.inOut'},
      onComplete:() => { old.hidden = true; }
    });
    slide.to(old,{xPercent:-100*direction},0)
         .fromTo(next,{xPercent:100*direction},{xPercent:0},0);
    if (next === video) {
      video.currentTime = 0;
      toggle(paused);
    } else {
      schedule();
    }
  }
  function toggle(stop) {
    paused = stop;
    if (media[index] !== video) timer.paused(paused);
    else if (paused) video.pause();
    else video.play().catch(error => {
      if (error.name === 'AbortError' || media[index] !== video || paused) return;
      change(1);
    });
  }
  video.onended = () => {
    if (media[index] === video && video.ended) change(1);
  };
  let start;
  hero.addEventListener('touchstart', e => { start = e.touches[0]; }, {passive:true});
  hero.addEventListener('touchend', e => {
    const end = e.changedTouches[0];
    const dx = start.clientX - end.clientX;
    if (Math.abs(dx) > Math.max(50, Math.abs(start.clientY-end.clientY))) change(Math.sign(dx));
  });
  function startHero() {
    if (still.matches) {
      toggle(true);
      return;
    }
    toggle(paused);
    revealTitle();
    const drift = gsap.quickTo('.scenery','y',{duration:.45,ease:'power2.out'});
    let inView = true;
    let frame = 0;
    function syncHero() {
      toggle(document.hidden || !inView || still.matches);
    }
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncHero();
    }).observe(hero);
    document.addEventListener('visibilitychange',syncHero);
    const scrollScene = () => {
      if (frame || !inView || still.matches) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (inView && !still.matches) drift(scrollY * .22);
      });
    };
    window.addEventListener('scroll',scrollScene,{passive:true});
    scrollScene();
  }

  const intro = $('#intro');
  if (reduced || location.hash) {
    startHero();
  } else {
    intro.hidden = false;
    const logo = intro.querySelector('img');
    const start = logo.getBoundingClientRect();
    const target = $('.brand img').getBoundingClientRect();
    const finish = () => {
      if (intro.hidden) return;
      intro.hidden = true;
      startHero();
    };
    introTimeline = gsap.timeline({onComplete:finish})
      .from(logo,{scale:.55,rotation:-12,opacity:0,duration:.55,ease:'back.out(1.5)'})
      .from('#intro strong',{opacity:0,y:10,duration:.45},.2)
      .from('#intro i',{scaleX:0,duration:.9,ease:'power2.inOut'},.12)
      .to('#intro strong,#intro i',{opacity:0,duration:.22},1)
      .to(logo,{
        x:target.left-start.left+(target.width-start.width)/2,
        y:target.top-start.top+(target.height-start.height)/2,
        scale:target.width/start.width,duration:.8,ease:'power3.inOut'
      },1.1)
      .to(intro,{opacity:0,duration:.38},1.54);
    setTimeout(() => { if (!intro.hidden) introTimeline.progress(1); },3000);
  }
}

if (hero && window.gsap && window.ScrambleTextPlugin && window.SplitText) {
  gsap.registerPlugin(SplitText,ScrambleTextPlugin);
  const seen = new WeakSet();
  const motion = gsap.matchMedia();
  motion.add('(prefers-reduced-motion: no-preference)',()=>{
    const running = new Set();
    const observer = new IntersectionObserver(entries=>{
      for (const entry of entries) {
        const heading = entry.target;
        if (!entry.isIntersecting || seen.has(heading)) continue;
        observer.unobserve(heading);
        seen.add(heading);
        // Keep line breaks stable while letters change width.
        const split = SplitText.create(heading,{type:'words,chars',tag:'span'});
        const widths = split.chars.map(c=>c.getBoundingClientRect().width);
        const labels = split.chars.map(c=>c.textContent);
        split.chars.forEach((c,i)=>{ c.style.width = widths[i]+'px'; });
        const tween = gsap.to(split.chars,{
          duration:.32,stagger:{amount:.32},ease:'none',
          scrambleText:{text:i=>labels[i],chars:'ABDEKLMNPRST',speed:.65},
          onComplete:()=>{ split.revert(); running.delete(tween); }
        });
        running.add(tween);
      }
    },{threshold:.25});
    document.querySelectorAll('.home main section > h2').forEach(h=>observer.observe(h));
    return ()=>{
      observer.disconnect();
      running.forEach(t=>t.progress(1));
    };
  });
}

// GSAP reveals each visible row once. Motion handles only the illustration.
if (hero && window.gsap && window.Motion) {
  const cards = [...document.querySelectorAll('.course, .enroll-actions .btn')];
  const revealed = new WeakSet();
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)',()=>{
    const events = new AbortController();
    const listeners = {signal:events.signal};
    const observer = new IntersectionObserver(entries=>{
      const visible = entries.filter(entry=>entry.isIntersecting).map(entry=>entry.target);
      if (!visible.length) return;
      visible.forEach(card=>{
        observer.unobserve(card);
        revealed.add(card);
      });
      gsap.from(visible,{opacity:0,y:16,duration:.6,stagger:.065,ease:'power3.out',clearProps:'opacity,transform'});
    },{threshold:.12});
    const animations = new Map();
    const targets = [...document.querySelectorAll('.course, .enroll-actions')];
    targets.forEach(target=>{ if (!revealed.has(target)) observer.observe(target); });
    for (const card of cards) {
      const art = card.querySelector('svg, span') || card;
      let hovered = false, pressed = false;
      function update() {
        const active = hovered || card.matches(':focus-visible');
        const lift = art === card ? 'translateY(-2px) scale(1.015)' :
          art.tagName === 'SPAN' ? 'translate(3px,-3px)' : 'translateY(-5px) scale(1.06)';
        animations.get(art)?.stop();
        animations.set(art,Motion.animate(art,{
          transform:pressed ? 'translateY(0px) scale(0.96)' : active
            ? lift : 'translateY(0px) scale(1)'
        },{duration:pressed ? .12 : .38,ease:[.22,.8,.28,1]}));
      }
      card.addEventListener('pointerenter',e=>{hovered=e.pointerType==='mouse';update()},listeners);
      card.addEventListener('pointerleave',()=>{hovered=pressed=false;update()},listeners);
      card.addEventListener('pointerdown',()=>{pressed=true;update()},listeners);
      for (const name of ['pointerup','pointercancel','focus','blur'])
        card.addEventListener(name,()=>{pressed=false;update()},listeners);
    }
    return ()=>{
      events.abort();
      observer.disconnect();
      gsap.killTweensOf(targets);
      gsap.set(targets,{clearProps:'opacity,transform'});
      animations.forEach((animation,art)=>{animation.cancel();art.style.removeProperty('transform')});
    };
  });
}

function setupHelp(dock) {
  const toggle = dock.querySelector('.help-chat');
  const panel = dock.querySelector('#help-panel');
  const move = dock.querySelector('.help-move');
  let left = false, drag = null, moved = false;

  function show(open) {
    panel.inert = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Tutup bantuan' : 'Bantuan WhatsApp');
  }
  function travel() {
    return dock.clientWidth - 2 * toggle.offsetLeft - toggle.offsetWidth;
  }
  function snap(toLeft) {
    left = toLeft;
    dock.classList.toggle('on-left', left);
    dock.classList.remove('dragging');
    toggle.style.setProperty('--offset', (left ? 0 : travel()) + 'px');
    move.textContent = left ? 'Pindahkan ke kanan' : 'Pindahkan ke kiri';
    drag = null;
  }
  toggle.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    moved = false;
    drag = {id:e.pointerId, start:e.clientX, x:toggle.getBoundingClientRect().left - toggle.offsetLeft, max:travel()};
    toggle.setPointerCapture(e.pointerId);
  });
  toggle.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const delta = e.clientX - drag.start;
    if (!moved) {
      if (Math.abs(delta) < 6) return;
      moved = true;
      show(false);
      dock.classList.add('dragging');
    }
    drag.offset = Math.max(0, Math.min(drag.max, drag.x + delta));
    toggle.style.setProperty('--offset', drag.offset + 'px');
  });
  toggle.addEventListener('pointerup', e => {
    if (drag?.id !== e.pointerId) return;
    snap(moved ? drag.offset < drag.max / 2 : left);
    if (!moved && e.pointerType === "touch") show(panel.inert);
  });
  toggle.addEventListener('lostpointercapture', e => {
    if (drag?.id === e.pointerId) snap(left);
  });
  toggle.addEventListener('click', e => {
    if (e.detail && (moved || e.pointerType === "touch" || e.sourceCapabilities?.firesTouchEvents)) return;
    show(panel.inert);
  });
  move.addEventListener('click', () => {
    show(false);
    snap(!left);
    toggle.focus({preventScroll:true});
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.inert) {
      show(false);
      toggle.focus({preventScroll:true});
    }
  });
  for (const event of ['pointerdown','focusin']) {
    document.addEventListener(event, e => {
      if (!panel.inert && !dock.contains(e.target)) show(false);
    });
  }
  window.addEventListener('resize', () => snap(left));

  snap(false);
}
document.querySelectorAll('.help-dock').forEach(setupHelp);

// Maps can retain its previous canvas size after a viewport resize.
const mapFrame = document.querySelector('.school-map iframe');
if (mapFrame && window.ResizeObserver) {
  let renderedWidth = 0;
  let resizeTimer;
  mapFrame.addEventListener('load', () => {
    renderedWidth = mapFrame.clientWidth;
  });
  new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!renderedWidth || !mapFrame.clientWidth || renderedWidth === mapFrame.clientWidth) return;
      renderedWidth = 0;
      mapFrame.src = mapFrame.src;
    }, 400);
  }).observe(mapFrame);
}

const profileRibbon = document.querySelector('.profile-ribbon');
if (profileRibbon) profileRibbon.append(profileRibbon.firstElementChild.cloneNode(true));
if (document.querySelector('.history') && window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  // ScrollTrigger needs instant scroll restoration while measuring deep links.
  const root = document.documentElement;
  const scrollBehavior = root.style.scrollBehavior;
  ScrollTrigger.addEventListener('refreshInit', () => { root.style.scrollBehavior = 'auto'; });
  ScrollTrigger.addEventListener('refresh', () => { root.style.scrollBehavior = scrollBehavior; });
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    document.querySelectorAll('.school-story > :not(.history)').forEach(tile => {
      gsap.from(tile, {
        opacity:0, y:16, duration:.6, ease:'power2.out',
        scrollTrigger:{trigger:tile, start:'top 94%', once:true}
      });
    });
    const events = document.querySelector('.history ol');
    if (!events) return;

    // One playhead keeps the milestones in order even during a fast swipe.
    const items = Array.from(events.children);
    const story = gsap.timeline({paused: true});
    const stops = [0];
    gsap.set(events, {'--progress': 0});
    items.forEach((item, i) => {
      const start = story.duration();
      const year = item.querySelector('time');
      const duration = year ? 1.5 : 1;
      story.from(item, {opacity: 0, duration: .7, ease: 'power1.out'}, start)
        .from(item.children, {y: 8, duration: .75, ease: 'power2.out'}, start)
        .to(events, {
          '--progress': () => items[i+1]
            ? (items[i+1].offsetTop - items[0].offsetTop) / (events.offsetHeight - 28)
            : 1,
          duration, ease: 'power1.inOut'
        }, start);
      stops.push(story.duration());
    });

    // A year can enter the viewport after its timeline stage has finished.
    const counters = new Map();
    const yearObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const counter = counters.get(entry.target);
        counter.visible = entry.intersectionRatio >= .5;
      }
      syncYears();
    }, {threshold: .5});
    for (const year of events.querySelectorAll('time')) {
      const target = Number(year.dateTime);
      const value = {year: target - 16};
      const display = year.firstElementChild;
      const tween = gsap.to(value, {
        year: target, paused: true, duration: 1.6, ease: 'power1.inOut',
        onUpdate: () => { display.textContent = Math.round(value.year); }
      });
      counters.set(year, {tween, visible: false, active: false, target});
      yearObserver.observe(year);
    }
    function syncYears() {
      for (const [year, counter] of counters) {
        const active = counter.visible && gsap.getProperty(year.parentElement, 'opacity') > .2;
        if (active === counter.active) continue;
        counter.active = active;
        if (active) counter.tween.restart();
        else counter.tween.progress(1).pause();
      }
    }
    story.eventCallback('onUpdate', syncYears);

    let playback;
    function moveTo(stage) {
      playback?.kill();
      const distance = stops[stage] - story.time();
      if (Math.abs(distance) < .01) return story.time(stops[stage]);
      playback = story.tweenTo(stops[stage], {
        duration: Math.abs(distance) / (distance < 0 ? 1.8 : 1),
        ease: 'none'
      });
    }
    let currentStage = -1;
    function updateStory() {
      const top = events.getBoundingClientRect().top;
      const stage = items.filter(item => top + item.offsetTop <= innerHeight * .74).length;
      if (stage === currentStage) return;
      currentStage = stage;
      if (top > innerHeight || top + events.offsetHeight < 0) {
        playback?.kill();
        story.time(stops[stage]);
      } else {
        moveTo(stage);
      }
    }
    ScrollTrigger.create({
      trigger: events, start: 'top bottom', end: 'bottom top',
      onUpdate: updateStory, onRefresh: updateStory
    });
    updateStory();
    return () => {
      playback?.kill();
      yearObserver.disconnect();
      for (const [year, counter] of counters) year.firstElementChild.textContent = counter.target;
    };
  });
}

if (document.querySelector("#fasilitas .spaces") && location.hash === '#fasilitas') {
  window.addEventListener('pageshow', event => {
    if (event.persisted) return;
    requestAnimationFrame(() => {
      if (location.hash === '#fasilitas') {
        document.getElementById('fasilitas').scrollIntoView({behavior: 'instant'});
      }
    });
  }, {once: true});
}
for (const spaces of document.querySelectorAll('.spaces')) {
  const spacesTrack = spaces.querySelector('.spaces-track');
  const spacesBar = spaces.nextElementSibling?.querySelector('i');
  if (!(spacesTrack?.childElementCount > 1) || !spacesBar) continue;
  const panel = spaces.closest('.activity');
  const link = panel?.querySelector('.story-link');
  const write = panel && activityWriter(panel, link);
  if (write) {
    write(spacesTrack.firstElementChild, false);
    spaces.addEventListener('scroll', () => {
      if (spaces.classList.contains('is-playing')) return;
      const left = spaces.getBoundingClientRect().left;
      const current = [...spacesTrack.children].find(slide =>
        Math.abs(slide.getBoundingClientRect().left - left) <= spaces.clientWidth / 2);
      if (current) write(current, false);
    });
  }
  if (!window.gsap) continue;
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const slides = [...spacesTrack.children];
    const count = slides.length;
    const copy = slide => {
      const clone = slide.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      return clone;
    };
    const before = copy(slides[count - 1]);
    const after = copy(slides[0]);
    spaces.scrollLeft = 0;
    spaces.classList.add('is-playing');
    spacesTrack.prepend(before);
    spacesTrack.append(after);
    let index = 1, visible = false, hovering = false, movement, drag;
    const step = () => slides[0].getBoundingClientRect().left - before.getBoundingClientRect().left;
    const wrap = gsap.utils.wrap(1, count + 1);
    function align() {
      index = wrap(index);
      if (write && visible) write(slides[index - 1], true);
      gsap.set(spacesTrack, {x: -index * step()});
    }
    align();

    function goTo(next, duration = .85, manual = false) {
      timer.pause();
      movement?.kill();
      index = gsap.utils.clamp(0, count + 1, next);
      movement = gsap.timeline({
        defaults: {duration, ease: manual ? 'power2.out' : 'power2.inOut'},
        onComplete() {
          // Swap the edge copy for its original at the same visible position.
          align();
          timer.pause(0);
          gsap.set(spacesBar, {scaleX: 0, transformOrigin: 'left center'});
          movement = null;
          sync();
        }
      });
      movement.to(spacesTrack, {x: -index * step()}, 0);
      movement.to(spacesBar, {scaleX: manual ? 1 : 0}, 0);
    }

    const timer = gsap.fromTo(spacesBar, {scaleX: 0}, {
      scaleX: 1, duration: 5, ease: 'none', paused: true,
      onComplete: () => goTo(index + 1)
    });
    let linkHovered = false;
    const sync = () => timer.paused(document.hidden || !visible || hovering || !!drag || !!movement || (link && (linkHovered || link.matches(':focus-visible'))) || spaces.matches(':focus-visible'));
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && write) write(slides[wrap(index) - 1], true, true);
      sync();
    });
    observer.observe(spaces);
    document.addEventListener('visibilitychange',sync);
    const resize = new ResizeObserver(() => {
      drag = null;
      movement?.kill();
      align();
      timer.pause(0);
      gsap.set(spacesBar, {scaleX: 0, transformOrigin: 'left center'});
      movement = null;
      sync();
    });
    resize.observe(spaces);
    const controls = new AbortController();
    const options = {signal: controls.signal};
    spaces.addEventListener('pointerenter', e => {
      hovering = e.pointerType === 'mouse';
      sync();
    }, options);
    spaces.addEventListener('pointerleave', () => { hovering = false; sync(); }, options);
    spaces.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0 || drag) return;
      movement?.kill();
      movement = null;
      timer.pause();
      spaces.setPointerCapture(e.pointerId);
      drag = {
        id: e.pointerId, start: e.clientX, x: gsap.getProperty(spacesTrack, 'x'),
        step: step()
      };
    }, options);
    spaces.addEventListener('pointermove', e => {
      if (drag?.id !== e.pointerId) return;
      const delta = e.clientX - drag.start;
      const x = drag.x + delta;
      gsap.set(spacesBar, {
        transformOrigin: delta < 0 ? 'right center' : 'left center',
        scaleX: Math.min(1, Math.abs(delta) / drag.step)
      });
      gsap.set(spacesTrack, {x: gsap.utils.clamp(-(count + 1) * drag.step, 0, x)});
    }, options);
    function finishDrag(e) {
      if (drag?.id !== e.pointerId) return;
      const delta = e.clientX - drag.start;
      const swipe = e.type === 'pointerup' && Math.abs(delta) > 24;
      const position = -drag.x / drag.step;
      const next = swipe ? (delta < 0 ? Math.floor(position + .001) + 1 : Math.ceil(position - .001) - 1) : Math.round(position);
      drag = null;
      hovering = false;
      goTo(next, .5, swipe);
    }
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      spaces.addEventListener(event, finishDrag, options);
    }
    for (const event of ['pointerenter','pointerleave','focus','blur']) {
      link?.addEventListener(event, e => {
        if (e.pointerType === 'mouse') linkHovered = event === 'pointerenter';
        sync();
      }, options);
    }
    spaces.addEventListener('focus', sync, options);
    spaces.addEventListener('blur', sync, options);
    spaces.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      sync();
      goTo(index + (e.key === 'ArrowRight' ? 1 : -1));
    }, options);
    return () => {
      controls.abort();
      observer.disconnect();
      resize.disconnect();
      movement?.kill();
      before.remove();
      after.remove();
      spacesTrack.style.removeProperty('transform');
      spaces.classList.remove('is-playing');
      if (write) write(slides[0], false, true);
    };
  });
}

function activityWriter(panel, link) {
  const firstUrl = link?.href;
  let current, typing;
  const fields = [...panel.querySelectorAll('h2,p')];
  const original = fields.map(node => node.textContent);
  const spans = fields.map(node => {
    const span = document.createElement('span');
    span.setAttribute('aria-hidden','true');
    node.replaceChildren(span);
    return span;
  });
  return function write(slide, animate, replay = false) {
    if (slide === current && !replay) return;
    current = slide;
    typing?.kill();
    const data = slide.dataset;
    if (link) link.href = data.url || firstUrl;
    if (animate) typing = gsap.timeline();
    [data.title || original[0], data.copy || original[1]].forEach((text,i) => {
      const span = spans[i];
      fields[i].dataset.full = text;
      fields[i].setAttribute('aria-label',text);
      span.classList.remove('typing');
      span.textContent = animate ? '' : text;
      if (!animate) return;
      const cursor = {n:0};
      typing.to(cursor, {
        n:text.length, duration:text.length * (i ? .024 : .045), ease:'none',
        onStart: () => span.classList.add('typing'),
        onUpdate: () => { span.textContent = text.slice(0,Math.floor(cursor.n)); },
        onComplete: () => span.classList.remove('typing')
      });
    });
  };
}

if (document.body.classList.contains('home') && window.Lenis && window.gsap && window.ScrollTrigger) {
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const lenis = new Lenis({lerp: .12, allowNestedScroll: true});
    const tick = seconds => lenis.raf(seconds * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  });
}

document.getElementById('pg')?.addEventListener('click', () => document.getElementById('pg-info').showModal());
