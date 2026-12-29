// iPadOS presents a Mac user agent to sites that request the desktop view.
const { userAgent, platform, maxTouchPoints } = navigator
const agent = platform + ' ' + userAgent
const iPad =
  /iPad/i.test(agent) ||
  (/MacIntel|Macintosh/.test(agent) &&
    maxTouchPoints > 1 &&
    !/iPhone|iPod/i.test(agent))
const homeScreen =
  (navigator as Navigator & { standalone?: boolean }).standalone === true ||
  matchMedia('(display-mode: standalone)').matches

if (iPad && !homeScreen) {
  // Leave the renderer, audio and room code unloaded in a browser tab.
  void import('./install.css').finally(showGuide)
} else {
  document.querySelector<HTMLMetaElement>('meta[name=viewport]')!.content +=
    ',user-scalable=no'
  void import('./main')
}

function showGuide() {
  const room =
    new URL(location.href).searchParams.get('room')?.toUpperCase() || ''
  const invite = /^[A-Z0-9]{5}$/.test(room)
  const icon = import.meta.env.BASE_URL + 'party-assets/install/skipper.svg'
  document.body.innerHTML = `
    <main id="install">
      <div class="sky" aria-hidden="true"></div>
      <div class="mascot">
        <div class="brand">Party <span>Trio</span></div>
        <img src="${icon}" alt="A winking sailor cat in a life ring">
      </div>
      <section>
        <h1>Play from your Home Screen</h1>
        <p>Set up Party Trio once on this iPad.</p>
        <ol>
          <li>In Safari, tap <strong>Share <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 9H4v13h16V9h-3M12 15V2m-4 4 4-4 4 4"/></svg></strong>.</li>
          <li>Choose <strong>Add to Home Screen <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7 12h10M12 7v10"/></svg></strong>. <small>If it’s hidden, tap More.</small></li>
          <li>Turn on <strong>Open as Web App</strong> if shown. Tap <strong>Add</strong>, then tap the cat icon on your Home Screen.</li>
        </ol>
        ${
          invite
            ? `<aside>
          <p>Choose <strong>Join room</strong> in the app and enter</p>
          <div><code>${room}</code><button type="button" aria-live="polite">Copy code</button></div>
        </aside>`
            : ''
        }
      </section>
    </main>`
  if (invite) {
    // Home Screen apps can have separate storage from Safari. Hand off the
    // code explicitly instead of saving a one-off invite as the launch URL.
    const copy = document.querySelector('button')!
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(room)
        copy.textContent = 'Copied!'
      } catch {
        window
          .getSelection()
          ?.selectAllChildren(document.querySelector('code')!)
        copy.textContent = 'Hold code to copy'
      }
    }
  }
}
