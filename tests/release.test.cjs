const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const path = require('node:path');
const page = readFileSync(path.join(__dirname,'../johoku-game.html'),'utf8');
test('the offline release embeds the client and art, never the credential handler or storage credentials',()=>{
  for(const text of ['JohokuSaves.create','>新規ゲーム</button>',
    ...['motherArt','artClassArt','englishArt','archeryArt','judoArt','budoArt','omuraArt','mentorArt','geographyArt','makeoverArt','haruoArt','magaraArt','yosanArt','otsukaArt','sazaeArt'].map(id=>'<img id="'+id+'" src="data:image/webp;base64,')])
    assert.equal(page.includes(text),true,text);
  for(const text of ['BLOB_READ_WRITE_TOKEN','vercel_blob_rw_','private.blob.vercel-storage','passwordKey(','__Host-johoku=', 'オカ','根上先生','近藤先生','サザエさん','入部印パンチ','negamiArt','<script src='])
    assert.equal(page.includes(text),false,text);
});
test('only the bundled scripts can run in the single-file game, including on the account screen',()=>{
  const csp=page.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
  assert.ok(csp&&csp.includes("script-src 'sha256-")&&!csp.includes("'unsafe-inline'"));
  const scripts=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scripts.length>10);
  const hashes=scripts.map(([,script])=>createHash('sha256').update(script.replace(/\r\n?/g,'\n')).digest('base64'));
  assert.deepEqual([...csp.matchAll(/'sha256-([^']+)'/g)].map(match=>match[1]),hashes);
});
test('Vercel only serves the standalone file as static output and protects the account endpoint',()=>{
  const config=require('../vercel.json');
  assert.equal(config.outputDirectory,'dist');
  assert.equal(config.buildCommand.includes('johoku-game.html dist/index.html'),true);
  assert.equal(typeof require('../api/saves.js'),'function');
  const headers=config.headers.flatMap(h=>h.headers);
  assert.ok(headers.some(h=>h.key==='Content-Security-Policy'&&h.value.includes("frame-ancestors 'none'")));
  // A blanket no-referrer policy also strips Origin from same-site POSTs in
  // WebKit and Firefox. Preserve it only for requests to the game itself.
  assert.equal(headers.find(h=>h.key==='Referrer-Policy')?.value,'same-origin');
});

test('the play guide describes the actual courtyard hall, right blackboard, aisle layout and graphics control',()=>{
  for(const t of ['中庭','４列','右の黒板','全景','軽量表示にする'])assert.ok(page.includes(t),t);
  assert.ok(!page.includes('左右に歩けば別の教室、両端には階段'));
});

test('the public story has its own school name and station reading while retaining old save keys',()=>{
  assert.ok(page.includes('<h1 id="gameTitle">J北学園</h1>'));
  for(const name of ['J-Poku','カミイタバシ','johoku.rokunen.v1','J北祭'])assert.ok(page.includes(name),name);
  assert.ok(!/城\s*北|JOHOKU\b|KAMI-ITABASHI|Ueitabashi/.test(page),'no old tower or festival lettering in the offline copy');
});
