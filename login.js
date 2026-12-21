const get = selector => document.querySelector(selector)
const auth = get('#auth'), card = get('#card'), brand = get('#brand')
const from = new URLSearchParams(location.search).get('from')
const back = ['pengumuman','kalender'].includes(from) ? from+'.html' : 'index.html'
get('.close').href = back
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const $ = selector => document.querySelector(selector);
const theme = $('#theme');
function switchTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  get('#slot img').src = dark ? 'assets/login-white.png' : 'assets/login-color.png'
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
  if (!reduced.matches) theme.style.setProperty('--stretch',1+Math.min(.16,speed*.13));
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


async function dock(animate) {
  const logo = get('.logo')
  const slot = get('#slot')
  if (animate && !reduced.matches) {
    // Keep the moving logo above both fading layers until it meets the static copy.
    const start = logo.getBoundingClientRect()
    const end = slot.querySelector('img').getBoundingClientRect()
    brand.classList.add('flying')
    const flight = logo.animate([
      {transform:'none'},
      {transform:'translate('+(end.left-start.left)+'px,'+(end.top-start.top)+'px) scale('+end.width/start.width+')'}
    ], {duration:1000,easing:'cubic-bezier(.45,0,.16,1)',fill:'forwards'})
    await flight.finished
  }
  slot.style.visibility = 'visible'
  brand.hidden = true
  auth.inert = false
}
function reveal(animate) {
  get('#loader').classList.add('clear')
  auth.classList.add('show','docked')
  dock(animate)
  if (animate && !reduced.matches) get('.form.login').animate([{opacity:0,transform:'translateY(64px)'},{opacity:1,transform:'none'}],{duration:700,easing:'ease-out'})
}
if (reduced.matches) reveal(false)
else {
  get('#loader').classList.add('on')
  brand.classList.add('visible','run')
  setTimeout(()=>brand.classList.add('fill'),1300)
  setTimeout(()=>brand.classList.add('text'),2200)
  setTimeout(()=>reveal(true),3300)
}
function setPasswordVisibility(button, visible) {
  const input = document.getElementById(button.getAttribute('aria-controls'))
  input.type = visible ? 'text' : 'password'
  button.setAttribute('aria-label', visible ? 'Sembunyikan sandi' : 'Tampilkan sandi')
}

for (const button of document.querySelectorAll('.reveal')) {
  button.onclick = () => setPasswordVisibility(button, button.previousElementSibling.type === 'password')
  button.form.addEventListener('reset', () => setPasswordVisibility(button, false))
}

const nisn = get('#nisn')
nisn.oninput = () => nisn.setCustomValidity(nisn.validity.patternMismatch ? 'Masukkan 10 digit angka sesuai kartu pelajar.' : '')

// Move each group past its own edge, including the mirrored mobile header.
async function slideContent(entering) {
  if (reduced.matches) return
  const form = get('.form.' + card.dataset.mode)
  const bounds = card.getBoundingClientRect()
  const animations = [get('#slot'), get('#welcomeText'), ...form.children].map((element, i) => {
    const rect = element.getBoundingClientRect()
    const left = i < 2 ? rect.left + rect.width / 2 < bounds.left + bounds.width / 2 : form.classList.contains('login')
    const offset = left ? bounds.left - rect.right - 8 : bounds.right - rect.left + 8
    const outside = { transform: 'translateX(' + offset + 'px)', opacity: 0 }
    const inside = { transform: 'translateX(0)', opacity: 1 }
    return element.animate(entering ? [outside, inside] : [inside, outside], {
      delay: (entering ? 220 : 0) + Math.max(0, i - 2) * 18,
      duration: entering ? 510 : 300, fill: 'both',
      easing: entering ? 'cubic-bezier(.16,1,.3,1)' : 'cubic-bezier(.45,0,.85,.5)'
    })
  })
  await Promise.all(animations.map(animation => animation.finished))
  animations.forEach(animation => animation.cancel())
}

async function switchMode(mode) {
  if (card.inert || mode === card.dataset.mode) return
  setPasswordVisibility(get('.form:not([inert]) .reveal'), false)
  card.inert = true
  try {
    await slideContent(false)
    card.dataset.mode = mode
    get('#welcomeText').innerHTML = mode === 'login' ? 'Selamat<br>datang' : 'Halo!'
    for (const form of card.querySelectorAll('form')) form.inert = !form.classList.contains(mode)
    await slideContent(true)
  } finally {
    card.inert = false
  }
  const heading = get('.form.' + mode + ' h2')
  heading.tabIndex = -1
  heading.focus({preventScroll:true})
}
document.querySelectorAll('[data-switch]').forEach(btn => btn.onclick = () => switchMode(btn.dataset.switch))
async function submitAccess(event,action,fields,note){
  event.preventDefault()
  const form=event.target, button=form.querySelector('.btn')
  button.disabled=true
  try{
    await requestPortal(action,fields)
    form.reset()
    get('#account').value=fields.nisn
    get('#login-password').value=''
    return true
  }catch(error){
    note.textContent=error.message==='429'?'Tunggu satu menit sebelum mencoba lagi.':error.message==='409'?'Akun sudah ada. Hubungi sekolah.':'Periksa NISN, kode, dan sandi atau minta kode baru.'
    return false
  }finally{button.disabled=false}
}
get('.register').onsubmit=async event=>{
  const ok=await submitAccess(event,'register',{nisn:nisn.value,code:get('#activation').value.trim(),email:get('#email').value,password:get('#register-password').value},get('.register small'))
  if(ok){
    get('.login small').textContent='Akun aktif. Masuk dengan NISN dan sandimu.'
    switchMode('login')
  }
}
if(preview){
  const form=get('.login')
  form.querySelector('h2').textContent='Portal sekolah'
  form.querySelector('small').textContent='Pratinjau menggunakan data contoh di tab ini.'
  for(const field of form.querySelectorAll('.entry,.forgot,.switch')){
    field.hidden=true
    field.style.display='none'
    field.querySelectorAll('input').forEach(input=>input.disabled=true)
  }
  const button=form.querySelector('.btn')
  button.textContent='Coba dashboard admin'
  const local=document.createElement('a')
  local.href=localPortal+'/login.html?from=index'
  local.textContent='Masuk lewat XAMPP'
  local.className='local-login'
  form.append(local)
  const hint=document.createElement('small')
  hint.textContent='Jalankan MySQL dan Mulai-Admin.cmd di komputer ini.'
  form.append(hint)
}
get('.login').onsubmit = async event => {
  event.preventDefault()
  if(preview)return location.assign('admin.html')
  const name=get('#account').value.trim()
  const note=get('.login small')
  if(!portalReady){
    note.textContent='Server sekolah belum terhubung.'
    return
  }
  const submit=get('.login .btn')
  submit.disabled=true
  try{
    const user=await requestPortal('login',{name,password:get('#login-password').value})
    sessionStorage.removeItem('stibajra.demo.student')
    if(['Guru Piket','Waka Kesiswaan'].includes(user.role))return location.replace('kesiswaan.html#izin')
    if(user.role!=='Siswa')return location.replace('admin.html')
    sessionStorage.setItem('stibajra.demo.student',user.name)
    location.replace(from==='pengumuman'?back:'kesiswaan.html#izin')
  }catch(error){
    note.textContent=error.message==='429'?'Akses dibatasi sementara. Coba lagi nanti.':'Gagal masuk. Periksa akun dan koneksi.'
  }finally{submit.disabled=false}
}
const recovery = get('#recovery')
get('.login .forgot').onclick=()=>{
  setPasswordVisibility(get('.login .reveal'),false)
  get('#recovery-title').textContent='Atur ulang sandi'
  get('#instructions').textContent='Tunjukkan kartu pelajar kepada Super Admin untuk meminta kode reset.'
  get('#new-password').hidden=get('#instructions').hidden=false
  get('#complete').hidden=true
  recovery.showModal()
}
const repeatSecret = get('#repeat-secret')
get('#new-password').oninput = () => {
  repeatSecret.setCustomValidity(repeatSecret.value === get('#new-secret').value ? '' : 'Kedua sandi harus sama.')
}
get('#new-password').onsubmit=async event=>{
  const ok=await submitAccess(event,'reset',{nisn:get('#reset-id').value,code:get('#reset-code').value.trim(),password:get('#new-secret').value},get('#instructions'))
  if(ok){
    get('#new-password').hidden=get('#instructions').hidden=true
    get('#complete').hidden=false
  }
}
get('.return-login').onclick = () => recovery.close()
recovery.onclose = () => {
  recovery.querySelectorAll('.reveal').forEach(btn=>setPasswordVisibility(btn,false))
  recovery.querySelectorAll('form').forEach(form => form.reset())
  repeatSecret.setCustomValidity('')
}
