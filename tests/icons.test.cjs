const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { join } = require('node:path');

const host = {};
runInNewContext(readFileSync(join(__dirname, '../icons.js'), 'utf8'), host);
const icon = host.JohokuIcon;
const melee = ['fist', 'meleeRuler', 'meleeBroom'];

test('each melee button has a self-contained icon that can repeat in the offline inventory', () => {
  for (const id of melee) {
    const svg = icon(id);
    assert.match(svg, /^<svg\b[^>]*viewBox="0 0 40 40"/, id);
    assert.match(svg, /aria-hidden="true"/, id);
    assert.match(svg, /<path\b/, id);
    assert.doesNotMatch(svg, /\b(?:id|href)=|url\(|NaN|undefined/, id);
  }
});

test('melee choices have their own artwork separate from the martial arts ally and rare ruler', () => {
  const buttons = [...melee, 'shorinji', 'ruler'];
  assert.equal(new Set(buttons.map(icon)).size, buttons.length);
});
