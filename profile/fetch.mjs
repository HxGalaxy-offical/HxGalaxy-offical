import { readFile, writeFile, mkdir } from 'node:fs/promises';

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('No GITHUB_TOKEN set, so nothing was fetched. Cards will use sample data.');
  process.exit(0);
}
const { username } = JSON.parse(await readFile(new URL('config.json', import.meta.url)));

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'User-Agent': 'profile-cards' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json));
  return json.data;
}

const { user } = await gql(`query($login:String!){ user(login:$login){
  followers{totalCount} pullRequests{totalCount} issues{totalCount}
  contributionsCollection{
    totalCommitContributions
    contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount weekday } } }
  }
}}`, { login: username });

const repos = [];
let after = null, total = 0;
do {
  const page = (await gql(`query($login:String!,$after:String){ user(login:$login){
    repositories(first:100, after:$after, ownerAffiliations:OWNER, privacy:PUBLIC, isFork:false){
      totalCount pageInfo{hasNextPage endCursor}
      nodes{ stargazerCount languages(first:100){ edges{ size node{name color} } } }
    }
  }}`, { login: username, after })).user.repositories;
  total = page.totalCount;
  repos.push(...page.nodes);
  after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
} while (after);

const sizes = {};
for (const repo of repos)
  for (const { size, node } of repo.languages.edges) {
    sizes[node.name] ??= { name: node.name, color: node.color, size: 0 };
    sizes[node.name].size += size;
  }

const calendar = user.contributionsCollection.contributionCalendar;
const data = {
  commits: user.contributionsCollection.totalCommitContributions,
  pullRequests: user.pullRequests.totalCount,
  issues: user.issues.totalCount,
  stars: repos.reduce((n, r) => n + r.stargazerCount, 0),
  repos: total,
  followers: user.followers.totalCount,
  languages: Object.values(sizes).sort((a, b) => b.size - a.size),
  total: calendar.totalContributions,
  weeks: calendar.weeks.map(w => w.contributionDays.map(d => ({ date: d.date, count: d.contributionCount, weekday: d.weekday }))),
};
await mkdir(new URL('data/', import.meta.url), { recursive: true });
await writeFile(new URL('data/github.json', import.meta.url), JSON.stringify(data, null, 1));
console.log('Saved profile/data/github.json');
