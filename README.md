# Huurbaken — website

Bilingual (Dutch / English) website for **Huurbaken**, a fictional German company that buys rented homes and buildings directly from their owners. The site has one job: **get property owners to leave their details** so Huurbaken can contact them.

**Live:** https://mahfuzur.github.io/huurbaken-website/
**Brand kit:** [`/brand`](brand/) · also served at https://mahfuzur.github.io/huurbaken-website/brand/huurbaken-logo.svg

> Huurbaken does not exist. All names, figures, reviews, addresses and phone numbers on the site are test data, and the footer says so.

---

## Brand identity

**The name.** *Huur* is Dutch for rent. A *baken* is a beacon: a fixed point that guides you safely to shore. A company that buys rented property should feel steady and trustworthy, not like a flipper, and the identity is built on that.

**The logo.** The mark is a gable roof over two walls joined by a beam. It reads as a house and as the letter **H**, and the amber dot under the roof is the beacon light. The wordmark is Fraunces SemiBold in lowercase, outlined to paths so the SVG renders identically on any machine.

| File | Use |
| :--- | :--- |
| [`brand/huurbaken-logo.svg`](brand/huurbaken-logo.svg) | Primary logo, for light backgrounds |
| [`brand/huurbaken-logo-inverse.svg`](brand/huurbaken-logo-inverse.svg) | For dark backgrounds |
| [`brand/huurbaken-logo-mono.svg`](brand/huurbaken-logo-mono.svg) | Single colour (print, stamps, fax) |
| [`brand/huurbaken-mark.svg`](brand/huurbaken-mark.svg) | Mark only (avatars, app icon) |
| [`brand/favicon.svg`](brand/favicon.svg) · [`brand/favicon.ico`](brand/favicon.ico) | Favicon (SVG + ICO with 16/32/48 px) |
| `brand/apple-touch-icon.png`, `icon-192.png`, `icon-512.png` | Home-screen and PWA icons |
| `brand/og-image.png` | Social share image (1200×630) |

All files are generated from code by [`scripts/build-brand.mjs`](scripts/build-brand.mjs) (`npm run brand`), so the kit can be changed and rebuilt in one place.

### Colours

| Name | Hex | Role |
| :--- | :--- | :--- |
| Baken Ink | `#0E2A2F` | Text, dark sections, footer |
| Petrol | `#1F5C63` | Primary brand colour: logo tile, links, secondary buttons |
| Beacon Amber | `#E8A33D` | Calls to action and the beacon. Used sparingly so it always means "act here" |
| Brick | `#B5543B` | Small accent, a nod to Dutch and German brick housing |
| Sand | `#F5EFE4` | Section backgrounds |
| Paper | `#FFFDF8` | Page background (warm white) |
| Stone | `#5B6B6E` | Secondary text |

Petrol and ink suggest a bank-like calm; amber and sand keep it warm and residential rather than corporate. Every text pairing passes WCAG AA: ink on paper 14.9:1, ink on amber 7.0:1, paper on petrol 7.5:1, stone on paper 5.5:1, stone on sand 4.9:1.

### Fonts

| Font | Use | Why |
| :--- | :--- | :--- |
| **Fraunces** (variable, SIL OFL) | Headings, logo wordmark, quotes | A warm, slightly old-style serif. It feels established, like a notary's letterhead, without being stiff |
| **Manrope** (variable, SIL OFL) | Body text, forms, UI | A clear, modern grotesque that stays legible in dense forms at small sizes |

Both fonts are **self-hosted** through Fontsource. The site makes no request to Google Fonts: a German court (LG München, 2022) ruled that embedding Google Fonts without consent breaches the GDPR, which matters for a German company.

---

## What is on the site

| Page | NL | EN |
| :--- | :--- | :--- |
| Home: hero with quick-start form, figures, traditional sale vs. Huurbaken, four steps, what we buy, why us, reviews, FAQ, full lead form | `/nl/` | `/en/` |
| Request an offer: the main lead form | `/nl/verkopen/` | `/en/sell/` |
| How it works: six-step timeline, how the offer is calculated, documents needed | `/nl/werkwijze/` | `/en/how-it-works/` |
| About us | `/nl/over-ons/` | `/en/about-us/` |
| FAQ (with FAQPage structured data) | `/nl/veelgestelde-vragen/` | `/en/faq/` |
| Contact | `/nl/contact/` | `/en/contact/` |
| Privacy policy, Imprint (Impressum) | `/nl/privacy/`, `/nl/impressum/` | `/en/privacy/`, `/en/imprint/` |
| Thank-you page (shows the lead's reference number) | `/nl/bedankt/` | `/en/thank-you/` |

**Language switch.** The NL | EN switch in the header leads to the *same page* in the other language, using localised slugs (`/nl/werkwijze/` ⇄ `/en/how-it-works/`). The root URL picks your language: a remembered choice first, then the browser language, then Dutch. Every page carries `hreflang` alternates, and the sitemap lists both versions.

### The lead form

The primary goal gets the most care:

- **Two short steps**, the property first and contact details second, with a progress bar. Starting with the property is low-commitment, so more owners reach the personal-details step.
- A **quick-start form in the hero** (type + postcode) carries its answers into the full form.
- **Inline validation in both languages**: postcode rules follow the chosen country (German `40213`, Dutch `1234 AB`), errors are linked to their fields with `aria-describedby`, and focus moves to the first problem.
- Explicit consent with a link to the privacy policy, and a honeypot field against spam bots.
- Each lead gets a reference number (`HB-20261206-XXXX`), which the thank-you page shows.
- **Delivery:** with a free [Web3Forms](https://web3forms.com) access key in `PUBLIC_WEB3FORMS_KEY` (a GitHub Actions variable), every lead is emailed. Without one, the form runs in **demo mode**: it validates, stores the lead in the browser's `localStorage` (`hb-leads`) and shows the thank-you page. A note under the form says so.

---

## Tech stack and decisions

| Choice | Why |
| :--- | :--- |
| **Astro 7**, fully static | A marketing site needs speed and SEO, not a client framework. The pages ship as HTML, and JavaScript is used only for the form, the mobile menu and the header shadow |
| **Typed i18n dictionaries** (`src/i18n/en.ts`, `nl.ts`) | `nl` is typed as `Dict = typeof en`, so a missing or extra Dutch key fails the build |
| **One route table** (`src/i18n/routes.ts`) | Every page and its slug per language in one place. The language switch, the `hreflang` tags and the sitemap all read from it |
| **Plain CSS with design tokens** | Brand colours, type and spacing live as custom properties in `src/styles/global.css`; component styles are scoped |
| **GitHub Pages + GitHub Actions** | Free HTTPS hosting; every push to `main` builds and deploys |
| **Unsplash photos**, self-hosted as 800w/1600w WebP | Free licence, no third-party requests, and responsive `srcset` |

Also included: semantic landmarks, a skip link, visible focus rings, `prefers-reduced-motion` support, Open Graph tags, Organization and FAQPage structured data, a sitemap, robots.txt, a web manifest, and one bilingual 404 page.

### Project structure

```
brand/                 Logo, favicon and icons (generated)
scripts/build-brand.mjs  Generates the brand kit
public/images/         Stock photos (WebP)
src/i18n/              en.ts, nl.ts (copy) · routes.ts (localised slugs, URL helpers)
src/layouts/           Base HTML layout (meta, hreflang, fonts)
src/components/        Header (nav + language switch), Footer, LeadForm, QuickForm, FaqList…
src/views/             One component per page
src/scripts/lead-form.ts  Form validation, steps and submission
src/pages/[lang]/[...slug].astro  Generates every page in both languages
```

### Run locally

```bash
npm install
npm run dev        # http://localhost:4321/huurbaken-website/
npm run build      # static output in dist/
npm run brand      # regenerate the logo files and favicons
```

Built in one day for the Marstark 24-hour build challenge, with Claude Code as a pair programmer.
