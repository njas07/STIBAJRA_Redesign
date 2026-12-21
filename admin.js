const get = selector => document.querySelector(selector)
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
let data,historyMode=false,selected,timer
const modal=$('dialog')
function notify(message){
  $('#status').textContent=message
  clearTimeout(timer)
  timer=setTimeout(()=>$('#status').textContent='',4000)
}
let lastUpdate=0
async function api(action,fields={}){
  if(!portalReady&&!preview){location.replace('login.html');return}
  try{
    const response=await portalResponse(action,fields)
    if([401,403,419].includes(response.status)||response.ok&&action==='logout'){location.replace('login.html');return}
    if(!response.ok){
      notify(response.status===409?(action==='create'?'Nama pengguna sudah dipakai.':'Blokir sudah berakhir.'):response.status===422?'Periksa nama pengguna dan panjang sandi.':'Permintaan ditolak.')
      return
    }
    const next=await response.json()
    if(action==='list'&&data&&!$('main').hidden&&JSON.stringify(data)===JSON.stringify(next)&&!data.blocks.some(x=>!x.released&&x.untilTime&&x.untilTime<=Date.now()&&x.untilTime>lastUpdate))return true
    lastUpdate=Date.now()
    data=next
    render()
    return true
  }catch{notify('Server lokal tidak tersedia.')}
}
function element(tag,text){
  const el=document.createElement(tag)
  el.textContent=text
  return el
}
function date(time){
  return new Date(time).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Makassar'})+' WITA'
}
function render(){
  if(!data)return
  if(preview)$('#ip p').textContent='Simulasi di tab ini. Tidak ada perubahan pada database sekolah.'
  const accounts=!!data.admins&&location.hash==='#akun'
  $('main').hidden=false
  $('.identity').textContent=data.user.name+' · '+data.user.role
  $('#akun').hidden=!accounts
  if(preview&&accounts){
    $('#akun p').textContent='Simulasi pembuatan akun. Nama hanya tersimpan di tab ini dan tidak bisa digunakan untuk masuk.'
    const password=$('#akun input[type=password]')
    password.disabled=true
    password.closest('label').hidden=true
  }
  const agenda=location.hash==='#agenda'
  const news=!accounts&&!agenda&&location.hash!=='#ip'
  $('#agenda').hidden=!agenda
  if(agenda)renderAgenda()
  $('#ip').hidden=accounts||news||agenda
  $('#news').hidden=!news
  if(news)renderNews()
  $('a[href="#akun"]').hidden=!data.admins
  document.querySelectorAll('nav a').forEach(a=>a.toggleAttribute('aria-current',a.hash===(accounts?'#akun':agenda?'#agenda':news?'#news':'#ip')))
  if(news||agenda)return
  $('#users').replaceChildren()
  for(const user of data.admins||[]){
    const line=element('div','')
    line.className='person'
    line.append(element('b',user.name),element('small',user.role))
    $('#users').append(line)
  }
  if(accounts)return
  const rows=$('#rows')
  rows.replaceChildren()
  let count=0
  for(const item of data.blocks){
    const ended=!!item.released||!!item.untilTime&&item.untilTime<=Date.now()
    if(!ended)count++
    if(ended!==historyMode)continue
    const row=element('article',''),info=element('div',''),period=element('div','')
    info.append(element('b',item.ip),element('p',item.reason))
    period.append(element('small','Sejak '+date(item.started)),element('small',item.released?'Dibuka oleh '+item.actor+' · '+date(item.released):item.untilTime?(ended?'Berakhir ':'Hingga ')+date(item.untilTime):'Hingga dibuka manual'))
    row.append(info,period)
    if(!ended){
      const button=element('button','Buka blokir')
      button.onclick=()=>{
        selected=item.ip
        $('dialog p').textContent='IP '+selected+' akan dipindahkan ke riwayat blokir.'
        modal.showModal()
      }
      row.append(button)
    }
    rows.append(row)
  }
  if(!rows.children.length)rows.append(element('p',historyMode?'Belum ada riwayat.':'Tidak ada IP yang diblokir.'))
  $('#active').textContent='Aktif ('+count+')'
  $('#active').setAttribute('aria-pressed',!historyMode)
  $('#history').setAttribute('aria-pressed',historyMode)
}
$('#cancel').onclick=()=>modal.close()
$('#confirm').onclick=async()=>{
  modal.close()
  if(await api('release',{ip:selected}))notify('Blokir '+selected+' dibuka.')
}
$('#exit').onclick=()=>api('logout')
$('#active').onclick=()=>{historyMode=false;render()}
$('#history').onclick=()=>{historyMode=true;render()}
$('form').onsubmit=async e=>{
  e.preventDefault()
  const form=e.target
  if(await api('create',{name:form.elements.username.value,password:preview?undefined:form.elements.password.value})){
    form.reset()
    notify(preview?'Nama ditambahkan ke simulasi.':'Akun admin berhasil dibuat.')
  }
}
addEventListener('hashchange',render)
addEventListener('pageshow',()=>api('list'))
addEventListener('pagehide',()=>$('main').hidden=true)
if(!preview){
  let polling=false
  async function refresh(){
    if(document.hidden||polling||document.querySelector('dialog[open]:not(#readers)'))return
    polling=true
    try{await api('list')}finally{polling=false}
  }
  document.addEventListener('visibilitychange',refresh)
  setInterval(refresh,10000)
}

const editor=$('#publisher'), postForm=editor.querySelector('form'), readers=$('#readers')
let editing,reportId
function editPost(item){
  editing=item
  postForm.reset()
  for(const field of postForm.elements)if(field.name&&item)field.value=item[field.name]
  $('#compose-title').textContent=item?'Edit pengumuman':'Pengumuman baru'
  postForm.querySelector('.gold').textContent=item?'Simpan perubahan':'Terbitkan'
  postForm.querySelector('[role=alert]').textContent=item?'Perubahan akan meminta siswa membaca ulang.':''
  editor.showModal()
}
$('#newPost').onclick=()=>editPost(null)
$('#dismiss').onclick=()=>editor.close()
postForm.onsubmit=async e=>{
  e.preventDefault()
  const item=Object.fromEntries(new FormData(postForm))
  const alert=postForm.querySelector('[role=alert]')
  if(item.start>=item.end){alert.textContent='Waktu selesai harus setelah waktu mulai.';return}
  const button=postForm.querySelector('.gold')
  button.disabled=true
  try{
    await requestPortal('news-save',{item,id:editing?.id,revision:editing?.revision})
    editor.close()
    await api('list')
    notify('Pengumuman tersimpan.')
  }catch(error){
    alert.textContent=error.message==='409'?'Versi sudah berubah. Buka ulang pengumuman.':'Gagal menyimpan. Periksa isian dan sesi login.'
  }finally{button.disabled=false}
}
function report(item){
  if(!item)return readers.close()
  reportId=item.id
  readers.querySelector('h2').textContent=item.headline
  const list=readers.querySelector('div')
  list.replaceChildren()
  if(!item.logs.length)list.append(element('p','Belum ada siswa yang membuka versi ini.'))
  for(const log of item.logs){
    const name={'demo-01':'Adi Pratama · X PPLG','demo-02':'Siswa Demo 2 · XI DKV'}[log.student]||log.student
    const row=element('article',''),info=element('div','')
    info.append(element('b',name),element('small','Dibuka '+date(log.opened)),element('p',log.confirmed?'Dibaca penuh '+date(log.confirmed):'Belum dikonfirmasi'))
    row.append(info)
    list.append(row)
  }
  if(!readers.open)readers.showModal()
}
function renderNews(){
  const list=$('#posts')
  if(readers.open)report(data.news.find(x=>x.id===reportId))
  const term=$('#searchNews').value.trim().toLowerCase()
  const key=term+JSON.stringify(data.news)
  if(list.snapshot===key)return
  list.snapshot=key
  list.replaceChildren()
  $('#searchNews').hidden=!data.news.length
  if(!data.news.length)list.append(element('p','Belum ada pengumuman. Pilih “Buat pengumuman” untuk menerbitkan informasi pertama.'))
  const matches=data.news.filter(x=>[x.headline,x.topic,x.teacher].some(v=>v?.toLowerCase().includes(term)))
  if(!matches.length&&data.news.length)list.append(element('p','Tidak ditemukan. Coba judul atau kategori lain.'))
  for(const item of matches){
    const row=element('article',''),info=element('div',''),actions=element('div','')
    info.append(element('small',item.topic+' · '+item.date+' · '+item.start+'–'+item.end+' WITA'),element('b',item.headline),element('small','Admin '+item.admin+' · '+item.logs.length+' membuka · '+item.logs.filter(x=>x.confirmed).length+' membaca penuh'))
    actions.className='actions'
    const view=element('button','Pembaca'),edit=element('button','Edit'),remove=element('button','Hapus')
    view.onclick=()=>report(item)
    edit.onclick=()=>editPost(item)
    remove.onclick=async()=>{
      if(!confirm('Hapus “'+item.headline+'” beserta riwayat bacanya?'))return
      try{
        await requestPortal('news-delete',{id:item.id,revision:item.revision})
        await api('list')
        notify('Pengumuman dihapus.')
      }catch{notify('Gagal menghapus. Periksa versi terbaru.')}
    }
    actions.append(view,edit,remove)
    row.append(info,actions)
    list.append(row)
  }
}

$('#searchNews').oninput=renderNews
const agendaBox=$('#event-box')
const agendaForm=agendaBox.querySelector('form')
let chosenEvent
function editAgenda(item){
  chosenEvent=item
  agendaForm.reset()
  $('#edit-heading').textContent=item?'Edit agenda':'Tambah agenda'
  agendaBox.querySelector('[role=alert]').textContent=''
  const defaults={date:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Makassar'}).format(new Date()),start:'08:00',color:'#5689e8'}
  for(const field of agendaForm.elements){
    if(field.name)field.value=(item||defaults)[field.name]??field.value
  }
  agendaBox.showModal()
}
$('#addAgenda').onclick=()=>editAgenda(null)
$('#cancel-edit').onclick=()=>agendaBox.close()
agendaForm.onsubmit=async event=>{
  event.preventDefault()
  const item=Object.fromEntries(new FormData(agendaForm))
  const alert=agendaBox.querySelector('[role=alert]')
  if(item.end&&item.end<=item.start){alert.textContent='Jam selesai harus setelah jam mulai.';return}
  const button=agendaBox.querySelector('.gold')
  button.disabled=true
  try{
    await requestPortal('event-save',{item,id:chosenEvent?.id,revision:chosenEvent?.revision})
    agendaBox.close()
    if(await api('list'))notify('Agenda tersimpan.')
  }catch(error){
    alert.textContent=error.message==='409'?'Agenda sudah berubah. Buka ulang agenda.':'Periksa isian dan koneksi lalu coba lagi.'
  }finally{button.disabled=false}
}
function renderAgenda(){
  const list=$('#events')
  list.replaceChildren()
  if(!data.events?.length)list.append(element('p','Belum ada agenda. Tambahkan kegiatan untuk kalender siswa.'))
  for(const item of data.events||[]){
    const row=element('article',''),info=element('div',''),actions=element('div','')
    const day=new Date(item.date+'T12:00:00Z').toLocaleDateString('id-ID',{dateStyle:'long',timeZone:'UTC'})
    const category=element('small',item.kind==='bali'?'Kalender Bali':'Akademik')
    category.style.setProperty('--event-color',item.color)
    info.append(category,element('b',item.title),element('p',day+' · '+item.start+(item.end?'–'+item.end:'')+' WITA'+(item.place?' · '+item.place:'')))
    actions.className='actions'
    const edit=element('button','Edit'),remove=element('button','Hapus')
    edit.onclick=()=>editAgenda(item)
    remove.onclick=async()=>{
      if(!confirm('Hapus agenda “'+item.title+'” dari kalender siswa?'))return
      try{
        await requestPortal('event-delete',{id:item.id,revision:item.revision})
        await api('list')
        notify('Agenda dihapus.')
      }catch{notify('Agenda gagal dihapus. Periksa versi terbaru.')}
    }
    actions.append(edit,remove)
    row.append(info,actions)
    list.append(row)
  }
}
