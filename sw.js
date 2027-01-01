// Keep API responses and profiles out of offline storage.
self.addEventListener("fetch",event=>{
 if(event.request.mode==="navigate" && new URL(event.request.url).origin===self.location.origin)
 event.respondWith(fetch(event.request).catch(()=>new Response('<meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="background:#11151f;color:white;font:18px system-ui;padding:10%"><h1>Buzzer Rivals</h1>Proveri internet vezu.<p><button onclick="location.reload()">Pokušaj ponovo</button>',{headers:{"Content-Type":"text/html;charset=utf-8"}})))
})
