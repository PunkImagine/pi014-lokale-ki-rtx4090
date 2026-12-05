/* fasst aufeinanderfolgende gleiche Tasten in playtest.json zusammen */
const fs = require('fs');
const seq = JSON.parse(fs.readFileSync('playtest.json', 'utf8'));
const out = [];
for (const [k, ms] of seq) {
  const last = out[out.length - 1];
  if (last && last[0] === k && k !== 'Enter') last[1] += ms; else out.push([k, ms]);
}
fs.writeFileSync('playtest.json', JSON.stringify(out) + '\n');
console.log('Eingaben:', seq.length, '->', out.length, '· Dauer(ms):', out.reduce((a, b) => a + b[1], 0));
console.log(JSON.stringify(out));
