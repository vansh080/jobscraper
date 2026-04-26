import * as fs from 'fs';
import * as path from 'path';
import * as XLSX from 'xlsx';
import { scrapeJobs, JobData } from '../src/index';

// === Config ===========================================================
const DEFAULT_LOCATION = 'Delhi, India';
const DEFAULT_SEARCH = 'software engineer';
const DEFAULT_RESULTS = 10;

// Approx FX rates → INR. Adjust as needed; used to normalize non-INR salaries.
const FX_TO_INR: Record<string, number> = {
  INR: 1,
  USD: 83,
  EUR: 90,
  GBP: 105,
  CAD: 61,
  AUD: 55,
  SGD: 62,
  AED: 22,
};

function toINR(amount: number | null, currency: string | null): number | null {
  if (amount == null) return null;
  const cur = (currency ?? 'INR').toUpperCase();
  const rate = FX_TO_INR[cur];
  if (!rate) return null; // unknown currency → leave blank in INR column
  return Math.round(amount * rate);
}

function inrFmt(n: number | null): string {
  if (n == null) return '';
  return '₹' + n.toLocaleString('en-IN');
}

// === Run ==============================================================
(async () => {
  const args = process.argv.slice(2);
  const searchTerm = args[0] ?? DEFAULT_SEARCH;
  const location = args[1] ?? DEFAULT_LOCATION;
  const resultsWanted = Number(args[2] ?? DEFAULT_RESULTS);

  console.log(`🔎  Searching "${searchTerm}" in "${location}" (${resultsWanted} per site)…\n`);
  const start = Date.now();

  const jobs: JobData[] = await scrapeJobs({
    siteName: ['indeed', 'linkedin'],
    searchTerm,
    location,
    resultsWanted,
    countryIndeed: 'india',
    verbose: 2,
  });

  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  console.log(`\n=== Found ${jobs.length} jobs in ${elapsed}s ===\n`);

  // ---- Console output ------------------------------------------------
  for (const j of jobs) {
    const minInr = toINR(j.minAmount, j.currency);
    const maxInr = toINR(j.maxAmount, j.currency);
    const salary =
      minInr && maxInr
        ? `  💰 ${inrFmt(minInr)} – ${inrFmt(maxInr)} / ${j.interval ?? 'yearly'}` +
          (j.currency && j.currency !== 'INR' ? `  (orig ${j.currency} ${j.minAmount}-${j.maxAmount})` : '')
        : '';
    console.log(`[${j.site}] ${j.title} @ ${j.company ?? 'n/a'} — ${j.location ?? 'n/a'}`);
    if (salary) console.log(salary);
    console.log(`  🔗 ${j.jobUrl}\n`);
  }

  // ---- Excel output --------------------------------------------------
  const rows = jobs.map((j) => {
    const minInr = toINR(j.minAmount, j.currency);
    const maxInr = toINR(j.maxAmount, j.currency);
    return {
      Site: j.site,
      'Job Title': j.title,
      'Job Link': j.jobUrl,
      Company: j.company ?? '',
      Location: j.location ?? '',
      'Date Posted': j.datePosted ?? '',
      'Job Type': j.jobType ?? '',
      'Is Remote': j.isRemote ?? '',
      'Original Currency': j.currency ?? '',
      'Min (orig)': j.minAmount ?? '',
      'Max (orig)': j.maxAmount ?? '',
      'Min (INR)': minInr ?? '',
      'Max (INR)': maxInr ?? '',
      Interval: j.interval ?? '',
      'Direct URL': j.jobUrlDirect ?? '',
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 10 }, { wch: 50 }, { wch: 60 }, { wch: 25 }, { wch: 25 },
    { wch: 12 }, { wch: 14 }, { wch: 10 }, { wch: 8 },  { wch: 12 },
    { wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 10 }, { wch: 60 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Jobs');

  const outDir = path.join(process.cwd(), 'output');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const safeTerm = searchTerm.replace(/[^a-z0-9]+/gi, '_').toLowerCase();
  const file = path.join(outDir, `jobs_${safeTerm}_${ts}.xlsx`);

  XLSX.writeFile(wb, file);
  console.log(`📊  Excel saved → ${path.relative(process.cwd(), file)}`);
})().catch((e) => {
  console.error('Failed:', e);
  process.exit(1);
});
