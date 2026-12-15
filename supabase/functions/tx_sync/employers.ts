export const NOT_AN_EMPLOYER =
  /^(NOT[ -]?EMPLOYED|UNEMPLOYED|NONE|NO EMPLOYER|NULL|N\/?A|NOT APPLICABLE|UNKNOWN|SELF[ -]?EMPLOYED|SELF|RETIRED|HOMEMAKER|STUDENT|INFORMATION REQUESTED.*|REQUESTED|BEST EFFORTS.*|-+)$/i;

export const LEGAL_ENDINGS = ["LLC", "LLP", "LLLP", "PLLC", "LP", "INC", "INCORPORATED", "CORP", "CORPORATION", "CO", "LTD", "LIMITED", "PC"];

const endings = new Set(LEGAL_ENDINGS);

export function isEmployer(name: string | null | undefined): name is string {
  if (!name) return false;
  const text = name.trim().replace(/[.,]+$/, "").replace(/\s+/g, " ");
  return text !== "" && !NOT_AN_EMPLOYER.test(text);
}

export function employerKey(name: string) {
  const words = name
    .toUpperCase()
    .replace(/[.'’-]/g, "")
    .replace(/&/g, " AND ")
    .replace(/[^A-Z0-9 ]+/g, " ")
    .split(" ")
    .filter(Boolean);
  if (words.length > 1 && words[0] === "THE") words.shift();
  while (words.length > 1 && endings.has(words[words.length - 1])) words.pop();
  return words.join(" ");
}

export type EmployerTotal = { employer: string; total: number };

export function groupEmployers(rows: Iterable<EmployerTotal>, limit = 10) {
  const groups = new Map<string, { total: number; spellings: Map<string, number> }>();
  for (const row of rows) {
    if (!isEmployer(row.employer) || !Number.isFinite(row.total)) continue;
    const spelling = row.employer.trim().replace(/\s+/g, " ");
    const key = employerKey(spelling);
    const group = groups.get(key) ?? { total: 0, spellings: new Map<string, number>() };
    group.total += row.total;
    group.spellings.set(spelling, (group.spellings.get(spelling) ?? 0) + row.total);
    groups.set(key, group);
  }
  return [...groups.values()]
    .map((group) => ({
      employer: [...group.spellings].reduce((best, next) => (next[1] > best[1] ? next : best))[0],
      total: Math.round(group.total * 100) / 100,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, limit);
}
