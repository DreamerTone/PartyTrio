const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["party-assets/install-F-RtAuP8.css","party-assets/main-DDtZ4DYw.js","party-assets/rolldown-runtime-BLXQ4ufn.js","party-assets/checkpoints-LfGuG18i.js","party-assets/direction-VYnFQmml.js","party-assets/menu-CqP__rc2.js","party-assets/world-BxgebPpg.js","party-assets/preload-helper-CGdp3cqS.js","party-assets/main-fR3uAQJN.css"])))=>i.map(i=>d[i]);
import{t as e}from"./preload-helper-CGdp3cqS.js";(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var{userAgent:t,platform:n,maxTouchPoints:r}=navigator,i=n+` `+t,a=/iPad/i.test(i)||/MacIntel|Macintosh/.test(i)&&r>1&&!/iPhone|iPod/i.test(i),o=navigator.standalone===!0||matchMedia(`(display-mode: standalone)`).matches;a&&!o?e(()=>Promise.resolve({}),__vite__mapDeps([0])).finally(function(){let e=new URL(location.href).searchParams.get(`room`)?.toUpperCase()||``,t=/^[A-Z0-9]{5}$/.test(e);if(document.body.innerHTML=`
    <main id="install">
      <div class="sky" aria-hidden="true"></div>
      <div class="mascot">
        <div class="brand">Party <span>Trio</span></div>
        <img src="/PartyTrio/party-assets/install/skipper.svg" alt="A winking sailor cat in a life ring">
      </div>
      <section>
        <h1>Play from your Home Screen</h1>
        <p>Set up Party Trio once on this iPad.</p>
        <ol>
          <li>In Safari, tap <strong>Share <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 9H4v13h16V9h-3M12 15V2m-4 4 4-4 4 4"/></svg></strong>.</li>
          <li>Choose <strong>Add to Home Screen <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7 12h10M12 7v10"/></svg></strong>. <small>If it’s hidden, tap More.</small></li>
          <li>Turn on <strong>Open as Web App</strong> if shown. Tap <strong>Add</strong>, then tap the cat icon on your Home Screen.</li>
        </ol>
        ${t?`<aside>
          <p>Choose <strong>Join room</strong> in the app and enter</p>
          <div><code>${e}</code><button type="button" aria-live="polite">Copy code</button></div>
        </aside>`:``}
      </section>
    </main>`,t){let t=document.querySelector(`button`);t.onclick=async()=>{try{await navigator.clipboard.writeText(e),t.textContent=`Copied!`}catch{window.getSelection()?.selectAllChildren(document.querySelector(`code`)),t.textContent=`Hold code to copy`}}}}):(document.querySelector(`meta[name=viewport]`).content+=`,user-scalable=no`,e(()=>import(`./main-DDtZ4DYw.js`),__vite__mapDeps([1,2,3,4,5,6,7,8])));