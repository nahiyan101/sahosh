# সাহস · Sahosh

A private, Bangla-first web tool that helps young people recognise, document
and respond to technology-facilitated gender-based violence.

**[▶ Open the Sahosh web app](https://nahiyan101.github.io/sahosh/)**

The first hackathon prototype is kept at [/prototype](https://nahiyan101.github.io/sahosh/prototype/) (`prototype/index.html`).

Built by **Team Voices Beyond the Frame** for the **AI & TGBV Hackathon 2026**,
organised by Share-Net Bangladesh.

---

## The problem

In Bangladesh, self-styled "mobile journalists" film young women in public
without consent and publish the footage on Facebook pages with captions
inviting ridicule. The posts go viral and the women are shamed by thousands
of strangers in the comments.

A 2024 BBS–UNFPA survey found nearly 89% of women social media users in
Bangladesh have faced online violence, with women aged 18–30 most affected.
Around 75% never report it. Free support services exist, but a national
survey found 88% of survivors did not know helpline 109 existed.

The gap is the first hour. When she finds the post, she often does not know
that publishing her image to shame her is a violation, what evidence to save,
or who to contact — while the post keeps spreading.

## What Sahosh does

1. **Recognise** — names the type of abuse, cites the law, and makes clear it is not her fault
2. **Act** — an ordered checklist to preserve evidence and lock down her accounts
3. **Document** — reads screenshots of the comments, lists each account and what they wrote, sorts the abuse by type, ranks the most serious accounts, and generates an evidence report
4. **Respond** — drafts a formal Bangla complaint for PCSW or a General Diary, with an annex listing the accused accounts (name, optional profile link/ID, comments)
5. **Support** — connects her to free existing services: 109, 999, Kaan Pete Roi
6. **Bystander mode** — guides a friend who found the post on what actually helps

## Privacy by design

No account, no login, nothing stored. Her photo is never uploaded or included
in the report: she crops each screenshot to the comments only, in her own browser,
and only that area is read. Commenters' names and profile links stay in her browser
and go only into her own report; just the comment text is sent for sorting.
She reviews and corrects the list before anything goes into a complaint. A quick-exit button (or the Esc key) clears the page instantly.
Sahosh never reports, replies or files anything on her behalf — she decides
everything.

## Two modes

- **Demo mode**: the GitHub Pages link above. Everything runs in the browser with
  invented data. No AI call is made.
- **Live mode**: when the site is deployed with the `/api` backend and an API key,
  Sahosh uses a hosted AI model. The page shows which mode it is in on step 1.

Every demo scenario, post, comment and person is invented. No real survivor's
images, posts or messages were used at any stage. This is not legal advice and
not a substitute for the police, a lawyer or a counsellor.

## How the AI is used

We do not train a model. A small stateless backend calls a hosted model
(Claude, `claude-haiku-5-5` by default) and the model only:

- picks the type of abuse from a fixed list, flags crisis, and writes a one-line summary (`POST /api/classify`)
- reads one cropped screenshot and returns each account name and comment (`POST /api/screenshot`)
- labels comments into fixed categories, which the browser counts and ranks (`POST /api/comments`)

All guidance, legal references, steps, helplines and the complaint letter are
**fixed content** in `index.html`, reviewed by our team. The model never writes them.

Safety built in: user text is wrapped and treated as data (prompt-injection
guard), the model's output is validated against fixed lists, crisis language is
checked by the model, the server and the browser, and if the AI fails the app
falls back to the fixed content. Nothing is logged or stored.

## Project structure

```
index.html          the web app (demo + live)
prototype/          the original application-stage prototype, kept for reference
api/_lib.js         shared helpers: model call, rate limit, crisis check
api/classify.js     POST /api/classify
api/comments.js     POST /api/comments
api/screenshot.js   POST /api/screenshot
server.js           local development server
test/api.test.js    backend tests (fake model, no key needed)
.env.example        settings template
```

## Run locally

Needs Node.js 18 or newer. No packages to install.

```
cp .env.example .env        # then put your API key in .env
npm run dev                 # open http://localhost:3000
npm test                    # runs the backend tests
```

Without a key the app runs in demo mode.

## Deploy live (Vercel, free tier)

1. Import this GitHub repo on vercel.com. No build settings are needed.
2. In Project Settings → Environment Variables, add `ANTHROPIC_API_KEY`.
3. Deploy. The site and the `/api` functions run on the same address.
4. In the Anthropic Console, **set a monthly spending limit** before sharing the link.

To keep the GitHub Pages address but use the Vercel API, set `SAHOSH_API_BASE`
at the top of the script in `index.html` to your Vercel address, and set
`SAHOSH_ALLOWED_ORIGIN=https://nahiyan101.github.io` on Vercel.

**Never put the API key in `index.html` or commit `.env`.**

## Before real users

- The legal text and all fixed content must be checked by our SRHR member and a lawyer.
- Read the AI provider's data retention terms and state them accurately in the privacy notice.
- Real-user testing only with consent and an ethics process, through a partner organisation.

## Rights

© 2026 Team Voices Beyond the Frame. All rights reserved.

This repository is published for review as part of the AI & TGBV Hackathon
2026. No licence is granted to use, copy, modify or redistribute this work.
For collaboration or permission, please get in touch.
