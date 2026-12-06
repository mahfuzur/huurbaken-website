# Huurbaken: website

Bilingual (Dutch / English) website for **Huurbaken**, a fictional German company in Düsseldorf that buys rented homes and buildings directly from their owners, in Germany and the Netherlands. The site has one job: **get property owners to leave their details** so Huurbaken can contact them.

**Live:** https://mahfuzur.github.io/huurbaken-website/
**Brand kit:** [`/brand`](brand/): logo SVGs, favicons, colour codes and fonts, documented in [`brand/README.md`](brand/README.md)

> Huurbaken does not exist. Names, figures, addresses, phone numbers and the worked example are test data, and the site says so where they appear.

---

## Brand in one minute

*Huur* is Dutch for rent and a *baken* is a beacon: a fixed light that guides you safely to shore. The mark is a gable roof over an H-shaped house, with an amber light above the roof. All files are generated from code by [`scripts/build-brand.mjs`](scripts/build-brand.mjs), from one shared geometry in [`src/brand/mark.mjs`](src/brand/mark.mjs), which the site's header logo also uses.

| Colour | Hex |  | Colour | Hex |
| :--- | :--- | :--- | :--- | :--- |
| Baken Ink | `#0E2A2F` | | Sand | `#F5EFE4` |
| Petrol | `#1F5C63` | | Paper | `#FFFDF8` |
| Beacon Amber | `#E8A33D` | | Stone | `#5B6B6E` |
| Brick | `#B5543B` | | | |

**Fonts:** Fraunces (headings, wordmark) and Manrope (body, forms), both SIL OFL and self-hosted, so the site makes no request to Google Fonts. Colour roles, contrast ratios and the reasoning are in [`brand/README.md`](brand/README.md).

---

## What is on the site

| Page | NL | EN |
| :--- | :--- | :--- |
| Home: hero with quick start, a worked example of an offer, comparison with a normal sale, what we buy, the lead form | `/nl/` | `/en/` |
| Request an offer: the main lead form | `/nl/verkopen/` | `/en/sell/` |
| How it works: the steps, how the offer is calculated, documents needed | `/nl/werkwijze/` | `/en/how-it-works/` |
| About us | `/nl/over-ons/` | `/en/about-us/` |
| FAQ (with FAQPage structured data) | `/nl/veelgestelde-vragen/` | `/en/faq/` |
| Contact | `/nl/contact/` | `/en/contact/` |
| Privacy policy, Imprint (Impressum) | `/nl/privacy/`, `/nl/impressum/` | `/en/privacy/`, `/en/imprint/` |
| Thank-you page (shows the lead's reference number) | `/nl/bedankt/` | `/en/thank-you/` |

**No invented proof.** There are no star ratings, review quotes or "1,000+ homes bought" counters. Instead, the homepage shows one **worked example**, labelled as test data: an 8-flat Altbau in Duisburg, from the annual rent to a firm offer of €965,000, what the owner pays (no commission; the notary and the transfer tax are the buyer's costs) and a dated timeline to payment. Every time promise on the site uses the same facts: a firm offer within 5 working days of receiving the documents, and 4 to 8 weeks from first contact to payment.

**Language switch.** The NL | EN switch leads to the *same page* in the other language through localised slugs (`/nl/werkwijze/` ⇄ `/en/how-it-works/`), and keeps the query string, so the thank-you page keeps its reference. The root URL picks a language: a remembered choice first, then the browser language, then Dutch. Every page has `hreflang` alternates, and the sitemap lists both versions.

### The lead form

- **Five required fields over two short steps.** Step 1 is the property: type, postcode and number of units, plus optional rent and timing. Step 2 is you: name, and phone *or* email depending on how you want to be contacted. There is no consent checkbox: sending the form is the request to be contacted, and a line above the button links to the privacy policy. The country follows from the postcode format (German `40213`, Dutch `1234 AB`).
- The **hero quick form** carries what the visitor chose (property type, postcode or both) into the full form. Nothing is preselected, and empty fields stay out of the URL.
- The **rent** is read in the page's number format: `1,250.50` on the English page, `1.250,50` on the Dutch one.
- **Validation in both languages:** errors are tied to their fields (`aria-describedby`), focus moves to the first problem, and errors never shift the layout under the pointer.
- **Delivery:** leads go to [Web3Forms](https://web3forms.com), which emails them as a readable summary with the reference number in the subject. The access key comes from the GitHub Actions variable `PUBLIC_WEB3FORMS_KEY`; without it the form runs in a visible demo mode.
- **Failure is handled:** after a 12-second timeout, an error, or any response other than Web3Forms' `{"success": true}`, the message appears next to the button with the phone number and a pre-filled email fallback, so nothing typed is lost.
- **Without JavaScript** the two-step form cannot be sent, so a notice at its top gives the phone number and email address instead.
- **Nothing personal is stored in the browser.** The only `localStorage` key is the language choice. Spam protection is a honeypot plus Web3Forms' `botcheck`.

---

## How I built it

1. **Understand the brief.** I read the requirements closely and researched the market: how rented property is sold in Germany and the Netherlands, and what an owner with sitting tenants worries about.
2. **Plan, then build with agents.** I wrote a plan and built the site with Claude Code, in small steps I could review.
3. **Check the design myself.** I went through every page in the browser on my own screen. I found layout bugs, such as misaligned form fields at 1512 px, and AI-slop patterns: invented ratings, a stats band, and canal photos for a Düsseldorf company. I had them replaced, for example with one worked example of a real offer calculation.
4. **Accessibility and lead delivery.** I audited the site against WCAG 2.2 AA and fixed what failed. I connected the form to Web3Forms so every request arrives by email, and tested delivery with real submissions.
5. **Review with fresh eyes, then improve.** When the site was done, a new agent with no context reviewed it against the brief as a strict Marstark reviewer. I turned its findings into a plan and ran the fixes as parallel pull requests (#1–#6). Then I checked the result by hand, ran the review again and published.

Decisions I made along the way: Headless UI for the dropdowns, Motion and Lenis for movement (both off with reduced motion), a five-field form, and a worked example instead of testimonials.

---

## Tech stack and decisions

| Choice | Why |
| :--- | :--- |
| **Astro 7**, static output | A marketing site needs speed and SEO, not a client framework. Pages ship as HTML. |
| **Headless UI Listbox** (React island) for the two dropdowns | A branded, accessible select (label, value and error announced). In the hero quick form it still submits without JavaScript, through a hidden input; the two-step lead form needs JavaScript either way. React and Headless UI cost about 99 KB gzipped and load **only on pages with a form** (home and sell), which load about 106 KB of script in all, or 117 KB when motion is allowed. Pages without a form load about 2 KB, or 13 KB when motion is allowed. |
| **Lenis** smooth scrolling and **Motion** scroll reveals | About 11 KB gzipped together, fetched after the page is ready and **not downloaded at all with `prefers-reduced-motion`**. Content is never hidden if JavaScript fails. |
| **Typed i18n dictionaries** (`src/i18n/en.ts`, `nl.ts`) | `nl` is typed as `Dict = typeof en`, so a missing or extra Dutch key fails the build. |
| **One route table** (`src/i18n/routes.ts`) | Every page and its slug per language in one place. The language switch, `hreflang` and the sitemap all read from it. |
| **Plain CSS with design tokens** | Colours, focus ring, field borders and spacing are custom properties in `src/styles/global.css`; component styles are scoped. |
| **GitHub Pages + GitHub Actions** | Free HTTPS hosting; every push to `main` builds and deploys. |
| **Unsplash photos** of German rental housing, self-hosted as 800w/1600w WebP | No third-party requests; credits in [`public/images/CREDITS.md`](public/images/CREDITS.md). |

**Accessibility.** Built to WCAG 2.2 AA and checked with axe-core on every page and in the interactive states (form errors, both steps, open dropdown, open mobile menu), plus manual checks: text contrast ≥ 4.5:1, field borders and focus rings ≥ 3:1, keyboard-only use of the whole lead flow, a mobile menu that traps focus while open, reflow at 320 px, text spacing, and reduced motion. It has not been tested with a real screen reader yet.

**Performance.** Lighthouse scored 100 in all four categories on the home and sell pages, on mobile and desktop, before the latest content changes.

**Third-party code:** icons are from [Lucide](https://lucide.dev) (ISC). See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

### Project structure

```
brand/                     Brand kit: the only committed copy (copied into public/ at build)
scripts/build-brand.mjs    Generates the brand kit
scripts/copy-brand.mjs     Copies it into public/ before dev and build
public/images/             Photos (WebP) and CREDITS.md
src/brand/mark.mjs         Logo geometry, shared by the brand script and the site
src/i18n/                  en.ts, nl.ts (copy) · routes.ts (localised slugs, URL helpers)
src/layouts/               Base HTML layout (meta, hreflang, fonts, scripts)
src/components/            Header, Footer, LeadForm, QuickForm, Select (Headless UI), Logo, Icon…
src/views/                 One component per page
src/scripts/               lead-form.ts (form) · smooth.ts (Lenis) · reveal.ts, motion.ts (Motion)
src/pages/[lang]/[...slug].astro   Generates every page in both languages
```

### Run locally

```bash
npm install
npm run dev        # http://localhost:4321/huurbaken-website/
npm run build      # static output in dist/
npm run brand      # regenerate the logo files and favicons
```

Optional: set `PUBLIC_WEB3FORMS_KEY` in `.env` (see `.env.example`) to send real leads.
