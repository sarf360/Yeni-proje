import {client,batch,persist} from './radar-v2.mjs';
const {GTR_KEY,GTR_EMAIL,GTR_PASSWORD,GTR_ALLOWED_HOSTS=''}=process.env;
const allowed=new Set(GTR_ALLOWED_HOSTS.split(',').map(x=>x.trim()).filter(Boolean));
if(!GTR_KEY||!GTR_EMAIL||!GTR_PASSWORD||!allowed.size)throw Error('Missing collector configuration');
const auth=await client(GTR_KEY)('/auth/v1/token?grant_type=password',{method:'POST',body:{email:GTR_EMAIL,password:GTR_PASSWORD}});
if(auth.user?.app_metadata?.gtr_role!=='admin')throw Error('Admin required');
const api=client(GTR_KEY,auth.access_token);
try{
 const sources=await api('/rest/v1/sources?enabled=eq.true&collection_mode=eq.json_feed&select=*&limit=20');
 for(const s of sources){
 const start=new Date().toISOString();let result,error;
 try{
 const u=new URL(s.feed_url);
 if(u.protocol!=='https:'||u.username||u.password||u.port||!allowed.has(u.hostname))throw Error('Feed host not allowlisted');
 const r=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(15000),headers:{Accept:'application/json'}});
 if(!r.ok)throw Error('Feed HTTP '+r.status);
 const reader=r.body.getReader();let size=0;const chunks=[];
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2000000){await reader.cancel();throw Error('Feed too large')}chunks.push(value)}
 const raw=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 const items=Array.isArray(raw)?raw:raw.items;
 if(!Array.isArray(items))throw Error('Unsupported feed schema');
 const {rows,errors}=batch(items.slice(0,500).map(x=>({title:x.title,country:x.country||s.default_country||'unknown',sector:x.sector||s.default_sector||'unknown',source_url:x.source_url||x.url||x.external_url,published_at:x.published_at||x.date_published,description:x.description||x.summary||x.content_text})),s.id);
 const saved=await persist(api,rows);result={source_id:s.id,received:items.length,inserted:saved.length,rejected:errors.length,duplicates:rows.length-saved.length};
 }catch(e){error=e.message;process.exitCode=1}
 await api('/rest/v1/agent_runs',{method:'POST',body:{agent_name:'json_feed_collector',status:error?'failed':'completed',started_at:start,finished_at:new Date().toISOString(),result:result||{source_id:s.id},error:error||null}});
 }
}finally{await api('/auth/v1/logout',{method:'POST'})}
