// Isi dengan origin HTTPS server sekolah setelah tersedia.
const portalHost = ''
const localPortal = 'http://127.0.0.1:8088'
const portalReady = location.origin===localPortal || location.origin===portalHost
if(!portalReady && portalHost.startsWith('https://')){
  location.replace(portalHost+'/'+location.pathname.split('/').pop()+location.search+location.hash)
}
const preview = !portalReady && !portalHost && location.hostname==='njas07.github.io'
if(!portalReady && !portalHost && ['localhost','127.0.0.1'].includes(location.hostname)){
  location.replace(localPortal+'/'+location.pathname.split('/').pop()+location.search+location.hash)
}
let tokenPromise
async function portalResponse(action,fields={}){
  if(preview){
    const {simulate}=await import('./preview.js')
    return simulate(action,fields)
  }
  if(!portalReady)throw new Error('Server belum terhubung')
  tokenPromise ??= fetch('/portal-session',{cache:'no-store',headers:{Accept:'application/json'}})
    .then(response=>response.json()).then(session=>session.token)
    .catch(error=>{tokenPromise=null;throw error})
  const token=await tokenPromise
  const response=await fetch('/admin-api',{
    method:'POST',
    headers:{'Content-Type':'application/json',Accept:'application/json','X-CSRF-TOKEN':token},
    body:JSON.stringify({action,...fields})
  })
  if(response.status===419||action==='logout'||action==='login')tokenPromise=null
  return response
}
async function requestPortal(action,fields={}){
  const response=await portalResponse(action,fields)
  if(!response.ok)throw new Error(String(response.status))
  return response.json()
}
