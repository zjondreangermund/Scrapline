// Open the existing garage automatically; create a fresh session only when
// the server explicitly reports no signed-in garage. Recovery stays in Settings.
export async function resolveGarageSetup({doc,request}){
 const welcome=doc.getElementById('garage-welcome');if(welcome)welcome.hidden=true;
 let current=await request('/api/garage',{allowMissing:true});
 if(current?.setupComplete)return current;
 if(!current)current=await request('/api/garage/session',{method:'POST',body:{}});
 if(current?.setupComplete)return current;
 return request('/api/garage/setup',{method:'POST',body:{}});
}
