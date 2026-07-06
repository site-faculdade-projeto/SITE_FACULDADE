const fs = require('fs');
const path = require('path');
const db = require('./database');

const LOG_PATH = path.resolve(__dirname, '..', '.dbg', 'trae-debug-log-brand-marquee-click.ndjson');

function readLogs() {
  if (!fs.existsSync(LOG_PATH)) {
    return [];
  }

  return fs
    .readFileSync(LOG_PATH, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

async function readShowcaseState() {
  const [rows] = await db.query('SELECT category_showcases AS categoryShowcases FROM site_settings LIMIT 1');
  const raw = rows?.[0]?.categoryShowcases || '[]';
  const showcases = JSON.parse(raw);

  return showcases
    .map((showcase) => ({
      id: showcase?.id || '',
      name: showcase?.name || '',
      active: showcase?.active !== false,
      brandCarouselEnabled: !!showcase?.brandCarousel?.enabled,
      displayMode: showcase?.brandCarousel?.displayMode || '',
      slides: (Array.isArray(showcase?.brandCarousel?.slides) ? showcase.brandCarousel.slides : []).map((slide) => ({
        id: slide?.id || '',
        alt: slide?.alt || '',
        label: slide?.label || '',
        image: slide?.image || '',
        productIds: Array.isArray(slide?.productIds) ? slide.productIds : []
      }))
    }))
    .filter((showcase) => showcase.slides.length > 0 || showcase.brandCarouselEnabled);
}

async function main() {
  const showcaseState = await readShowcaseState();
  const logs = readLogs();
  const recentLogs = logs.slice(-30).map((entry) => ({
    ts: entry.ts,
    hypothesisId: entry.hypothesisId,
    msg: entry.msg,
    data: entry.data
  }));

  console.log(JSON.stringify({
    showcaseState,
    logFile: LOG_PATH,
    totalLogs: logs.length,
    recentLogs
  }, null, 2));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
