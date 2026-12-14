#!/usr/bin/env node
// Render the same ordered sources and row renderer as the interactive ledger.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pagePath = path.join(root, 'overlap/index.html');
let page = fs.readFileSync(pagePath, 'utf8');
const original = page;
const sources = [...page.matchAll(/<script src="((?:overlap|relationship)[^"/]+\.js)(?:\?[^"]*)?"><\/script>/g)];
if (!sources.length) throw new Error('Missing overlap sources');
const context = vm.createContext({window: {}, console, document: {querySelectorAll: () => [], querySelector: () => null}});
for (const [, filename] of sources) {
  vm.runInContext(fs.readFileSync(path.join(root, 'overlap', filename), 'utf8'), context, {filename});
}
const start = page.indexOf('    // Canonical primary document links.');
const end = page.indexOf('    const requestedTrack=', start);
if (start < 0 || end < 0) throw new Error('Missing ledger renderer boundaries');
const data = vm.runInContext(page.slice(start, end) + `
  (() => {
    const all = ['physics','ai'].flatMap(allDomainRecords);
    if (all.length !== records.length) throw new Error('Unmapped record domain');
    const physics = domainRecords('physics'), ai = domainRecords('ai');
    const active = [...physics,...ai], dated = active.filter(recordYm);
    const counts = Object.fromEntries([...new Set(active.map(relationship))].map(label =>
      [label, active.filter(r=>relationship(r)===label).length]));
    counts['POTENTIAL ADOPTION'] = active.filter(potentialAdoption).length;
    const groups = ['physics','ai'].map(kind => {
      const rows = allDomainRecords(kind);
      return '<tr><th colspan="7" >' + esc(trackMeta[kind].title) +
        ' · ' + rows.length + ' records (including any controls)</th></tr>\\n' +
        rows.map((r,i)=>rowHtml(r,i+1)).join('\\n');
    });
    return {total:active.length, physics:physics.length, ai:ai.length,
      all:all.length, unique:new Set(all.map(r=>r[2])).size, counts,
      physics9:physics.filter(r=>Number(r[3])>=9).length,
      potential:active.filter(potentialAdoption).length,
      dated:dated.length, after:dated.filter(r=>chronologyOf(r)==='after').length,
      rows:groups.join('\\n'), top:ai.slice(0,10).map((r,i)=>rowHtml(r,i+1)).join('\\n')};
  })()
`, context);
if (!data.all || data.unique !== data.all) throw new Error('Empty or duplicate ledger records');
function replace(pattern, replacement) {
  if (!pattern.test(page)) throw new Error('Missing HTML target: ' + pattern);
  page = page.replace(pattern, () => replacement);
}
replace(/<tbody id="track-body">[\s\S]*?<\/tbody>/,
  '<tbody id="track-body">\n'+data.rows+'\n</tbody>');
replace(/<tbody id="verified-body">[\s\S]*?<\/tbody>/,
  '<tbody id="verified-body">\n'+data.top+'\n</tbody>');
replace(/<h3 id="complete-title">[^<]*<\/h3>/,
  '<h3 id="complete-title">Complete WCT and Recursive AI Drift inventory</h3>');
replace(/<strong id="active-count">[^<]*<\/strong>/,
  '<strong id="active-count">'+data.all+'</strong>');
for (const [key,val] of [['total',data.total],['wct',data.physics],['ai',data.ai]]) {
  replace(new RegExp('<div class="stat-'+key+'"><strong>[^<]*</strong>'),
    '<div class="stat-'+key+'"><strong>'+val+'</strong>');
}
replace(/<div class="stat-wct"><strong>[^<]*<\/strong><span>[^<]*<\/span><small>[^<]*<\/small>/,
  '<div class="stat-wct"><strong>'+data.physics+'</strong><span>WCT / physics / photonics</span><small>'+data.physics9+' score 9.0+</small>');
replace(/<span id="potential-total">[^<]*<\/span>/,'<span id="potential-total">'+data.potential+'</span>');
replace(/<strong id="chronology-total">[^<]*<\/strong>/,'<strong id="chronology-total">'+data.after+' / '+data.dated+'</strong>');
for (const [label,count] of Object.entries(data.counts)) {
  const escaped = label.replace(/[.*+?^\x24{}()|[\]\\]/g, '\\$&');
  replace(new RegExp('data-rel-count="'+escaped+'">[^<]*</strong>'), 'data-rel-count="'+label+'">'+count+'</strong>');
}
for (const [kind,count] of [['physics',data.physics],['ai',data.ai]]) {
  const pattern = new RegExp('(data-track="'+kind+'"[^>]*>[\\s\\S]*?<small>)\\d+ evidence records');
  if (!pattern.test(page)) throw new Error('Missing track tab '+kind);
  page = page.replace(pattern, (_,prefix)=>prefix+count+' evidence records');
}
if (process.argv.includes('--check')) {
  if (page !== original) throw new Error('Static overlap HTML is out of date');
} else fs.writeFileSync(pagePath,page);
console.log('Static overlap inventory: '+data.all+' unique records; '+data.total+' active evidence records; '+data.physics+' physics, '+data.ai+' AI; '+data.potential+' potential adoption.');
