import {normalize,completeness} from './radar-engine.mjs';
export function priority(row){
 const t=(row.title+' '+row.description).normalize('NFKC').toLowerCase();
 const foreign=!/^(tr|tur|turkey|türkiye|turkiye|unknown|belirsiz)$/i.test(row.country);
 const origin=/(from (turkey|türkiye|turkiye)|turkish (supplier|manufacturer|factory|producer)|aus der türkei|de turquie|türkiye.den)/iu.test(t);
 const intent=/(looking for|seeking|need|wanted|rfq|buy|suche|cherche|arıyoruz|aranıyor)/iu.test(t);
 return foreign&&origin&&intent?{turkey_priority:100,priority_reason:'Explicit Turkey sourcing signal; review required'}:foreign&&origin?{turkey_priority:50,priority_reason:'Turkey mention; intent uncertain'}:{turkey_priority:0,priority_reason:'No explicit foreign Turkey sourcing signal'};
}
export function prepare(raw,source_id=null){
 const row=normalize(raw);
 if(row.title.length>500||row.description.length>10000||row.source_url.length>2000)throw Error('Record too long');
 return {...row,...priority(row),status:'new',score:completeness(row),source_id,radar_key:JSON.stringify([row.source_url,row.title.toLowerCase(),row.country.toLowerCase()])};
}
export function batch(input,sourceId=null){
 if(!Array.isArray(input)||input.length>500)throw Error('Expected JSON array, maximum 500 records');
 const rows=[],errors=[],seen=new Set();
 input.forEach((raw,i)=>{try{const r=prepare(raw,sourceId);if(seen.has(r.radar_key))throw Error('Duplicate');seen.add(r.radar_key);rows.push(r)}catch(e){errors.push({index:i,error:e.message})}});
 return {rows,errors};
}
export function client(key,token){
 const base='https://phzqkvkyejygeiatqkfg.supabase.co';
 if(!key.startsWith('sb_publishable_'))throw Error('Publishable key required');
 return async(path,{method='GET',body,prefer}={})=>{
 const headers={apikey:key,'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 if(prefer)headers.Prefer=prefer;
 const r=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
 if(!r.ok)throw Error('Supabase HTTP '+r.status);
 const t=await r.text();return t?JSON.parse(t):null;
 };
}
export async function persist(api,rows){
 if(!rows.length)return [];
 return api('/rest/v1/opportunities?on_conflict=radar_key',{method:'POST',body:rows,prefer:'resolution=ignore-duplicates,return=representation'});
}
