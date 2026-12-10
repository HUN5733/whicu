// 위커 앱 설치용 서비스워커: 아무것도 저장하지 않는다(항상 최신 일정을 서버에서 받음)
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',()=>{});
