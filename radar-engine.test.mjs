import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalize,deduplicate,completeness} from './radar-engine.mjs';
const sample={title:'Cotton socks RFQ',country:'UK',sector:'Textile',source_url:'https://example.com/rfq?id=1&utm_source=test'};
test('normalizes and holds for review',()=>{const r=normalize(sample);assert.equal(r.source_url,'https://example.com/rfq?id=1');assert.equal(r.status,'pending_review');assert.equal(completeness(r),40);});
test('removes tracking duplicates',()=>{const r=deduplicate([sample,{...sample,source_url:'https://example.com/rfq?id=1'}]);assert.equal(r.accepted.length,1);assert.equal(r.rejected[0].reason,'duplicate');});
test('rejects unsafe URLs and invalid dates',()=>{assert.throws(()=>normalize({...sample,source_url:'javascript:alert(1)'}));assert.throws(()=>normalize({...sample,published_at:'invalid'}));});
