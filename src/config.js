// Change this each year (e.g. '2t7_2t8_pics'). Photos live in public/imgs/<TEAM_FOLDER>/
export const TEAM_FOLDER = '2t6_2t7_pics';

// Published CSV link of the "Website" tab (File > Share > Publish to web)
export const TEAM_SHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRReIOEqTWVgnxbDPzhZj-Vgtb9gkb_fOnNR5gJnm6AxXr9WLdxk3kIlFiLKLSY012pwEeAlr7OTHao/pub?gid=1606655681&single=true&output=csv';

export const TEAM_LABEL = TEAM_FOLDER.replace('_pics', '').replace('_', '-').toUpperCase(); // "2T6-2T7"
export const PHOTO_DIR = `/imgs/${TEAM_FOLDER}/`;

// Drive sheet that lists every year. Empty until the club's sheets are shared.
export const ALL_YEARS_SHEET_ID = '';

// Shown when a person has no photo. To use a real image instead, put it in
// public/imgs/placeholder.png and set: export const PLACEHOLDER = '/imgs/placeholder.png';
const placeholderSvg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'>
<rect width='400' height='400' fill='#dbe4f3'/>
<circle cx='200' cy='155' r='70' fill='#9fb2d1'/>
<path d='M60 400c0-95 62-150 140-150s140 55 140 150z' fill='#9fb2d1'/></svg>`;

export const PLACEHOLDER = `data:image/svg+xml,${encodeURIComponent(placeholderSvg)}`;

// Google Analytics measurement ID, such as G-ABC123. Public by design. Empty switches visitor counting off.
export const GA_ID = 'G-4M474Z12Q5';

// Ordering. All public by design: the browser needs them. Secrets stay in the script's properties.
export const ORDERS_URL = 'https://script.google.com/macros/s/AKfycbxon6KgPSYmecqj9rWIInsKpRFIhdDVwG7HSL3LER2GXmkA91nfV3JHG4-GqVqpavy9Pw/exec'; // the Apps Script web app's address
export const CAPTCHA_SITE_KEY = '0x4AAAAAAHKQX8Rd7H1yoSnm'; // Cloudflare Turnstile; blank shows no check
export const PAY_EMAIL = 'ece@skule.ca'; // e-transfers and help
