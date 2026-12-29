import type { Env } from "./env";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

const siteStyles = `
      :root {
        color-scheme: light;
        font-family: Inter, ui-rounded, "SF Pro Rounded", "SF Pro Display", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #17171c;
        background: #f7f7f2;
        font-synthesis: none;
        --ink: #17171c;
        --muted: #65656f;
        --soft: #f0f0ea;
        --line: rgba(23, 23, 28, .1);
        --purple: #5856d6;
        --purple-dark: #4644b9;
        --mint: #dff4e9;
        --positive: #16845b;
        --coral: #f2aa92;
      }
      * { box-sizing: border-box; }
      html { scroll-behavior: smooth; }
      body { margin: 0; min-width: 320px; background: #f7f7f2; overflow-x: hidden; }
      a { color: inherit; }
      a:focus-visible { outline: 3px solid rgba(88, 86, 214, .38); outline-offset: 4px; }
      .shell { width: min(1180px, calc(100% - 48px)); margin: 0 auto; }
      .nav { height: 88px; display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 20; }
      .brand { display: inline-flex; align-items: center; gap: 11px; text-decoration: none; font-size: 21px; font-weight: 780; letter-spacing: -.04em; }
      .brand-mark { width: 35px; height: 35px; display: grid; place-items: center; border-radius: 11px; background: var(--purple); color: white; box-shadow: inset 0 0 0 1px rgba(255,255,255,.18), 0 7px 18px rgba(88,86,214,.22); font-size: 20px; font-weight: 800; letter-spacing: -.08em; }
      .nav-links { display: flex; align-items: center; gap: 30px; font-size: 14px; font-weight: 650; }
      .nav-links a { text-decoration: none; color: #515159; }
      .nav-links .nav-cta { padding: 11px 17px; border-radius: 999px; background: var(--ink); color: white; transition: transform .2s ease, background .2s ease; }
      .nav-links .nav-cta:hover { transform: translateY(-2px); background: var(--purple); }
      footer { padding: 31px 0 42px; border-top: 1px solid var(--line); }
      .footer-inner { display: flex; flex-wrap: wrap; gap: 18px 32px; align-items: center; justify-content: space-between; color: #75757e; font-size: 12px; }
      .footer-links { display: flex; flex-wrap: wrap; gap: 12px 22px; }
      .footer-links a { text-decoration: none; }
      @media (max-width: 760px) {
        .nav-links > a:not(.nav-cta) { display: none; }
      }
      @media (max-width: 600px) {
        .shell { width: calc(100% - 32px); }
        .nav { height: 68px; }
        .brand { gap: 9px; font-size: 19px; }
        .brand-mark { width: 32px; height: 32px; border-radius: 10px; font-size: 18px; }
        .nav-links { gap: 0; }
        .nav-links .nav-cta { padding: 10px 14px; font-size: 13px; }
        .footer-inner { flex-direction: column; align-items: flex-start; gap: 18px; }
        .footer-links { flex-wrap: wrap; gap: 12px 20px; text-align: left; }
      }
      @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } * { transition: none !important; } }
`;

function siteHeader(env?: Env): string {
  const home = env ? "" : "/";
  return `<header class="shell nav">
      <a class="brand" href="/" aria-label="Splidly home"><span class="brand-mark" aria-hidden="true">S</span>splidly</a>
      <nav class="nav-links" aria-label="Main navigation"><a href="${home}#open-source">Open source</a><a href="${home}#how-it-works">How it works</a><a href="${home}#inside">Inside the app</a><a class="nav-cta" href="${env ? escapeHtml(env.IOS_STORE_URL) : "/#download"}">Get Splidly</a></nav>
    </header>`;
}

function siteFooter(env?: Env): string {
  return `<footer><div class="shell footer-inner"><span>© 2026 Splidly</span><nav class="footer-links" aria-label="Footer navigation"><a href="https://github.com/Splidly/splidly" target="_blank" rel="noreferrer">GitHub</a><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/legal">Legal notice</a><a href="/report">Report abuse</a><a href="/account/delete">Delete account</a><a href="${env ? `mailto:${escapeHtml(env.LEGAL_EMAIL ?? "info@splidly.site")}` : "/legal"}">Contact</a></nav></div></footer>`;
}

function documentLayout(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="theme-color" content="#f7f7f2" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <title>${escapeHtml(title)}</title>
    <style>
      ${siteStyles}
      body { min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; }
      .document { flex: 1; padding-top: 56px; padding-bottom: 96px; }
      .document-card { max-width: 800px; margin: 0 auto; padding: clamp(24px, 5vw, 56px); border: 1px solid var(--line); border-radius: 28px; background: rgba(255,255,255,.58); overflow-wrap: anywhere; }
      h1 { margin: 0 0 24px; font-size: clamp(36px, 5vw, 56px); line-height: 1.04; letter-spacing: -.055em; font-weight: 790; }
      h2 { margin: 36px 0 12px; font-size: 23px; line-height: 1.2; letter-spacing: -.035em; }
      p, li { color: var(--muted); font-size: 16px; line-height: 1.7; }
      p { margin: 0 0 20px; }
      ul { margin: 0 0 24px; padding-left: 24px; }
      li + li { margin-top: 12px; }
      strong { color: var(--ink); font-weight: 700; }
      .document-card a:not(.button) { color: var(--purple-dark); text-underline-offset: 3px; }
      .document-card > :last-child { margin-bottom: 0; }
      small { font-size: 13px; line-height: 1.6; }
      .button { display: flex; align-items: center; justify-content: center; box-sizing: border-box; min-height: 48px; width: 100%; padding: 14px 22px; margin-top: 12px; border: 1px solid transparent; border-radius: 999px; text-align: center; text-decoration: none; font: inherit; font-size: 15px; font-weight: 700; line-height: 1.4; background: var(--purple); color: white; cursor: pointer; }
      .button:hover { background: var(--purple-dark); }
      .secondary { background: var(--soft); color: var(--ink); border-color: var(--line); }
      .secondary:hover { background: #e5e4f7; }
      .danger { background: #a92d2d; }
      .danger:hover { background: #8e2525; }
      .button + p { margin-top: 24px; }
      label { display: block; margin: 24px 0 8px; font-size: 14px; font-weight: 650; }
      input:not([type="hidden"]) { width: 100%; min-height: 48px; padding: 12px 16px; border: 1px solid var(--line); border-radius: 13px; background: white; color: var(--ink); font: inherit; }
      button:focus-visible, input:focus-visible { outline: 3px solid rgba(88,86,214,.38); outline-offset: 4px; }
      @media (max-width: 600px) {
        .document { padding-top: 28px; padding-bottom: 56px; }
        .document-card { border-radius: 22px; }
        h2 { font-size: 21px; }
      }
    </style>
  </head>
  <body>
    ${siteHeader()}
    <main class="shell document"><article class="document-card">${body}</article></main>
    ${siteFooter()}
  </body>
</html>`;
}

function operatorDetails(env: Env): string {
  const name = escapeHtml(env.LEGAL_NAME ?? "Splidly development operator");
  const street = escapeHtml(
    env.LEGAL_STREET_ADDRESS ?? "Legal address not configured",
  );
  const postalCode = escapeHtml(env.LEGAL_POSTAL_CODE ?? "");
  const locality = escapeHtml(env.LEGAL_LOCALITY ?? "");
  const country = escapeHtml(env.LEGAL_COUNTRY ?? "");
  const email = escapeHtml(env.LEGAL_EMAIL ?? "privacy@splidly.site");
  const phone = env.LEGAL_PHONE
    ? `<br />Phone: ${escapeHtml(env.LEGAL_PHONE)}`
    : "";
  return `<p><strong>${name}</strong><br />${street}<br />${postalCode} ${locality}<br />${country}</p>
     <p>Email: <a href="mailto:${email}">${email}</a>${phone}</p>`;
}

function privacyEmail(env: Env): string {
  return escapeHtml(env.PRIVACY_EMAIL ?? env.LEGAL_EMAIL ?? "privacy@splidly.site");
}

function abuseEmail(env: Env): string {
  return escapeHtml(env.ABUSE_EMAIL ?? env.LEGAL_EMAIL ?? "abuse@splidly.site");
}

function appStoreLinks(env: Env): string {
  const androidLink =
    env.ANDROID_ENABLED && env.ANDROID_STORE_URL
      ? `
    <a class="store-badge-link" href="${escapeHtml(env.ANDROID_STORE_URL)}" aria-label="Get Splidly on Google Play">
      <img class="store-badge google-play-badge" src="/google-play-badge.png" alt="Get it on Google Play" />
    </a>`
      : "";
  return `<div class="store-links" aria-label="Download Splidly">
    <a class="store-badge-link" href="${escapeHtml(env.IOS_STORE_URL)}" aria-label="Download Splidly on the App Store">
      <img class="store-badge app-store-badge" src="/app-store-badge.svg" alt="Download on the App Store" />
    </a>
    ${androidLink}
  </div>`;
}

export function landingPage(env: Env): string {
  const stores = appStoreLinks(env);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="theme-color" content="#f7f7f2" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="description" content="Splidly makes shared expenses simple for trips, homes, and everyday plans." />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="Splidly - Split the cost. Keep the good part." />
    <meta property="og:description" content="A calm, clear way to track shared expenses and settle up." />
    <meta property="og:url" content="https://splidly.site/" />
    <meta property="og:image" content="https://splidly.site/og.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="Splidly - Split the cost. Keep the good part." />
    <meta name="twitter:description" content="A calm, clear way to track shared expenses and settle up." />
    <meta name="twitter:image" content="https://splidly.site/og.png" />
    <title>Splidly - Shared expenses, made simple</title>
    <style>
      ${siteStyles}
      .hero { min-height: 760px; display: grid; grid-template-columns: .92fr 1.08fr; gap: clamp(42px, 7vw, 96px); align-items: center; padding: 54px 0 95px; }
      .eyebrow { display: inline-flex; align-items: center; gap: 8px; margin-bottom: 24px; padding: 7px 11px 7px 8px; border: 1px solid var(--line); border-radius: 999px; background: rgba(255,255,255,.62); color: #52525b; font-size: 13px; font-weight: 700; }
      .eyebrow-dot { width: 22px; height: 22px; display: grid; place-items: center; border-radius: 50%; background: var(--mint); color: var(--positive); font-size: 12px; }
      h1 { max-width: 650px; margin: 0; font-size: clamp(52px, 6.5vw, 88px); line-height: .96; letter-spacing: -.067em; font-weight: 790; }
      .hero-copy > p { max-width: 510px; margin: 28px 0 32px; color: var(--muted); font-size: clamp(18px, 2vw, 21px); line-height: 1.55; letter-spacing: -.015em; }
      .store-links { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
      .store-badge-link { display: inline-flex; align-items: center; justify-content: center; text-decoration: none; transition: transform .2s ease, filter .2s ease; }
      .store-badge-link:hover { transform: translateY(-3px); filter: drop-shadow(0 10px 14px rgba(23,23,28,.12)); }
      .store-badge { display: block; width: auto; }
      .app-store-badge { height: 56px; }
      .google-play-badge { height: 82px; margin: -13px -11px; }
      .hero-note { margin-top: 20px; color: #81818a; font-size: 12px; font-weight: 600; }
      .product-stage { position: relative; min-height: 620px; display: grid; place-items: center; isolation: isolate; }
      .product-stage::before { content: ""; position: absolute; z-index: -2; width: min(600px, 100%); aspect-ratio: 1; border-radius: 46% 54% 58% 42% / 47% 38% 62% 53%; background: linear-gradient(145deg, #e2dfdb 0%, #d9d7f5 52%, #c8e8d8 100%); transform: rotate(-7deg); }
      .product-stage::after { content: ""; position: absolute; z-index: -1; inset: 7% 4%; border-radius: 50%; background: radial-gradient(circle, rgba(255,255,255,.95) 0%, rgba(255,255,255,0) 68%); filter: blur(18px); }
      .device { width: 306px; padding: 7px; border-radius: 52px; background: #111115; box-shadow: 0 40px 80px rgba(32,32,40,.28), 0 10px 25px rgba(32,32,40,.13), inset 0 0 0 1px rgba(255,255,255,.16); }
      .hero-device { position: relative; z-index: 3; transform: rotate(-4deg) translateX(-74px); }
      .hero-stats-device { position: absolute; z-index: 5; width: 218px; right: -1px; bottom: 20px; transform: rotate(7deg); }
      .app-preview-image { display: block; width: 100%; aspect-ratio: 943 / 2048; border-radius: 45px; object-fit: cover; background: #f2f2f7; }
      .promise { border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
      .promise-inner { min-height: 102px; display: flex; align-items: center; justify-content: center; gap: 0; color: #62626b; font-size: 14px; font-weight: 700; }
      .promise-inner span { display: flex; align-items: center; white-space: nowrap; }
      .promise-inner span:not(:last-child)::after { content: ""; width: 4px; height: 4px; margin: 0 25px; border-radius: 50%; background: var(--purple); }
      .steps { padding: 96px 0 146px; }
      .section-heading { max-width: 680px; margin-bottom: 66px; }
      .section-heading small { color: var(--purple); font-size: 12px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
      .section-heading h2 { margin: 16px 0 0; font-size: clamp(39px, 5vw, 62px); line-height: 1.04; letter-spacing: -.055em; }
      .step-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
      .step { min-height: 270px; display: flex; flex-direction: column; padding: 28px; border: 1px solid var(--line); border-radius: 26px; background: rgba(255,255,255,.58); }
      .step-number { width: 41px; height: 41px; display: grid; place-items: center; border-radius: 13px; background: var(--soft); color: var(--purple); font-size: 12px; font-weight: 800; }
      .step:nth-child(2) .step-number { background: #e2f3e9; color: var(--positive); }
      .step:nth-child(3) .step-number { background: #f8e6df; color: #9b533b; }
      .step h3 { margin: auto 0 10px; font-size: 24px; letter-spacing: -.04em; }
      .step p { margin: 0; color: var(--muted); font-size: 15px; line-height: 1.55; }
      .showcase { padding: 0 0 132px; }
      .showcase-card { position: relative; min-height: 630px; overflow: hidden; display: grid; grid-template-columns: .82fr 1.18fr; align-items: center; padding: 72px; border-radius: 42px; background: #19191f; color: white; }
      .showcase-copy { position: relative; z-index: 5; max-width: 420px; }
      .showcase-copy small { color: #aaa9ff; font-size: 12px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
      .showcase-copy h2 { max-width: 390px; margin: 17px 0 19px; font-size: clamp(38px, 4vw, 56px); line-height: 1.02; letter-spacing: -.055em; }
      .showcase-copy p { margin: 0; color: #b8b8c1; font-size: 17px; line-height: 1.6; }
      .showcase-visual { position: relative; height: 540px; }
      .showcase-device { position: absolute; width: 242px; box-shadow: 0 38px 90px rgba(0,0,0,.45); }
      .showcase-group-device { z-index: 2; left: 2%; top: 48px; transform: rotate(-5deg); }
      .showcase-statistics-device { z-index: 3; right: 1%; top: -8px; transform: rotate(4deg); }
      .open-source { padding: 112px 0 0; }
      .open-source-card { display: grid; grid-template-columns: 1.2fr .8fr auto; align-items: center; gap: 48px; padding: 42px 48px; border: 1px solid var(--line); border-radius: 28px; background: rgba(255,255,255,.58); }
      .open-source-copy small { color: var(--purple); font-size: 11px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
      .open-source-copy h2 { margin: 10px 0 9px; font-size: 34px; letter-spacing: -.045em; }
      .open-source-copy p { max-width: 490px; margin: 0; color: var(--muted); font-size: 15px; line-height: 1.55; }
      .collaborators > span { display: block; margin-bottom: 12px; color: #85858e; font-size: 10px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
      .collaborator-list { display: flex; flex-wrap: wrap; gap: 9px; }
      .collaborator { display: inline-flex; align-items: center; gap: 8px; padding: 7px 11px 7px 8px; border: 1px solid var(--line); border-radius: 999px; background: white; text-decoration: none; font-size: 12px; font-weight: 700; }
      .collaborator-initial { width: 25px; height: 25px; display: grid; place-items: center; border-radius: 50%; background: #e5e4f7; color: var(--purple-dark); font-size: 9px; font-weight: 800; }
      .collaborator:nth-child(2) .collaborator-initial { background: #dff1e7; color: #216b4b; }
      .repo-button { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 19px; border-radius: 999px; background: var(--ink); color: white; text-decoration: none; white-space: nowrap; font-size: 13px; font-weight: 750; transition: transform .2s ease, background .2s ease; }
      .repo-button:hover { transform: translateY(-2px); background: var(--purple); }
      .cta { padding: 0 0 120px; text-align: center; }
      .cta-inner { position: relative; overflow: hidden; padding: 100px 32px; border-radius: 40px; background: linear-gradient(145deg, #dcdaf4, #d8efe2); }
      .cta-inner::before, .cta-inner::after { content: ""; position: absolute; width: 230px; height: 230px; border-radius: 50%; filter: blur(1px); opacity: .55; }
      .cta-inner::before { left: -100px; bottom: -115px; background: #a8a4ef; }
      .cta-inner::after { right: -80px; top: -130px; background: #a9dfc2; }
      .cta h2 { position: relative; margin: 0 auto 17px; max-width: 780px; font-size: clamp(42px, 6vw, 72px); line-height: .98; letter-spacing: -.06em; }
      .cta p { position: relative; margin: 0 auto 30px; color: #5d5d66; font-size: 17px; }
      .cta .store-links { position: relative; justify-content: center; }
      @media (max-width: 900px) {
        .hero { grid-template-columns: 1fr; padding-top: 36px; text-align: center; }
        .hero-copy { position: relative; z-index: 10; }
        .hero-copy > p { margin-left: auto; margin-right: auto; }
        .hero .store-links { justify-content: center; }
        .product-stage { min-height: 690px; }
        .promise-inner { flex-wrap: wrap; padding: 27px 0; row-gap: 13px; }
        .step-grid { grid-template-columns: 1fr; }
        .step { min-height: 210px; }
        .showcase-card { grid-template-columns: 1fr; padding: 62px 42px 0; }
        .showcase-copy { max-width: 580px; }
        .showcase-visual { margin-top: 30px; }
        .open-source-card { grid-template-columns: 1fr; gap: 28px; }
        .repo-button { justify-self: start; }
      }
      @media (max-width: 600px) {
        .hero { gap: 28px; min-height: auto; padding: 38px 0 64px; text-align: left; }
        .eyebrow { margin-bottom: 20px; }
        h1 { font-size: clamp(46px, 13.4vw, 58px); line-height: .97; letter-spacing: -.062em; }
        .hero-copy > p { margin: 22px 0 26px; font-size: 17px; line-height: 1.5; }
        .hero .store-links { justify-content: flex-start; gap: 4px; }
        .app-store-badge { height: 48px; }
        .google-play-badge { height: 70px; margin: -11px -10px; }
        .hero-note { margin-top: 16px; line-height: 1.45; }
        .product-stage { min-height: 500px; width: 100%; overflow: hidden; transform: none; margin: 0; border-radius: 34px; }
        .product-stage::before { width: 92%; }
        .product-stage::after { inset: 7% 0; }
        .device { padding: 5px; border-radius: 40px; }
        .app-preview-image { border-radius: 35px; }
        .hero-device { width: 232px; transform: rotate(-3.5deg) translateX(-39px); }
        .hero-stats-device { width: 158px; right: 3px; bottom: 28px; transform: rotate(5deg); }
        .promise-inner { min-height: 116px; display: grid; grid-template-columns: 1fr 1fr; gap: 15px 12px; padding: 22px 0; justify-items: start; }
        .promise-inner span { white-space: normal; text-align: center; }
        .promise-inner span::after { display: none; }
        .steps { padding: 68px 0 88px; }
        .section-heading { margin-bottom: 34px; }
        .section-heading h2 { margin-top: 12px; font-size: 42px; }
        .step-grid { gap: 12px; }
        .step { min-height: 190px; padding: 23px; border-radius: 22px; }
        .step h3 { font-size: 22px; }
        .showcase { padding-bottom: 80px; }
        .showcase-card { min-height: 0; padding: 43px 24px 0; border-radius: 28px; }
        .showcase-copy h2 { margin-top: 14px; font-size: 40px; }
        .showcase-copy p { font-size: 16px; }
        .showcase-visual { height: 410px; width: 100%; margin: 26px 0 0; }
        .showcase-device { width: 184px; }
        .showcase-group-device { left: -12px; top: 48px; transform: rotate(-4deg); }
        .showcase-statistics-device { width: 154px; right: -7px; top: 4px; transform: rotate(4deg); }
        .open-source { padding: 72px 0 0; }
        .open-source-card { gap: 24px; padding: 30px 23px; border-radius: 24px; }
        .open-source-copy h2 { font-size: 30px; }
        .collaborator-list { flex-direction: column; align-items: flex-start; }
        .repo-button { justify-self: stretch; }
        .cta { padding-bottom: 72px; }
        .cta-inner { padding: 68px 20px; border-radius: 28px; }
        .cta h2 { font-size: 44px; }
        .cta .store-links { flex-direction: column; gap: 0; }
        .cta .google-play-badge { margin-top: -9px; margin-bottom: -9px; }
      }
      @media (max-width: 370px) {
        .shell { width: calc(100% - 28px); }
        h1 { font-size: 44px; }
        .app-store-badge { height: 45px; }
        .google-play-badge { height: 65px; }
        .hero-device { width: 218px; transform: rotate(-3.5deg) translateX(-36px); }
        .hero-stats-device { width: 148px; right: 2px; }
        .showcase-card { padding-left: 20px; padding-right: 20px; }
        .showcase-copy h2 { font-size: 37px; }
        .showcase-device { width: 174px; }
        .showcase-statistics-device { width: 145px; }
      }
    </style>
  </head>
  <body>
    ${siteHeader(env)}
    <main>
      <section class="shell hero">
        <div class="hero-copy">
          <div class="eyebrow"><span class="eyebrow-dot" aria-hidden="true">&#10003;</span> Shared plans, sorted</div>
          <h1>Split the cost.<br />Keep the good part.</h1>
          <p>Splidly makes shared expenses feel effortless - from weekend trips to the everyday stuff at home.</p>
          ${stores}
          <div class="hero-note">Free to start · No ads · Built for iPhone</div>
        </div>
        <div class="product-stage" aria-label="Splidly app preview">
          <div class="device hero-device"><img class="app-preview-image" src="/app-group-overview.png" alt="Splidly group screen showing shared expenses for a Lisbon Weekend" /></div>
          <div class="device hero-stats-device"><img class="app-preview-image" src="/app-statistics.png" alt="Splidly statistics screen showing personal share and spending over time" /></div>
        </div>
      </section>
      <section class="promise"><div class="shell promise-inner"><span>Open source</span><span>Multiple currencies</span><span>Clear for everyone</span><span>No ads</span></div></section>
      <section class="shell open-source" id="open-source">
        <div class="open-source-card">
          <div class="open-source-copy"><small>Open source</small><h2>Built in the open.</h2><p>Splidly is an open-source project. Explore the code, follow development, and help shape what comes next on GitHub.</p></div>
          <div class="collaborators"><span>Collaborators</span><div class="collaborator-list"><a class="collaborator" href="https://github.com/Florian2807" target="_blank" rel="noreferrer"><span class="collaborator-initial">F</span>Florian2807</a><a class="collaborator" href="https://github.com/LosFarmosCTL" target="_blank" rel="noreferrer"><span class="collaborator-initial">L</span>LosFarmosCTL</a></div></div>
          <a class="repo-button" href="https://github.com/Splidly/splidly" target="_blank" rel="noreferrer">View repository&nbsp; ↗</a>
        </div>
      </section>
      <section class="shell steps" id="how-it-works">
        <div class="section-heading"><small>How it works</small><h2>Less math. More memories.</h2></div>
        <div class="step-grid">
          <article class="step"><div class="step-number">01</div><h3>Create a group</h3><p>Bring everyone into one shared space for the trip, home, event, or plan.</p></article>
          <article class="step"><div class="step-number">02</div><h3>Add what you spend</h3><p>Choose who paid and split it equally, by amount, or however feels fair.</p></article>
          <article class="step"><div class="step-number">03</div><h3>Settle, simply</h3><p>See who owes what at a glance and record it when the money is settled.</p></article>
        </div>
      </section>
      <section class="shell showcase" id="inside">
        <div class="showcase-card">
          <div class="showcase-copy"><small>Everything in view</small><h2>Clear enough for everyone.</h2><p>Every expense, balance, and settlement stays easy to follow. Even when the group gets busy.</p></div>
          <div class="showcase-visual" aria-label="The real Splidly group interface">
            <div class="device showcase-device showcase-group-device"><img class="app-preview-image" src="/app-group-overview.png" alt="Splidly group activity with balances and shared expenses" /></div>
            <div class="device showcase-device showcase-statistics-device"><img class="app-preview-image" src="/app-statistics.png" alt="Splidly statistics with personal share, spending over time, and category totals" /></div>
          </div>
        </div>
      </section>
      <section class="shell cta" id="download"><div class="cta-inner"><h2>Ready to make it easy?</h2><p>Start your first group in a minute.</p>${stores}</div></section>
    </main>
    ${siteFooter(env)}
  </body>
</html>`;
}

export function invitePage(token: string, env: Env): string {
  const safeToken = escapeHtml(token);
  const androidInstall =
    env.ANDROID_ENABLED && env.ANDROID_STORE_URL
      ? `<a class="button secondary" href="${escapeHtml(env.ANDROID_STORE_URL)}">Install for Android</a>`
      : "";
  return documentLayout(
    "Open invite · Splidly",
    `<h1>You’ve been invited</h1>
     <p>Open Splidly to preview who invited you and decide whether to accept.</p>
     <a class="button" href="${escapeHtml(env.APP_SCHEME)}://invite/${safeToken}">Open Splidly</a>
     <a class="button secondary" href="${escapeHtml(env.IOS_STORE_URL)}">Install for iPhone</a>
     ${androidInstall}
     <p><small>If you install the app now, return to this original invite link afterward.</small></p>`,
  );
}

export function legalPage(env: Env): string {
  const representative = env.LEGAL_REPRESENTATIVE
    ? `<h2>Represented by</h2><p>${escapeHtml(env.LEGAL_REPRESENTATIVE)}</p>`
    : "";
  const registry =
    env.LEGAL_REGISTRY_NAME && env.LEGAL_REGISTRY_NUMBER
      ? `<h2>Register</h2><p>${escapeHtml(env.LEGAL_REGISTRY_NAME)}: ${escapeHtml(env.LEGAL_REGISTRY_NUMBER)}</p>`
      : "";
  const vat = env.LEGAL_VAT_ID
    ? `<h2>VAT identification number</h2><p>${escapeHtml(env.LEGAL_VAT_ID)}</p>`
    : "";
  return documentLayout(
    "Legal notice · Splidly",
    `<h1>Legal notice</h1>
     <p><small>Information under section 5 of the German Digital Services Act (DDG)</small></p>
     ${operatorDetails(env)}
     ${representative}
     ${registry}
     ${vat}
     <h2>Service information</h2>
     <p>Splidly is a record-keeping service for shared expenses. It does not provide payment services, transfer money, or give financial advice.</p>`,
  );
}

export function termsPage(env: Env): string {
  const contact = escapeHtml(env.LEGAL_EMAIL ?? "info@splidly.site");
  return documentLayout(
    "Terms of Service · Splidly",
    `<h1>Terms of Service</h1>
     <p><small>Effective September 1, 2026</small></p>
     <p>These terms govern your use of the Splidly app, website, and online service. By creating an account or continuing to use Splidly, you agree to these terms.</p>

     <h2>Eligibility</h2>
     <p>You must be at least 16 years old to use Splidly. If you are under 18, you may use the service only with any permission required from a parent or legal guardian. You must provide accurate account information and keep access to your account secure.</p>

     <h2>What Splidly provides</h2>
     <p>Splidly is a record-keeping tool for shared expenses. It calculates balances from information entered by users. Splidly does not hold or transfer money, operate a payment account, collect debts, or provide financial, tax, accounting, or legal advice. Users remain responsible for checking entries and arranging payments themselves.</p>

     <h2>Your content and shared groups</h2>
     <p>You retain your rights in names, pictures, descriptions, notes, and other content you provide. You give Splidly a non-exclusive license to host, copy, process, and display that content only as needed to operate, secure, and improve the service and make it available to the people you deliberately share it with.</p>
     <p>You must have the rights and permissions needed to upload content, including pictures and information about other people. Group members can see content and financial records shared in that group. Do not use Splidly for secrets or material that should not be shared with every current group member.</p>

     <h2>Acceptable use</h2>
     <p>You must not upload, share, or use Splidly to facilitate content or conduct that is illegal, threatening, abusive, hateful, sexually exploitative, defamatory, fraudulent, privacy-invasive, malicious, or infringing; that exposes another person's highly sensitive information without authority; or that contains malware or attempts to compromise the service. Child sexual abuse material, non-consensual intimate material, credible threats, and content that exploits or endangers minors are strictly prohibited.</p>
     <p>Do not misuse invitations, impersonate another person, scrape the service, interfere with security controls, access another person's account, or use automated requests beyond ordinary app operation.</p>

     <h2>Reports and enforcement</h2>
     <p>Report prohibited or allegedly illegal content at <a href="/report">the reporting page</a> or by emailing <a href="mailto:${abuseEmail(env)}">${abuseEmail(env)}</a>. Include enough information to identify the content and explain the concern. Splidly may restrict visibility, remove content, preserve evidence, suspend or terminate accounts, and contact authorities where reasonably necessary. Users may be notified of a moderation decision and its reason unless doing so would be unlawful or create a safety risk.</p>

     <h2>Account deletion and ledger integrity</h2>
     <p>You can delete your account from Profile or the public account-deletion page. Identifying account and profile data is removed. Shared groups, memberships, pictures, expenses, settlements, descriptions, notes, amounts, dates, currencies, payers, splits, and audit history remain unchanged so deletion cannot corrupt another participant's ledger. Your identity is displayed as “Deleted user.”</p>

     <h2>Availability and changes</h2>
     <p>Splidly may change, suspend, or discontinue features and may perform maintenance without advance notice. No uninterrupted or error-free operation is promised. Material changes to these terms will be published with a new effective date. Continued use after a change takes effect constitutes acceptance where permitted by law.</p>

     <h2>Responsibility and mandatory rights</h2>
     <p>You are responsible for the accuracy of entries you create and for resolving financial disputes with other participants. To the extent permitted by law, Splidly is not responsible for payments, debts, tax treatment, decisions made from user-entered data, or content supplied by users. Nothing in these terms excludes liability that cannot legally be excluded or limits mandatory consumer rights.</p>

     <h2>Contact and applicable law</h2>
     ${operatorDetails(env)}
     <p>Questions about these terms can be sent to <a href="mailto:${contact}">${contact}</a>. German law applies to the extent permitted by mandatory rules. If you are a consumer, mandatory protections and legally available courts at your place of residence remain unaffected.</p>`,
  );
}

export function reportPage(
  env: Env,
  context?: { type?: string; id?: string },
): string {
  const email = abuseEmail(env);
  const type = context?.type?.slice(0, 40) ?? "content or user";
  const id = context?.id?.slice(0, 200) ?? "not provided";
  const subject = encodeURIComponent(`Splidly ${type} report`);
  const body = encodeURIComponent(
    `Content type: ${type}\nContent or user ID: ${id}\n\nReason for report:\n\nRelevant facts or URLs:\n\nI believe this report is accurate and made in good faith.`,
  );
  return documentLayout(
    "Report content or abuse · Splidly",
    `<h1>Report content or abuse</h1>
     <p>Use this channel for allegedly illegal content, abusive behavior, privacy violations, impersonation, threats, exploitation, or other violations of the Splidly Terms of Service. Splidly does not prohibit lawful adult language or images merely because someone may find them offensive.</p>
     <h2>What to include</h2>
     <ul>
       <li>The group, expense, settlement, or user involved.</li>
       <li>Why the content or behavior is allegedly illegal, abusive, or otherwise violates the Terms.</li>
       <li>Your name and an email address where Splidly can respond.</li>
       <li>Any urgent safety concern. Contact local emergency services first if someone is in immediate danger.</li>
     </ul>
     <p>Do not send passwords, authentication tokens, full payment-card details, or unrelated sensitive information. Reports are reviewed as promptly as reasonably possible. Content may be restricted or removed and accounts may be suspended while a report is investigated.</p>
     <a class="button" href="mailto:${email}?subject=${subject}&amp;body=${body}">Email a report</a>
     <p><small>Reporting address: <a href="mailto:${email}">${email}</a><br />Context: ${escapeHtml(type)} - ${escapeHtml(id)}</small></p>`,
  );
}

export function privacyPage(env: Env): string {
  const contact = privacyEmail(env);
  const backupRecipient = env.BACKUPS_ENABLED
    ? `<li><strong>Backups:</strong> encrypted database recovery copies are stored on the same netcup production server and automatically deleted after seven days.</li>`
    : "";
  const backupRetention = env.BACKUPS_ENABLED
    ? " Protected database backups use a seven-day retention schedule, so deleted identity data may remain in a backup until that backup expires."
    : " Splidly does not currently create database backups.";
  return documentLayout(
    "Privacy · Splidly",
    `<h1>Privacy notice</h1>
     <p><small>Effective September 3, 2026</small></p>
     <p>Splidly is a shared-expense ledger. It records who paid, how a cost was split, and the settlements people record themselves. Splidly does not move money, show advertising, sell personal data, or use personal data for advertising tracking.</p>

     <h2>Controller</h2>
     ${operatorDetails(env)}
     <p>The controller is responsible for the Splidly app, website, and server. Privacy requests can be sent to <a href="mailto:${contact}">${contact}</a>.</p>

     <h2>Data Splidly collects</h2>
     <ul>
       <li><strong>Account and profile data:</strong> the account identifier, name, email address, and profile-image URL provided by Apple or Google; your display name, home currency, and profile picture you choose; and authentication tokens needed to keep you signed in.</li>
       <li><strong>Shared-ledger data:</strong> friendships, groups and memberships, group pictures, invitations, expense descriptions and notes, dates, amounts, currencies, payers, splits, exchange-rate snapshots, settlements, and the resulting ledger history.</li>
       <li><strong>Security, session, and operations data:</strong> session identifiers and expiry times, IP address, user-agent information, internal user and request identifiers, requested API operation, response status, timing, and error details used to authenticate requests, diagnose faults, and protect the service. Request bodies, authorization headers, cookies, provider tokens, and invitation credentials are excluded or redacted from application logs.</li>
       <li><strong>Notification data:</strong> a random installation identifier, Apple Push Notification service device token, delivery status, and notification content about shared group activity, including the actor, group, expense description, amount, and the recipient's involvement.</li>
       <li><strong>On-device data:</strong> the app stores session credentials, pending invitation details, and recently selected currencies in protected device storage.</li>
       <li><strong>Communications:</strong> the content and contact details you provide when you send a support, privacy, security, or legal request.</li>
     </ul>
     <p>Data comes from you, your Apple or Google sign-in provider, your device when you enable notifications, and other Splidly users who add or edit records in a friendship or group you join. Names, profile and group pictures, expense details, notes, balances, and settlements are visible to the other people who participate in the applicable friendship or group.</p>

     <h2>Purposes and legal bases</h2>
     <ul>
       <li><strong>Providing the service - Article 6(1)(b) GDPR:</strong> account, profile, shared-ledger, invitation, currency, and session data is processed to create your account, synchronize records, calculate balances, and provide features you request. Optional pictures and notifications are processed only when you choose those features.</li>
       <li><strong>Security and reliability - Article 6(1)(f) GDPR:</strong> limited network, request, session, and error data is processed for the legitimate interests of preventing abuse, securing accounts, diagnosing faults, and keeping the service available. These interests are balanced against the limited scope, redaction, access controls, and rotation of the logs.</li>
       <li><strong>Shared-ledger integrity after deletion - Article 6(1)(f) GDPR:</strong> shared records are retained unchanged for the legitimate interests of the other participants and Splidly in preserving correct shared balances and resolving disputes. Direct account and profile identifiers are removed and the participant is displayed as “Deleted user.”</li>
       <li><strong>Legal obligations - Article 6(1)(c) GDPR:</strong> information may be processed where necessary to comply with binding legal duties or lawful requests.</li>
     </ul>
     <p>The app stores session credentials, invitation state, installation identifiers, and recent currency choices on your device because this is strictly necessary to provide the service you request. The account-deletion website uses strictly necessary authentication and security cookies. These operations do not require consent under section 25(2)(2) TDDDG. Splidly does not use advertising or analytics cookies.</p>

     <h2>Service providers</h2>
     <ul>
       <li><strong>Other group participants:</strong> users in the applicable friendship or group receive the shared profile and ledger information needed for that shared space.</li>
       <li><strong>Apple and Google:</strong> if you choose one of these sign-in methods, that provider processes the sign-in and gives Splidly the account information described above. Apple also processes the device token and detailed notification payload when Splidly sends a push notification through APNs. <a href="https://www.apple.com/legal/privacy/">Apple's privacy policy</a> or <a href="https://policies.google.com/privacy">Google's privacy policy</a> applies to the provider's own processing. The Google Sign-In software declares that it may also process coarse location, device and user identifiers, phone number, and usage data for app functionality and analytics, without tracking.</li>
       <li><strong>Cloudflare:</strong> all traffic to Splidly's app, website, and API passes through the reverse proxy operated by Cloudflare, Inc. Cloudflare processes each network request, including the IP address, requested URL, request and response metadata, and security signals, to deliver traffic and provide DDoS protection and other network-security functions.</li>
       <li><strong>netcup:</strong> netcup GmbH hosts the Splidly server, database, and local operational data on infrastructure located in Germany and acts as a hosting processor.</li>
       <li><strong>Email delivery:</strong> Cloudflare Email Routing receives messages sent to Splidly's published contact addresses and forwards them to the operator's Apple iCloud Mail inbox. Cloudflare and Apple process the correspondence and delivery metadata for this purpose.</li>
       ${backupRecipient}
       <li><strong>Currency rates:</strong> a self-hosted Frankfurter service supplies reference exchange rates. It receives requested currency pairs and dates, not your identity, group names, expense descriptions, or notes.</li>
     </ul>
     <p>Processors are contractually required to protect personal data and may use it only to provide their services to Splidly. Independent providers are responsible for their own processing under their published terms and privacy notices.</p>
     <p>Apple, Google, and Cloudflare operate internationally and data may be processed in the United States or other countries outside the European Economic Area. Depending on the provider and processing, transfers are protected by an adequacy decision, including the EU-US Data Privacy Framework where applicable, or the European Commission's Standard Contractual Clauses and supplementary safeguards. You may request information about the applicable safeguard from the privacy contact above.</p>

     <h2>Retention and deletion</h2>
     <p>Account and ledger data is retained while your account is active. You can permanently delete your account from Profile at any time, including while you have open balances or active groups. For security, Splidly may ask you to sign in again. Deletion removes provider connections and tokens, active sessions, invitations you created, push-notification registrations, cached currency requests, notification preferences, your name, email address, and profile image. When deletion is performed in the app, Splidly also clears its protected account data from that device.</p>
     <p>Shared groups and financial records remain unchanged so deletion cannot alter another participant's ledger or balance. Splidly retains a <strong>pseudonymized</strong> internal account identifier together with group memberships, group images, expenses, settlements, descriptions, notes, amounts, dates, currencies, payers, splits, exchange-rate snapshots, and audit revisions. Other participants see “Deleted user” instead of your identity. This retained data is not anonymous because Splidly may still be able to associate the internal records with their prior account through operational records or other ledger participants. The automatic deletion flow does not set a separate expiry for these shared records. They remain until the shared ledger is deleted or retention is no longer necessary for ledger integrity, dispute resolution, or legal obligations.${backupRetention}</p>
     <p>If you used Sign in with Apple, Splidly attempts to revoke the Apple token before removing the provider connection. A missing token or temporary Apple failure never prevents account deletion; Splidly tells you when manual removal in your Apple Account’s Sign in with Apple settings is still required.</p>
     <p>Expired sessions, verification requests, currency quotes, and invitations are removed by a daily retention job. Used friend invitations and revoked invitations may remain for up to 30 days before removal. Completed or permanently failed notification jobs are retained for up to 30 days for delivery troubleshooting. Push installations that have not contacted Splidly for 180 days are removed. Friend invitations are one-time credentials, while group invitations can be used by multiple people. All invitations expire after seven days and are stored only as cryptographic hashes. Docker retains at most five application log files of 10 MB per service; older files are removed by size rotation. Any Cloudflare raw request logs enabled by Splidly are retained for up to ${env.EDGE_LOG_RETENTION_DAYS ?? 0} days unless a specific security incident requires longer preservation.</p>
     <p>Splidly may retain limited information for longer when required by law or reasonably necessary to resolve abuse, fraud, security, or legal issues.</p>
     <p>Support and rights-request correspondence is kept until the request is resolved, and longer only where needed to document compliance or establish, exercise, or defend legal claims.</p>

     <h2>Your rights</h2>
     <p>Subject to the conditions in the GDPR, you may request access, correction, deletion, restriction, or a portable copy of your data, and object to processing based on legitimate interests. You may also complain to a data-protection supervisory authority, particularly in the EU country of your habitual residence, place of work, or the alleged infringement. Splidly does not rely on consent for the processing described above. Device permissions can be changed in system settings.</p>
     <p>You can edit or remove your profile picture, display name, and home currency; edit or remove a group picture while you are a member; sign out; or start account deletion from Profile. You can also revoke Splidly's access through your Apple or Google account settings. For a rights request, email <a href="mailto:${contact}">${contact}</a>. Splidly may need to verify your identity before fulfilling a request.</p>
     <p>The automatic in-app deletion described above is separate from a GDPR rights request. Requests for further erasure or an objection to continued processing are assessed individually, including whether legal obligations, overriding legitimate grounds, or the rights of other participants require continued retention.</p>

     <h2>Required data and automated decisions</h2>
     <p>You are not legally required to provide personal data. An account identifier and the core profile and ledger fields are necessary to enter into and perform the Splidly service; without them, an account and shared ledgers cannot be provided. Pictures and push notifications are optional. Splidly automatically calculates balances and currency conversions, but it does not make decisions that produce legal or similarly significant effects about you.</p>

     <h2>Security</h2>
     <p>Splidly uses HTTPS in transit, protected device storage for session credentials, and access controls for servers and databases. When backups are enabled, they are encrypted and access-controlled. No internet service can guarantee absolute security.</p>

     <h2>Changes</h2>
     <p>This notice may be updated when Splidly's features or providers change. Material changes will be reflected here with a new effective date.</p>`,
  );
}

export function deletionPage(
  signedIn: boolean,
  scriptNonce?: string,
  csrfToken?: string,
): string {
  if (signedIn) {
    if (!csrfToken) throw new Error("A CSRF token is required for account deletion");
    return documentLayout(
      "Delete account · Splidly",
      `<h1>Delete your account</h1>
       <p>Your identity, sign-in connections, sessions, invitations, notifications, and private cached data will be removed immediately. Shared groups and financial records remain unchanged so every participant's balance stays correct. Your name is shown as “Deleted user.”</p>
       <p><strong>This cannot be undone.</strong> Type DELETE to confirm.</p>
       <form method="post"><input type="hidden" name="csrfToken" value="${escapeHtml(csrfToken)}" /><label for="confirmation">Confirmation</label><input id="confirmation" name="confirmation" required pattern="DELETE" autocomplete="off" /><button class="button danger" type="submit">Permanently delete account</button></form>`,
    );
  }
  return documentLayout(
    "Delete account · Splidly",
    `<h1>Delete your account</h1>
     <p>Sign in with the same provider you use in Splidly. You’ll be returned here to confirm deletion.</p>
     <button class="button" onclick="signIn('google')">Continue with Google</button>
     <button class="button secondary" onclick="signIn('apple')">Continue with Apple</button>
     <script${scriptNonce ? ` nonce="${escapeHtml(scriptNonce)}"` : ""}>
       async function signIn(provider) {
         const response = await fetch('/api/auth/sign-in/social', {
           method: 'POST',
           credentials: 'include',
           headers: { 'content-type': 'application/json' },
           body: JSON.stringify({ provider, callbackURL: '/account/delete' })
         });
         const value = await response.json();
         if (value.url) location.assign(value.url);
         else alert(value.message || 'Could not start sign in');
       }
     </script>`,
  );
}

export function deletionResultPage(
  success: boolean,
  message?: string,
  manualAppleRevocationRequired = false,
): string {
  return documentLayout(
    success ? "Account deleted · Splidly" : "Could not delete · Splidly",
    success
      ? `<h1>Account deleted</h1><p>Your Splidly identity, sign-in connections, sessions, and private cached data have been removed.</p>${manualAppleRevocationRequired ? "<p>Splidly could not automatically revoke its Apple authorization. Remove Splidly manually in your Apple Account’s Sign in with Apple settings.</p>" : ""}`
      : `<h1>Account not deleted</h1><p>${escapeHtml(message ?? "Please try again.")}</p>`,
  );
}
