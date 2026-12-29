const test = require('node:test');
const assert = require('node:assert/strict');
const { privateStore } = require('../server/private-store.js');

test('private reads bypass stale caches and both creation and conditional updates fail closed',async()=>{
  let call=null;
  const mock=async(url,init)=>{
    call={url,init};
    if(init.method==='PUT')return new Response(null,{status:412});
    return Response.json({game:1},{headers:{etag:'"abc"'}});
  };
  const store=privateStore('vercel_blob_rw_STORE_dummytoken','test',mock);
  assert.deepEqual(await store.get('index'),{tag:'"abc"',value:{game:1}});
  assert.equal(call.url,'https://STORE.private.blob.vercel-storage.com/test/index.json?cache=0');
  assert.equal(call.init.cache,'no-store');
  // Larger saves are compressed by default and their W/ ETag cannot be used
  // in a conditional PUT, even though small test documents work.
  assert.equal(call.init.headers['accept-encoding'],'identity');
  assert.equal(await store.put('index',{game:2},'"abc"'),false);
  assert.equal(call.init.headers['x-vercel-blob-access'],'private');
  assert.equal(call.init.headers['x-if-match'],'"abc"');
  assert.equal(call.init.headers['x-allow-overwrite'],'1');
  await store.put('players/123',{game:1});
  assert.equal(call.init.headers['x-allow-overwrite'],'0');
  assert.ok(!('x-if-match' in call.init.headers));
  assert.equal(call.init.redirect,'error');
});
test('missing credentials, forbidden reads or missing tags must never turn into empty or unguarded saves',async()=>{
  await assert.rejects(privateStore('').get('index'));
  const fake=response=>privateStore('vercel_blob_rw_STORE_x','test',async()=>response);
  await assert.rejects(fake(Response.json({})).get('index'));
  await assert.rejects(fake(new Response(null,{status:403})).get('index'));
  assert.equal(await fake(new Response(null,{status:404})).get('index'),null);
  await assert.rejects(fake(new Response(null,{status:500})).put('index',{}));
});
