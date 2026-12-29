# Party Trio

Before you do anything, read `docs/BRIEF.md`. If they exist, also read `docs/STATE.md`, `docs/QUEUE.md`, `docs/REVIEW.md` and `docs/FEEDBACK.md`.

- The brief is your instructions, not background reading. Feedback from the people who play beats the brief.
- Pick up from `docs/STATE.md`. When a job is done, start the next one in `docs/QUEUE.md` without waiting to be asked.
- Pull before you push. Never rewrite history.
- This repo is public: no secrets or personal details.

In game/ run:
- Install with `npm ci`. Install Chromium via `npx playwright install chromium` if needed.
- Run `npm run dev` locally. Test with `npm test` and `npm run e2e`.
- Build with `npm run build`.
- After checks pass, run `npm run publish:pages`, commit game/ and generated root index.html, party-assets/ and .nojekyll together, pull, then push main.
