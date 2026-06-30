// Daily readings loader
// GitHub Pages blocks direct requests to USCCB because of CORS, and the public proxies
// are unreliable. To keep the site stable, we use the built-in fallback readings.

async function fetchDailyReadings(date) {
  // Intentionally avoid third-party fetches here so the static site stays reliable.
  // The caller in index.html will show the embedded fallback readings when this returns null.
  return null;
}

function parseUSCCBReadings(html, sourceUrl) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const readings = [];

  // USCCB uses .content-body or article elements for each reading
  // Try multiple selectors
  const blocks = doc.querySelectorAll('.content-body, .reading, article.reading');

  if (blocks.length === 0) {
    // Try generic approach: look for headings followed by text
    const headings = doc.querySelectorAll('h2, h3, h4');
    headings.forEach(h => {
      const label = h.textContent.trim();
      if (!label) return;
      let text = '';
      let ref = '';
      let el = h.nextElementSibling;
      while (el && !['H2','H3','H4'].includes(el.tagName)) {
        if (el.tagName === 'P' || el.tagName === 'DIV') {
          const t = el.textContent.trim();
          if (!ref && t.match(/^[A-Z0-9].*:\d/)) ref = t;
          else text += t + '\n\n';
        }
        el = el.nextElementSibling;
      }
      if (text) readings.push({ label, ref: ref || label, text: text.trim() });
    });
  } else {
    blocks.forEach(block => {
      const heading = block.querySelector('h2,h3,h4,h5,.reading-title');
      const label = heading ? heading.textContent.trim() : 'Reading';
      const ref_el = block.querySelector('.reading-ref, cite, .reference, em');
      const ref = ref_el ? ref_el.textContent.trim() : '';
      const paras = block.querySelectorAll('p');
      let text = Array.from(paras).map(p=>p.textContent.trim()).filter(Boolean).join('\n\n');
      if (!text) text = block.textContent.replace(label,'').replace(ref,'').trim();
      readings.push({ label, ref, text });
    });
  }

  return { readings, sourceUrl, fetched: true };
}

// Fallback readings by liturgical date (pre-computed for common dates)
const FALLBACK_READINGS = {
  default: {
    readings: [
      { label: 'Reading I', ref: 'Today\'s First Reading', text: 'Please visit the USCCB website for today\'s complete readings.' },
      { label: 'Responsorial Psalm', ref: 'Psalm', text: 'R. Taste and see the goodness of the Lord.' },
      { label: 'Gospel', ref: 'Today\'s Gospel', text: 'The Word of the Lord. — Thanks be to God.' }
    ],
    sourceUrl: 'https://bible.usccb.org',
    fetched: false
  }
};

window.DailyReadings = { fetchDailyReadings, FALLBACK_READINGS };