// Loads the fetched numbers, or clearly-labelled sample data, and works out streaks.
import { readFile } from 'node:fs/promises';
import { rng } from './lib.mjs';

export async function loadData(publicRepos) {
  try {
    return { ...JSON.parse(await readFile(new URL('data/github.json', import.meta.url))), sample: false };
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    // Until the first fetch, the repo count can come from config; everything else is sample data.
    return { ...sampleData(), ...(publicRepos !== undefined && { repos: publicRepos, reposKnown: true }) };
  }
}

function sampleData() {
  const r = rng('sample'), weeks = [], start = Date.UTC(2025, 11, 28); // fixed, so output never drifts
  let total = 0;
  for (let i = 0; i < 365; i++) {
    const count = (i > 210 && i <= 222) || i > 361 ? 1 + Math.floor(r() * 6) : r() < 0.55 ? 0 : 1 + Math.floor(r() ** 2 * 9);
    total += count;
    if (i % 7 === 0) weeks.push([]);
    weeks.at(-1).push({ date: new Date(start + i * 864e5).toISOString().slice(0, 10), count, weekday: i % 7 });
  }
  return {
    sample: true, commits: 240, pullRequests: 12, issues: 7, stars: 3, repos: 14, followers: 9, total, weeks,
    languages: [['Java', '#b07219', 42], ['JavaScript', '#f1e05a', 27], ['Python', '#3572A5', 18], ['HTML', '#e34c26', 8], ['CSS', '#663399', 5]]
      .map(([name, color, size]) => ({ name, color, size })),
  };
}

export function streaks(days) {
  let run = [], longest = [];
  for (const d of days) {
    run = d.count ? [...run, d] : [];
    if (run.length > longest.length) longest = run;
  }
  // Today may still be empty; that does not break the current streak.
  let end = days.length - 1;
  if (end >= 0 && !days[end].count) end--;
  let start = end;
  while (start >= 0 && days[start].count) start--;
  return { longest, current: days.slice(start + 1, end + 1) };
}
