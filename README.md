# jobscrape

> A fast, type-safe TypeScript library that aggregates job postings from popular job boards in a single call.

[![Node](https://img.shields.io/badge/node-%E2%89%A520.0.0-green)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/license-MIT-lightgrey)](LICENSE)

`jobscrape` lets you search **LinkedIn**, **Indeed**, **Glassdoor**, **ZipRecruiter**, **Google Jobs**, **Naukri**, **Bayt**, and **BDJobs** concurrently and returns a single, normalized array of jobs you can drop straight into Excel/JSON/CSV/your database.

It ships with:
- ⚡ **Concurrent scraping** of all sites in one call
- 🌍 **70+ countries** supported (Indeed)
- 💸 **Salary normalization** + multi-currency support
- 🛡️ **Proxy rotation** (HTTP, HTTPS, SOCKS) with retry/backoff
- 📊 **One-line Excel export** via the bundled demo script
- 🇮🇳 **India / Delhi-first defaults** in the demo (configurable)
- 🧱 Strong TypeScript types end-to-end

---

## 📦 Installation

```bash
git clone <your-repo-url> jobscrape
cd jobscrape
npm install
```

> **Requires Node.js ≥ 20.0.0**

---

## 🚀 Quick start

### A) Programmatic API

```ts
import { scrapeJobs } from './src';

const jobs = await scrapeJobs({
  siteName: ['linkedin', 'indeed'],
  searchTerm: 'software engineer',
  location: 'Delhi, India',
  resultsWanted: 10,
  countryIndeed: 'india',
});

console.log(`Found ${jobs.length} jobs`);
for (const j of jobs) {
  console.log(`[${j.site}] ${j.title} @ ${j.company}`);
  console.log(`  ${j.jobUrl}`);
}
```

### B) One-command Excel export (CLI demo)

```bash
# defaults: "software engineer" in Delhi, India, 10 jobs/site → output/jobs_*.xlsx
npm run scrape

# custom: term, location, count
npm run scrape -- "data scientist" "Bangalore, India" 15
npm run scrape -- "frontend developer" "Mumbai, India" 20
```

Each run produces a timestamped `.xlsx` under `output/` containing:

| Site | Job Title | Job Link | Company | Location | Date Posted | Job Type | Is Remote | Original Currency | Min/Max (orig) | **Min/Max (INR)** | Interval | Direct URL |

Salaries quoted in USD/EUR/GBP/CAD/AUD/SGD/AED are auto-converted to **₹ INR** using approximate FX rates defined at the top of [scripts/run-demo.ts](scripts/run-demo.ts).

---

## 🧰 Scripts

| Command | Purpose |
|---|---|
| `npm run scrape` | Run the bundled demo: scrape + console output + Excel export |
| `npm run build` | Build CJS + ESM + `.d.ts` into `dist/` (via `tsup`) |
| `npm run dev` | Watch-mode build |
| `npm test` | Run the Jest unit-test suite (61 tests, no network) |
| `npm run test:watch` | Re-run tests on file change |
| `npm run test:coverage` | Generate a coverage report |
| `npm run lint` / `lint:fix` | Lint with ESLint + `@typescript-eslint` |

---

## ⚙️ `scrapeJobs(options)` — full reference

```ts
type ScrapeJobsOptions = {
  // Sites to scrape. If omitted, defaults to ['linkedin', 'indeed'].
  siteName?: 'linkedin' | 'indeed' | Site | (string | Site)[];

  searchTerm?: string;        // What to search for
  location?: string;          // City / state / country (free text)
  distance?: number;          // Search radius (miles), default 50
  isRemote?: boolean;
  jobType?: 'fulltime' | 'parttime' | 'contract' | 'internship' | string;
  easyApply?: boolean;        // LinkedIn / Indeed apply-on-platform filter

  resultsWanted?: number;     // Per site, default 15
  offset?: number;            // Skip N jobs
  hoursOld?: number;          // Only jobs newer than N hours

  countryIndeed?: string;     // 'india', 'usa', 'uk', 'germany', … default 'usa'
  descriptionFormat?: 'markdown' | 'html' | 'plain';  // default 'markdown'
  enforceAnnualSalary?: boolean;                      // hourly/monthly → yearly

  // LinkedIn extras
  linkedinFetchDescription?: boolean;  // adds 1 request per job, slower but richer
  linkedinCompanyIds?: number[];

  // Networking
  proxies?: string | string[];   // 'user:pass@host:port' | 'http://…' | 'socks5://…'
  caCert?: string;               // path to a PEM file trusted for TLS
  userAgent?: string;            // override UA string

  verbose?: 0 | 1 | 2 | 3;       // ERROR | WARN | INFO | DEBUG (default INFO)
};
```

Each scraper failure is logged and **skipped**, never aborting the whole run (uses `Promise.allSettled` internally).

### Returned `JobData`

A flat row-style object — perfect for spreadsheets/JSON. Selected fields:

| Field | Notes |
|---|---|
| `id`, `site`, `jobUrl`, `jobUrlDirect` | Identification + link |
| `title`, `company`, `location`, `datePosted` | Core info |
| `description`, `jobType`, `isRemote` | Body + filters |
| `salarySource`, `interval`, `minAmount`, `maxAmount`, `currency` | Compensation |
| `jobLevel`, `jobFunction` (LinkedIn) | Seniority / function |
| `companyIndustry`, `companyLogo`, `companyAddresses`, `companyNumEmployees`, `companyRevenue`, `companyDescription` (Indeed/LinkedIn) | Employer profile |
| `skills`, `experienceRange`, `companyRating`, `companyReviewsCount`, `vacancyCount`, `workFromHomeType` (Naukri) | India-specific |

See [src/index.ts](src/index.ts) for the full type.

---

## 🌐 Supported job boards

| Board | Status | Notes |
|---|---|---|
| **LinkedIn** | ✅ Working | Global. Rate-limits hard ~page 10 — use proxies for big scrapes |
| **Indeed** | ✅ Working | 65+ countries via `countryIndeed`. GraphQL API, very stable |
| **Naukri** | ✅ Working | India-only, returns extra fields |
| **Google Jobs** | ⚠️ Partial | Bot-detection may yield 0 results |
| **Glassdoor** | ⚠️ Often blocked | 403 without TLS spoofing — try residential proxies |
| **ZipRecruiter** | ⚠️ Often blocked | US/CA only + 403 without TLS spoofing |
| **Bayt** | ⚠️ Often blocked | Middle East focus + 403 without TLS spoofing |
| **BDJobs** | ⚠️ Partial | Bangladesh; selector updates may be needed |

---

## 🌍 Indeed country support

Pass `countryIndeed: '<name>'` (case-insensitive). 70+ countries are mapped to the right Indeed domain + API code in [src/model.ts](src/model.ts) (`COUNTRY_CONFIG`):

`india`, `usa`, `uk`, `canada`, `australia`, `germany`, `france`, `spain`, `italy`, `netherlands`, `singapore`, `japan`, `south korea`, `uae`, `saudi arabia`, `brazil`, `mexico`, `argentina`, `philippines`, `indonesia`, `vietnam`, `thailand`, `malaysia` — and many more.

---

## 🛡️ Proxies & TLS

```ts
await scrapeJobs({
  searchTerm: 'engineer',
  proxies: [
    'user:pass@gateway-1.example:8080',
    'socks5://user:pass@gateway-2.example:1080',
  ],
  caCert: '/path/to/corp-ca.pem',  // optional, for self-signed corporate TLS
});
```

- HTTP/HTTPS proxies use `https-proxy-agent`; SOCKS uses `socks-proxy-agent`.
- Requests round-robin across all provided proxies.
- `caCert` PEM is loaded once and trusted for direct connections + HTTPS proxy tunnels.
- Built-in retries with exponential backoff on `429 / 5xx`.

---

## ❓ FAQ

**Q: Indeed returns unrelated roles.**
Indeed searches the description too. Use exact-match quotes and exclusions:

```ts
searchTerm: '"software engineer" (java OR python) -tax -marketing'
```

**Q: I get HTTP 429 from LinkedIn.**
You're rate-limited (typical around the 10th page). Add proxies and/or smaller `resultsWanted`.

**Q: Indeed filters appear ignored.**
Indeed only allows ONE filter group at a time. Pick one of:
- `hoursOld`
- `jobType` + `isRemote`
- `easyApply`

**Q: Glassdoor / ZipRecruiter / Bayt return 403.**
Those boards fingerprint the TLS handshake. Use residential proxies, or run inside a TLS-impersonating runtime.

---

## 🧪 Testing

```bash
npm test                # 61 unit tests, no network
npm run test:coverage   # coverage report
npx ts-node test/_custom/performance/benchmark.ts   # live benchmark (network)
```

Integration tests under [test/_custom/integration/](test/_custom/integration/) hit the live sites and are skipped by default.

---

## 🏗️ Architecture (one-liner)

```
scrapeJobs(options)  →  fan out to N Scraper classes (Promise.allSettled)
                    →  each returns JobPost[]
                    →  flatten + sort → JobData[]
```

| Layer | File |
|---|---|
| Public API + orchestration | [src/index.ts](src/index.ts) |
| Shared types/enums/country table | [src/model.ts](src/model.ts) |
| HTTP session, proxy, salary parser, logger | [src/util.ts](src/util.ts) |
| Custom errors | [src/exception.ts](src/exception.ts) |
| Per-site scrapers | [src/linkedin/](src/linkedin), [src/indeed/](src/indeed), [src/glassdoor/](src/glassdoor), [src/google/](src/google), [src/naukri/](src/naukri), [src/ziprecruiter/](src/ziprecruiter), [src/bayt/](src/bayt), [src/bdjobs/](src/bdjobs) |
| Demo / Excel export | [scripts/run-demo.ts](scripts/run-demo.ts) |

Each per-site folder has the same shape: `index.ts` (Scraper class), `constant.ts` (URLs/headers/queries), `util.ts` (parse helpers).

---

## 🧩 Adding a new job board

1. Create `src/<site>/index.ts` exporting a class that implements the `Scraper` interface.
2. Add it to the `Site` enum in `src/model.ts`.
3. Register it in `SCRAPER_MAPPING` and `mapStrToSite`.
4. Add an exception class in `src/exception.ts`.
5. Re-export from `src/index.ts`.

A minimal skeleton:

```ts
import { Scraper, ScraperInput, JobResponse, Site } from '../model';

export class MySite implements Scraper {
  site = Site.MY_SITE;
  proxies?: string[]; caCert?: string; userAgent?: string;
  constructor(o: { proxies?: string[]; caCert?: string; userAgent?: string } = {}) {
    Object.assign(this, o);
  }
  async scrape(input: ScraperInput): Promise<JobResponse> {
    // 1. build request  2. paginate  3. parse  4. return { jobs }
    return { jobs: [] };
  }
}
```

---

## 📝 License

[MIT](LICENSE)
