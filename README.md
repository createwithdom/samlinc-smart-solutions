# SAMLINC SMART SOLUTIONS website

A fast, mobile-first business website for a phone, electronics and solar retailer in Kisumu, Kenya.
Built as an information hub, so a customer can learn, compare and decide before walking into the shop.

**Live site:** https://samlincsmartsolutions.co.ke

![Home page](docs/screenshots/home-desktop.png)

## What it does
- Product pop-ups for five categories (phones, accessories, electronics, solar, everyday essentials) with buying guides and pre-purchase checklists
- Interactive **phone spec guide** and **solar power calculator** (sizes panels, battery and inverter from the appliances you pick)
- Pay-as-you-go explainer with the questions to ask before signing an instalment plan
- Contact form with inline field validation (client and server), spam trap, and SMTP or `mail()` delivery
- WhatsApp and click-to-call actions with pre-filled messages
- Hero animation and typewriter text, with `prefers-reduced-motion` respected
- SEO: meta and Open Graph tags, JSON-LD business and FAQ data, sitemap, robots

## Tech
HTML5, CSS3 (custom properties, grid), vanilla JavaScript, PHP 8 (contact handler). No framework, no database,
no build step, so it is easy to maintain through cPanel.

## Project structure
```
index.html            single-page site (all content)
css/style.css         design tokens and layout
js/main.js            pop-ups, tools, form validation, hero typewriter
contact.php           validates and emails enquiries (JSON or redirect)
contact-config.sample.php   copy to contact-config.php (git-ignored) and fill in
privacy-policy.html
assets/               logo, favicon, illustrations (assets/img)
docs/                 deployment notes, screenshots
```

## Run it locally
Requires PHP 8+ (only needed for the contact form; the rest works from any static server).
```bash
cp contact-config.sample.php contact-config.php
php -S localhost:8081
```
Open http://localhost:8081. Email will not send locally unless you configure SMTP; the form then offers a
WhatsApp fallback, which is expected.

## Deploy
Changes go live automatically. Merging a pull request into `main` runs a GitHub Actions workflow
(`.github/workflows/deploy.yml`) that uploads the changed files to the host over encrypted FTPS.
Login details are kept in GitHub Secrets, never in the code.

Workflow: branch, commit, push, open a pull request, squash and merge, then check the live site.
Private files that exist only on the server (`contact-config.php`, the WordPress blog) are never touched.

Full steps, troubleshooting and the post-deploy checklist are in `docs/DEPLOYMENT.txt`.

## Notes
Built for a client; shared here with their permission. Product details, prices and stock are intentionally not hard-coded.
