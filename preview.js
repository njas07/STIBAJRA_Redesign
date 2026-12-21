const key='stibajra.preview.v3'
const now=Date.now()
const student='Siswa contoh'
const state=JSON.parse(sessionStorage.getItem(key)||'null')||{
  user:{name:'Pratinjau',role:'Super Admin · Demo'},
  admins:[{name:'Pratinjau',role:'Super Admin · Demo'}],
  events:[{id:'demo-pkl',revision:1,title:'Pengarahan PKL',date:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Makassar'}).format(new Date()),kind:'academic',start:'08:00',end:'09:00',place:'Aula sekolah',color:'#5689e8',demo:true}],
  blocks:[{ip:'192.0.2.14',reason:'Percobaan masuk berulang',started:now-600000,untilTime:null}],
  news:[{
    id:'demo-osis',revision:1,topic:'OSIS',headline:'Rapat persiapan kegiatan OSIS',
    date:new Date(now+86400000).toISOString().slice(0,10),start:'08:00',end:'09:30',
    place:'Aula sekolah',outfit:'Seragam sekolah',teacher:'Pembina OSIS',
    admin:'Admin demo',body:'Setiap perwakilan kelas membawa usulan kegiatan.',logs:[]
  }]
}

export function simulate(action,fields){
  const item=state.news.find(x=>x.id===fields.id)
  const reply=(data,status=200)=>Response.json(data,{status})
  if(action==='create'){
    if(state.admins.some(x=>x.name.toLowerCase()===fields.name.toLowerCase()))return reply({},409)
    state.admins.push({name:fields.name,role:'Admin demo'})
    sessionStorage.setItem(key,JSON.stringify(state))
    return reply(state)
  }
  if(action==='calendar')return reply({events:state.events})
  if(action==='event-save'||action==='event-delete'){
    const old=state.events.find(e=>e.id===fields.id)
    if(fields.id&&old?.revision!==fields.revision)return reply({},409)
    state.events=state.events.filter(e=>e!==old)
    if(action==='event-save')state.events.push({...fields.item,id:old?.id||crypto.randomUUID(),revision:(old?.revision||0)+1,demo:true})
    state.events.sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))
    sessionStorage.setItem(key,JSON.stringify(state))
    return reply(state)
  }
  if(action==='feed')return reply({student,items:state.news.map(x=>({...x,confirmed:x.logs[0]?.confirmed}))})
  if(action==='list')return reply(state)
  if(action==='logout'){
    sessionStorage.removeItem(key)
    return reply({})
  }
  if(fields.id&&item?.revision!==fields.revision)return reply({},409)
  if(action==='release'){
    const block=state.blocks.find(x=>x.ip===fields.ip)
    block.released=Date.now()
    block.actor=state.user.name
  }else if(action==='news-save'){
    const post={...fields.item,id:item?.id||crypto.randomUUID(),revision:(item?.revision||0)+1,admin:'Admin demo',logs:[]}
    if(item)Object.assign(item,post)
    else state.news.unshift(post)
  }else if(action==='news-delete'){
    state.news=state.news.filter(x=>x!==item)
  }else if(action==='open'||action==='confirm'){
    if(!item.logs.length)item.logs.push({student,opened:Date.now()})
    if(action==='confirm')item.logs[0].confirmed??=Date.now()
  }else return reply({},403)
  sessionStorage.setItem(key,JSON.stringify(state))
  return reply(state)
}
