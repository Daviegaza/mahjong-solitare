const { chromium } = require(`${process.env.TEMP}\\mahjong-browser-qa\\node_modules\\playwright-core`);

const sizes = [
  { name: 'small-portrait', width: 320, height: 568 },
  { name: 'standard-portrait', width: 360, height: 740 },
  { name: 'modern-portrait', width: 390, height: 844 },
  { name: 'large-portrait', width: 430, height: 932 },
  { name: 'standard-landscape', width: 740, height: 360 },
  { name: 'large-landscape', width: 844, height: 390 },
];

function rect(el) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) };
}

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
  });
  const results = [];
  for (const size of sizes) {
    const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`console:${msg.text()}`); });
    page.on('pageerror', (error) => errors.push(`page:${error.message}`));
    page.on('requestfailed', (request) => errors.push(`network:${request.url()}`));
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
    const lobby = await page.evaluate(() => {
      const main = document.querySelector('main');
      const nav = document.querySelector('nav');
      const clipped = [...document.querySelectorAll('button, strong, span')]
        .filter((el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
        .slice(0, 8)
        .map((el) => ({ text: el.textContent?.trim().slice(0, 40), class: el.className, cw: el.clientWidth, sw: el.scrollWidth, ch: el.clientHeight, sh: el.scrollHeight }));
      return { main: rectLocal(main), nav: rectLocal(nav), docW: document.documentElement.scrollWidth, clipped };
      function rectLocal(el) { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }; }
    });
    await page.getByRole('button', { name: /play now|continue/i }).first().click();
    await page.waitForSelector('[aria-label="Mahjong solitaire board"]');
    await page.waitForTimeout(600);
    const game = await page.evaluate(() => {
      const q = (fragment) => document.querySelector(`[class*="${fragment}"]`);
      const rectLocal = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }; };
      const tiles = [...document.querySelectorAll('[data-tile-id]')].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
      const union = tiles.length ? { x: Math.min(...tiles.map(r => r.x)), y: Math.min(...tiles.map(r => r.y)), right: Math.max(...tiles.map(r => r.right)), bottom: Math.max(...tiles.map(r => r.bottom)) } : null;
      if (union) { union.w = union.right - union.x; union.h = union.bottom - union.y; for (const key of Object.keys(union)) union[key] = Math.round(union[key]); }
      const actionButtons = [...document.querySelectorAll('button')].filter((el) => /^(Hint|Shuffle|Undo)$/i.test(el.textContent?.trim() || '')).map(rectLocal);
      const clipped = [...document.querySelectorAll('button, strong, small, span')]
        .filter((el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
        .slice(0, 10)
        .map((el) => ({ text: el.textContent?.trim().slice(0, 50), class: el.className, cw: el.clientWidth, sw: el.scrollWidth, ch: el.clientHeight, sh: el.scrollHeight }));
      return {
        docW: document.documentElement.scrollWidth,
        topStack: rectLocal(q('topStack')),
        topBar: rectLocal(q('topBar')),
        mission: rectLocal(q('missionStrip')),
        actions: rectLocal(q('actionDock')),
        board: rectLocal(document.querySelector('[aria-label="Mahjong solitaire board"]')),
        tileUnion: union,
        tileSize: tiles[0] ? { w: Math.round(tiles[0].width), h: Math.round(tiles[0].height) } : null,
        actionButtons,
        clipped,
      };
    });
    results.push({ size, lobby, game, errors });
    await context.close();
  }
  await browser.close();
  process.stdout.write(JSON.stringify(results, null, 2));
})().catch((error) => { console.error(error); process.exit(1); });
