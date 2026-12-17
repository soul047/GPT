let engine, worker;
async function findAdapter() {
 if (!navigator.gpu) throw new Error('이 브라우저에 WebGPU가 없어. Android Chrome에서 다시 열어 봐.');
 const adapter = await navigator.gpu.requestAdapter();
 if (!adapter) throw new Error('이 기기에서 사용할 수 있는 그래픽 장치를 찾지 못했어.');
 return adapter;
}
export async function openAI(progress) {
 if (engine) return;
 const adapter = await findAdapter();
 const {CreateWebWorkerMLCEngine, prebuiltAppConfig} = await import('./vendor/webllm-0.2.89.js');
 const precision = adapter.features.has('shader-f16') ? 'f16' : 'f32';
 const model = 'Qwen3-0.6B-q4'+precision+'_1-MLC';
 const config = prebuiltAppConfig.model_list.find(item=>item.model_id===model);
 if (!config) throw new Error('기기용 모델 설정을 찾지 못했어.');
 worker = new Worker(new URL('./ai-worker.js',import.meta.url),{type:'module'});
 let timer;
 try {
   const guard = new Promise((_,reject)=>{
     timer=setTimeout(()=>reject(new Error('설치 시간이 초과됐어. Wi-Fi 상태를 확인하고 다시 시도해 줘.')),240000);
     worker.addEventListener('error',()=>reject(new Error('이 브라우저에서 모델 실행기를 시작하지 못했어.')),{once:true});
   });
   engine = await Promise.race([guard,CreateWebWorkerMLCEngine(worker,model,{
     appConfig:{...prebuiltAppConfig,model_list:[{...config,overrides:{...config.overrides,context_window_size:1024}}]},
     initProgressCallback: report=>progress(report.progress),
   })]);
 } catch(error) { worker.terminate(); worker=undefined; throw error; }
 finally {clearTimeout(timer)}
}
export function context(log) {
 const turns=log.slice(-5).filter(m=>m[0]==='u'||m[0]==='a').map(([role,text])=>({
   role:role==='u'?'user':'assistant', content:[...text].slice(0,180).join('')
 }));
 while(turns[0]?.role==='assistant')turns.shift();
 // Combine adjacent turns after interrupted requests.
 const packed=[];
 for(const m of turns){if(packed.at(-1)?.role===m.role){packed.at(-1).content=m.content;}else packed.push(m)}
 let size=packed.reduce((n,m)=>n+m.content.length,0);
 while(size>440&&packed.length>2){size-=packed[0].content.length+packed[1].content.length;packed.splice(0,2)}
 return packed;
}
export async function generate(log, update) {
 if (!engine) throw new Error('기기 AI가 아직 준비되지 않았어.');
 const messages=[{role:'system',content:'너는 궤도짝, 친근한 우주 동료다. 한국어로 간결하게 답하고, 모르면 모른다고 말해. 전화, 결제, 인터넷 검색은 할 수 없다.'},...context(log)];
 const chunks=await engine.chat.completions.create({messages,stream:true,max_tokens:180,temperature:0.55,extra_body:{enable_thinking:false}});
 let output='';
 for await(const chunk of chunks){output+=chunk.choices[0]?.delta?.content||'';update(output)}
 return output.trim();
}
export function stop(){engine?.interruptGenerate()}
export function dispose(){worker?.terminate();engine=undefined;worker=undefined}
