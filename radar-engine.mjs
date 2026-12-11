// GTR intake v1: pure functions, no network or credentials.
export function normalize(raw) {
  const clean = v => String(v ?? '').trim().replace(/\s+/g,' ');
  const title=clean(raw.title), country=clean(raw.country), sector=clean(raw.sector);
  if (!title || !country || !sector) throw new Error('Title, country and sector required');
  const url=new URL(raw.source_url);
  if (!['https:','http:'].includes(url.protocol) || url.username || url.password) throw new Error('Invalid source URL');
  url.hash='';
  for(const k of [...url.searchParams.keys()]) if (/^(utm_|fbclid$|gclid$)/i.test(k)) url.searchParams.delete(k);
  url.searchParams.sort();
  const published=raw.published_at ? new Date(raw.published_at) : null;
  if(published && !Number.isFinite(published.getTime())) throw new Error('Invalid publication date');
  return {title,country,sector,source_url:url.href,published_at:published?.toISOString() ?? null,description:clean(raw.description),status:'pending_review'};
}
export function deduplicate(rows) {
  const seen=new Set(), accepted=[], rejected=[];
  for(const raw of rows) {
    try {
      const row=normalize(raw);
      const key=JSON.stringify([row.source_url,row.title.toLowerCase(),row.country.toLowerCase()]);
      if(seen.has(key)) {rejected.push({reason:'duplicate',raw});continue;}
      seen.add(key);accepted.push(row);
    } catch(e) {rejected.push({reason:e.message,raw});}
  }
  return {accepted,rejected};
}
export function completeness(row) {
  return 40 + (row.published_at ? 20 : 0) + (row.description.length>=80 ? 20 : 0) + (row.description.length>=200 ? 20 : 0);
}
// Completeness is not buyer verification or purchase probability.
