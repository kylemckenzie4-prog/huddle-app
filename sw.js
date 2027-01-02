// This worker serves only the verified, versioned app shell at its project path.
// League responses, invites, login and runtime settings are never cached.
const ROOT=self.registration.scope
const PREFIX='huddle-static-'+new URL(ROOT).pathname+'-'
const BUILD='762367f8f8a76c94'
const CACHE=PREFIX+BUILD
const files={"index.html":"31206f615a8f06b36c568e8fd73b5ec3f43c15b40c4a6ea85669544dc4398d9f","huddle-762367f8f8a76c94.js":"17221e3f9232928419c6d2cc8b71a2740c5d9ac7d022ae2a03a6a5444ec97955","huddle-762367f8f8a76c94.css":"22a2d687ea8dda52cc3cc546ef96ccbbaf72745769326a98583d6322026e7567","boot.js":"1eb775cf4a70335864de67157bc227890f25a2f8f976c7afd4db7f1a9e83bdff","icon-192.png":"76dfb9ecc92688c2a4f3d84cdd1634b0cfda86f5c332e05691cb1f1a8b2d2a59","icon-512.png":"3351312af0b6f8f7345974e8c052b96feffb4aa0cb14ae4e8bf52e9c75b8bdee","maskable-512.png":"aee25033e8df5da5cfa9d6645265891f0c575cb640408bdea1f6a0d95fed04e4","apple-touch-icon.png":"9dc31f8b537319345cd399c3a3d5851361f28c4ad12f655ba2f67ad85d6e625d","manifest.webmanifest":"2ba9fa6939451636418575a2adab535a333b9ad89198d0cf9b28d9f06135408f","stadium.webp":"bdd400db1a5a4573f46c8d54e34a591b99de0fe899b75da83ae368860ead1f0a"}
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
