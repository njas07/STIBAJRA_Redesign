const dialog = $('dialog'), pad = $('canvas'), account = $('#account')
const roles = {waka:'Waka Kesiswaan',piket:'Guru Piket'}
const date = ms => new Date(Number(ms)).toLocaleString('id-ID',{timeZone:'Asia/Makassar',dateStyle:'medium',timeStyle:'short'})+' WITA'
const api = (op,fields={}) => requestPortal('office',{op,...fields})
let student, admin, slot, page=1, timer, activeId, ink=[], pointer, currentNisn
function notify(message){
  clearTimeout(timer)
  $('#status').textContent=message
  timer=setTimeout(()=>$('#status').textContent='',5000)
}
async function run(button,work){
  if(button?.disabled)return
  if(button)button.disabled=true
  try{await work()}catch(error){
    if(['401','419'].includes(error.message))return location.replace('login.html')
    const message=({403:'Akses tidak diizinkan.',404:'NISN belum terdaftar.',409:'Data sudah ada atau status berubah. Periksa kembali.',422:'Periksa isian, waktu, atau tanda tangan.'})[error.message] || 'Tidak dapat menghubungi server sekolah.'
    if(dialog.open)$('#feedback').textContent=message
    else notify(message)
  }finally{if(button)button.disabled=false}
}
function add(parent,tag,text){
  const el=document.createElement(tag)
  el.textContent=text
  parent.append(el)
  return el
}
function form(id,submit){
  $(id).onsubmit=e=>{
    e.preventDefault()
    const target=e.currentTarget, fields=Object.fromEntries(new FormData(target))
    run(target.querySelector('button'),()=>submit(fields,target))
  }
}
account.elements.role.onchange=()=>{
  const pupil=account.elements.role.value==='Siswa'
  const group=account.querySelector('fieldset'), name=account.elements.name
  group.hidden=group.disabled=!pupil
  name.disabled=name.parentElement.hidden=pupil
  const pw=account.elements.password
  pw.disabled=pw.parentElement.hidden=pupil
  account.querySelector('button').textContent=pupil?'Buat kode aktivasi':'Buat akun petugas'
}
form('#account',async(fields,target)=>{
  if(fields.role==='Siswa'){
    if(!confirm('Buat kode aktivasi untuk '+fields.full_name+' ('+fields.nisn+')? Kode sebelumnya akan dibatalkan.'))return
    showCode(await api('invite',fields),fields.nisn)
  }else await api('account',fields)
  target.reset()
  account.elements.role.onchange()
  if(fields.role!=='Siswa')notify('Akun berhasil dibuat.')
})
const issued=$('#issued')
issued.querySelector('button').onclick=()=>issued.close()
issued.onclose=()=>issued.querySelector('output').textContent=''
function showCode(data,nisn){
  $('#issuedTitle').textContent=data.minutes===15?'Kode reset sandi':'Kode aktivasi'
  issued.querySelector('p').textContent='NISN '+nisn+' · Berlaku '+(data.minutes===15?'15 menit':'24 jam')
  issued.querySelector('output').textContent=data.code
  issued.showModal()
}
$('#findStudent').oninput=()=>$('#found').hidden=true
form('#findStudent',async({nisn})=>{
  $('#found').hidden=true
  const result=await api('lookup',{nisn})
  if($('#findStudent').elements.nisn.value!==nisn)return
  $('#found h3').textContent=result.full_name+' · '+result.class_name
  $('#found p').textContent='Nama pengguna: '+result.username+(result.active?'':' · Belum aktif. Buat ulang kode aktivasi jika diperlukan.')
  $('#found').hidden=false
  $('#issue').hidden=!result.active
  $('#issue').onclick=()=>run($('#issue'),async()=>{
    if(confirm('Sudah memeriksa kartu pelajar '+result.full_name+' ('+nisn+')? Kode reset sebelumnya akan dibatalkan.')){
      showCode(await api('issue-reset',{nisn}),nisn)
    }
  })
})
function points({profile,total,items}){
  currentNisn=profile.nisn
  $('#record').hidden=false
  $('#person').textContent=profile.full_name
  $('#detail').textContent=profile.class_name+' · NISN '+currentNisn
  $('#total').textContent=total+' poin'
  $('#ledger').replaceChildren()
  if(!items.length)add($('#ledger'),'p','Belum ada poin.')
  for(const p of items){
    const row=add($('#ledger'),'article',''), info=add(row,'div',p.reason)
    add(info,'small',date(p.created_ms)+' · '+p.name)
    add(row,'b','+'+p.amount)
  }
}
$('#lookup').oninput=()=>{$('#record').hidden=true;$('#award').reset()}
form('#lookup',async fields=>{
  const data=await api('points',fields)
  if($('#lookup').elements.nisn.value===fields.nisn)points(data)
})
form('#award',async(fields,target)=>{
  const nisn=currentNisn
  if(!confirm('Tambahkan '+fields.amount+' poin untuk '+$('#person').textContent+' ('+nisn+')?'))return
  const data=await api('award',{...fields,nisn})
  if($('#lookup').elements.nisn.value===nisn){points(data);target.reset()}
  notify('Poin berhasil dicatat.')
})
form('#apply',async({depart,expected,reason},target)=>{
  const depart_ms=Date.parse(depart+':00+08:00'),expected_ms=Date.parse(expected+':00+08:00')
  if(expected_ms<=depart_ms)return notify('Waktu kembali harus setelah waktu keluar.')
  await load('apply',{depart_ms,expected_ms,reason})
  target.reset()
  notify('Pengajuan dikirim ke kedua petugas.')
})
function draw(canvas,points){
  const c=canvas.getContext('2d')
  c.clearRect(0,0,600,200)
  c.strokeStyle='#11254c'
  c.lineWidth=3
  c.lineCap=c.lineJoin='round'
  c.beginPath()
  for(const [x,y,start] of points)start?c.moveTo(x,y):c.lineTo(x,y)
  c.stroke()
}
function trace(e,start){
  const b=pad.getBoundingClientRect()
  if(ink.length>=2000)return
  const coord=(v,size)=>Math.round(Math.max(0,Math.min(1,v))*size)
  ink.push([coord((e.clientX-b.left)/b.width,600),coord((e.clientY-b.top)/b.height,200),start])
  draw(pad,ink)
}
pad.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  pointer=e.pointerId
  pad.setPointerCapture(pointer)
  trace(e,1)
}
pad.onpointermove=e=>{if(e.pointerId===pointer)trace(e,0)}
pad.onlostpointercapture=()=>pointer=null
$('#clear').onclick=()=>{ink=[];draw(pad,ink);$('#feedback').textContent=''}
$('#cancel').onclick=()=>dialog.close()
dialog.onclose=()=>$('#clear').click()
$('#sign').onclick=()=>run($('#sign'),async()=>{
  if(ink.length<2)return $('#feedback').textContent='Gambar tanda tangan terlebih dahulu.'
  await load('sign',{id:activeId,ink})
  dialog.close()
  notify('Tanda tangan tersimpan.')
})
function letter(p,now){
  const el=$('#letter').content.firstElementChild.cloneNode(true)
  const approved=p.waka && p.piket, closed=p.returned_ms||p.cancelled_ms
  const due=approved && now>=p.depart_ms
  const missing=Object.keys(roles).filter(k=>!p[k]).map(k=>roles[k])
  el.querySelector('.state').textContent=p.cancelled_ms?'Dibatalkan':p.returned_ms?'Hadir kembali · '+date(p.returned_ms):
    approved?(due?'Disetujui · Menunggu absen kembali':'Disetujui'):now>=p.expected_ms?'Waktu izin lewat · Batalkan dan ajukan ulang':'Menunggu '+missing.join(' dan ')
  for(const [label,value] of Object.entries({'Peserta didik':p.full_name,Kelas:p.class_name,'Alasan izin':p.reason,Keluar:date(p.depart_ms),'Rencana kembali':date(p.expected_ms),Pengajuan:'Badung, '+date(p.created_ms)})){
    add(el.querySelector('dl'),'dt',label)
    add(el.querySelector('dl'),'dd',value)
  }
  for(const [key,title] of Object.entries(roles)){
    const box=add(el.querySelector('.signatures'),'div','')
    add(box,'strong',title)
    if(p[key]){
      const canvas=add(box,'canvas','')
      canvas.width=600;canvas.height=200
      draw(canvas,JSON.parse(p[key+'_ink']))
      add(box,'small',p[key+'_name']+' · '+date(p[key+'_ms']))
    }else add(box,'small','Belum ditandatangani')
  }
  function action(text,fn,primary=true){
    const button=add(el.querySelector('.actions'),'button',text)
    if(primary)button.className='gold'
    button.onclick=()=>run(button,fn)
  }
  if(!closed && slot && !p[slot] && now<p.expected_ms)action('Tanda tangani',()=>{
    activeId=p.id
    $('#signTitle').textContent=roles[slot]
    $('dialog p').textContent=p.full_name+' · '+p.class_name+' · '+date(p.depart_ms)
    dialog.showModal()
  })
  if(student && !closed){
    if(due)action('Absen sudah hadir di sekolah',()=>{if(confirm('Kamu sudah kembali ke sekolah?'))return load('return',{id:p.id})})
    else action('Batalkan pengajuan',()=>{if(confirm('Batalkan surat izin ini?'))return load('cancel',{id:p.id})},false)
  }
  if(approved&&!p.cancelled_ms)action('Cetak surat',()=>{
    el.classList.add('print')
    window.print()
    el.classList.remove('print')
  },false)
  return el
}
let version=0
async function load(op='permits',fields={},number=1){
  const seq=++version
  const data=await api(op,{...fields,page:number})
  if(seq!==version)return
  page=number
  $('#letters').replaceChildren(...data.items.map(p=>letter(p,data.now)))
  if(!data.items.length)add($('#letters'),'p','Belum ada surat izin.')
  $('#apply').hidden=!student||page!==1||data.items.some(p=>!p.cancelled_ms&&!p.returned_ms)
  $('#prev').hidden=page===1
  $('#next').hidden=!data.more
}
for(const [id,delta] of Object.entries({prev:-1,next:1,refresh:0})){
  const button=$('#'+id)
  button.onclick=()=>run(button,()=>load('permits',{},page+delta))
}
function render(){
  $('#account').elements.password.value=''
  const tab=Array.from(document.querySelectorAll('nav a[href^="#"]')).find(a=>!a.hidden&&a.hash===location.hash)?.hash||'#izin'
  for(const section of document.querySelectorAll('main section'))section.hidden=section!==$(tab)
  for(const a of document.querySelectorAll('nav a'))a.toggleAttribute('aria-current',a.hash===tab)
  if(tab==='#izin')run(null,()=>load())
  if(tab==='#poin'&&student)run(null,async()=>points(await api('points')))
}
$('#exit').onclick=()=>run($('#exit'),async()=>{
  if(portalReady)await requestPortal('logout')
  sessionStorage.removeItem('stibajra.demo.student')
  location.replace('login.html')
})
if(!portalReady){
  $('main').hidden=false
  $('nav').hidden=true
  add($('main'),'h1','Kesiswaan')
  add($('main'),'p','Poin dan surat izin hanya tersedia melalui server sekolah.')
  add($('main'),'a','Kembali ke portal').href='admin.html'
}else run(null,async()=>{
  const {user}=await api('home')
  student=user.role==='Siswa'
  admin=['Admin','Super Admin'].includes(user.role)
  slot=Object.keys(roles).find(k=>roles[k]===user.role)
  $('.identity').textContent=user.role+' · '+user.name
  $('#back').hidden=$('#award').hidden=$('#lookup').hidden=!admin
  $('#student').hidden=!student
  $('a[href="#poin"]').hidden=!!slot
  $('a[href="#buat"]').hidden=user.role!=='Super Admin'
  $('#hint').textContent=student?'Izin berlaku setelah kedua petugas menandatangani. Saat kembali ke sekolah, wajib tekan tombol absen.':slot?'Periksa setiap pengajuan sebelum menandatangani sebagai '+roles[slot]+'.':'Pantau persetujuan petugas dan waktu siswa kembali ke sekolah.'
  $('main').hidden=false
  render()
  addEventListener('hashchange',render)
  setInterval(()=>{
    if(!document.hidden&&!dialog.open&&!$('#izin').hidden&&page===1&&!$('main button:disabled')&&!$('#letters').contains(document.activeElement))run(null,()=>load())
  },30000)
})