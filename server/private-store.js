'use strict';
// Vercel Blob REST v13. No redirects with credentials, no cached reads, and never
// replace an existing object unless we still hold the version we just read.
function privateStore(token=process.env.BLOB_READ_WRITE_TOKEN,prefix='johoku/v1',request=fetch){
  const store=token?.split('_')[3];
  const path=name=>prefix+'/'+name+'.json';
  const options=()=> {
    if(!store||!/^[a-zA-Z0-9]+$/.test(store))throw Error('Private storage is not configured');
    return {headers:{authorization:'Bearer '+token},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)};
  };
  return {
    async get(name){
      const init=options();
      // A compressed response carries a weak ETag which cannot be used for If-Match.
      init.headers['accept-encoding']='identity';
      const r=await request('https://'+store+'.private.blob.vercel-storage.com/'+path(name)+'?cache=0',init);
      if(r.status===404)return null;
      const tag=r.headers.get('etag');
      if(!r.ok||!tag||tag.startsWith('W/'))throw Error('Private read failed');
      return {tag,value:await r.json()};
    },
    async put(name,value,tag){
      const body=JSON.stringify(value);
      const init=options();
      Object.assign(init.headers,{
        'x-api-version':'13','x-vercel-blob-store-id':store,'x-vercel-blob-access':'private',
        'x-content-type':'application/json','x-content-length':String(Buffer.byteLength(body)),
        'x-add-random-suffix':'0','x-allow-overwrite':tag?'1':'0',
        'x-api-blob-request-id':store+':'+Date.now()+':'+Math.random(),'x-api-blob-request-attempt':'0'
      });
      if(tag)init.headers['x-if-match']=tag;
      const query=new URLSearchParams({pathname:path(name)});
      const r=await request('https://vercel.com/api/blob/?'+query,{...init,method:'PUT',body});
      if(r.status===412)return false;
      if(!r.ok||!(await r.json()).etag)throw Error('Private write failed');
      return true;
    }
  };
}
module.exports={privateStore};
