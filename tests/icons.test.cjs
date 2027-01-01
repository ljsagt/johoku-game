const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { join } = require('node:path');
require('../school.js');

const host = {};
runInNewContext(readFileSync(join(__dirname, '../icons.js'), 'utf8'), host);
const icon = host.JohokuIcon;
const melee = ['fist', 'meleeRuler', 'meleeBroom'];
const skills = ['area', ...Object.keys(JohokuSchool.clubs).map(id => 'skill-' + id)];

test('melee and club buttons can repeat inline graphics in the offline inventory and combat bar', () => {
  for (const id of [...melee, ...skills]) {
    const svg = icon(id);
    assert.match(svg, /^<svg\b[^>]*viewBox="0 0 40 40"/, id);
    assert.match(svg, /aria-hidden="true"/, id);
    assert.match(svg, /<path\b/, id);
    assert.doesNotMatch(svg, /\b(?:id|href)=|url\(|<text\b|NaN|undefined/, id);
  }
});

test('melee choices have their own artwork separate from the martial arts ally and rare ruler', () => {
  const buttons = [...melee, 'shorinji', 'ruler'];
  assert.equal(new Set(buttons.map(icon)).size, buttons.length);
});

test('each personal move and the common sweep are distinct from one another, fists, chalk and the eraser', () => {
  const buttons = [...skills, ...melee, 'chalk', 'wipe', 'door'];
  assert.equal(new Set(buttons.map(icon)).size, buttons.length);
  for(const id of ['sling','eraser','lawyer'])assert.equal(icon(id),'',id+' has no button art');
});
