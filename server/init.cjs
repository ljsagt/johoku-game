// Run once with the deployment's private BLOB_READ_WRITE_TOKEN. Safe to re-run.
const { privateStore } = require('./private-store.js');
async function init(){
  const store=privateStore();
  if(await store.get('index'))return console.log('Private index already initialized.');
  if(!await store.put('index',{}))throw Error('Initialization conflict');
  if(!await store.get('index'))throw Error('Private index unavailable');
  console.log('Created the private save index.');
}
init().catch(()=>{console.error('Private save storage could not be initialized.');process.exitCode=1;});
