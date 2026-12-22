// Ad attribution kept across page changes until the lead form is submitted.
const STORAGE_KEY = "ec_utm";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
const UTM_MAX = 120;
const LONG_MAX = 500;

type UtmKey = (typeof UTM_KEYS)[number];

export type StoredUtm = Partial<Record<UtmKey, string>> & {
  fbclid?: string;
  landing_page?: string;
  ts?: number;
};

export type LeadAttribution = Record<UtmKey, string | null> & {
  fbclid: string | null;
  referrer: string | null;
  landing_url: string;
};

const clean = (value: unknown, max: number): string | undefined => {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
};

function fromUrl(): StoredUtm | null {
  const params = new URLSearchParams(window.location.search);
  const found: StoredUtm = {};
  for (const key of UTM_KEYS) {
    const value = clean(params.get(key), UTM_MAX);
    if (value) found[key] = value;
  }
  const fbclid = clean(params.get("fbclid"), LONG_MAX);
  if (fbclid) found.fbclid = fbclid;
  return Object.keys(found).length ? found : null;
}

function fromStorage(): StoredUtm | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const stored: StoredUtm = {};
    for (const key of UTM_KEYS) {
      const value = clean(parsed[key], UTM_MAX);
      if (value) stored[key] = value;
    }
    const fbclid = clean(parsed.fbclid, LONG_MAX);
    if (fbclid) stored.fbclid = fbclid;
    const landing = clean(parsed.landing_page, LONG_MAX);
    if (landing) stored.landing_page = landing;
    if (typeof parsed.ts === "number") stored.ts = parsed.ts;
    return stored;
  } catch {
    return null;
  }
}

/** New UTMs replace the saved set; a URL without UTMs never erases them. */
function merge(stored: StoredUtm | null, current: StoredUtm | null): StoredUtm | null {
  if (!current) return stored;
  const page = window.location.href.slice(0, LONG_MAX);
  const hasUtm = UTM_KEYS.some((key) => current[key]);
  if (hasUtm || !stored) return { ...current, landing_page: page, ts: Date.now() };
  return { ...stored, fbclid: current.fbclid, landing_page: stored.landing_page ?? page };
}

export function captureUtm(): void {
  try {
    const current = fromUrl();
    if (!current) return;
    const next = merge(fromStorage(), current);
    if (next) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage may be unavailable in private or restricted browsers.
  }
}

export function readLeadAttribution(): LeadAttribution {
  let saved: StoredUtm | null = null;
  try {
    saved = merge(fromStorage(), fromUrl());
  } catch {
    saved = null;
  }
  return {
    utm_source: saved?.utm_source ?? null,
    utm_medium: saved?.utm_medium ?? null,
    utm_campaign: saved?.utm_campaign ?? null,
    utm_content: saved?.utm_content ?? null,
    utm_term: saved?.utm_term ?? null,
    fbclid: saved?.fbclid ?? null,
    referrer: document.referrer ? document.referrer.slice(0, LONG_MAX) : null,
    landing_url: saved?.landing_page ?? window.location.href.slice(0, LONG_MAX),
  };
}
