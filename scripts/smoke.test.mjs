import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile,access} from 'node:fs/promises';
import {context} from '../dist/local-ai.js';
import {draft, reply, rank} from '../dist/core.js';
test('chat context keeps the latest turn and limits long inputs',()=>{
 assert.deepEqual(context([['a','안녕'],['u','테이아'],['a','달'],['u','짧게']]).map(m=>m.role),['user','assistant','user']);
 assert.equal(context([['u','가'.repeat(500)]])[0].content.length,180);
});
test('editable checklist, basic astronomy and XP helpers',()=>{
 assert.deepEqual(draft('todo','발표,연습'),['발표','연습']);
 assert.match(reply('공전이 뭐야?'),/자전/);
 assert.equal(rank(105).level,2);
});
test('install manifest points at real app icons',async()=>{
 const manifest=JSON.parse(await readFile(new URL('../dist/manifest.webmanifest',import.meta.url),'utf8'));
 assert.equal(manifest.display,'standalone');
 for(const icon of manifest.icons)await access(new URL(icon.src,new URL('../dist/',import.meta.url)));
});
test('both GPU variants are provided by the locked runtime',async()=>{
 const {prebuiltAppConfig}=await import('../dist/vendor/webllm-0.2.89.js');
 for(const precision of ['f16','f32'])assert(prebuiltAppConfig.model_list.some(entry=>entry.model_id==='Qwen3-0.6B-q4'+precision+'_1-MLC'));
});
