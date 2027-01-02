// This worker serves only the verified, versioned app shell at its project path.
// League responses, invites, login and runtime settings are never cached.
const ROOT=self.registration.scope
const PREFIX='huddle-static-'+new URL(ROOT).pathname+'-'
const BUILD='002185a86b936e2f'
const CACHE=PREFIX+BUILD
const files={"index.html":"e97493b654a09a019d0514e01adb8e6ad69e3c9a07b1a005e70141558faca3f9","huddle-002185a86b936e2f.js":"bf1d94ea03a2f7cc6e224405f99795cad305a6c02563a99f1a2ea3e4325225f9","huddle-002185a86b936e2f.css":"edfb0b003d9907fd863858d583cbef2a94a7fd1f1f11d5438e2f5d1d52ee2980","boot.js":"1eb775cf4a70335864de67157bc227890f25a2f8f976c7afd4db7f1a9e83bdff","icon-192.png":"76dfb9ecc92688c2a4f3d84cdd1634b0cfda86f5c332e05691cb1f1a8b2d2a59","icon-512.png":"3351312af0b6f8f7345974e8c052b96feffb4aa0cb14ae4e8bf52e9c75b8bdee","maskable-512.png":"aee25033e8df5da5cfa9d6645265891f0c575cb640408bdea1f6a0d95fed04e4","apple-touch-icon.png":"9dc31f8b537319345cd399c3a3d5851361f28c4ad12f655ba2f67ad85d6e625d","manifest.webmanifest":"2ba9fa6939451636418575a2adab535a333b9ad89198d0cf9b28d9f06135408f","stadium.webp":"bdd400db1a5a4573f46c8d54e34a591b99de0fe899b75da83ae368860ead1f0a"}
const assets=new Set(Object.keys(files).map(name=>new URL(name,ROOT).href))
const index=new URL('index.html',ROOT).href
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE)
 try{
  await cache.addAll([...assets].map(url=>new Request(url,{cache:'reload',credentials:'omit',redirect:'error'})))
  // Pages can serve a new index before all assets reach the same CDN edge.
  // Reject partial or mixed releases, even when every response is HTTP 200.
  await Promise.all(Object.entries(files).map(async([name,expected])=>{
   const res=await cache.match(new URL(name,ROOT).href)
   if(!res?.ok)throw Error('Missing app file')
   const hash=await crypto.subtle.digest('SHA-256',await res.arrayBuffer())
   if(Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')!==expected)
    throw Error('Incomplete app update')
  }))
 }catch(error){
  await caches.delete(CACHE)
  throw error
 }
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const stale=(await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE)
 await Promise.all(stale.map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
self.addEventListener('message',e=>{
 if(e.data==='huddle-build')e.ports[0]?.postMessage(BUILD)
})
self.addEventListener('fetch',e=>{
 const r=e.request
 if(r.method!=='GET'||r.headers.has('authorization'))return
 const url=new URL(r.url)
 if(url.origin!==self.location.origin)return
 if(r.mode==='navigate'&&(url.pathname===new URL(ROOT).pathname||url.pathname===new URL(index).pathname)){
  // Only a fully installed worker can promote its index. Do not pass through
  // an unverified navigation during a rolling deployment.
  e.respondWith((async()=>await (await caches.open(CACHE)).match(index)||fetch(r))())
 }else if(assets.has(url.href)&&url.href!==index){
  e.respondWith((async()=>await (await caches.open(CACHE)).match(url.href)||fetch(r))())
 }
})
