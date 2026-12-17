import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
const out=new URL('../dist/vendor/',import.meta.url);
const pkg=new URL('../node_modules/@mlc-ai/web-llm/',import.meta.url);
await mkdir(out,{recursive:true});
const js=await readFile(new URL('lib/index.js',pkg),'utf8');
await writeFile(new URL('webllm-0.2.89.js',out),js.replace(/^\/\/# sourceMappingURL=.*$/gm,''));
await copyFile(new URL('LICENSE',pkg),new URL('webllm-LICENSE.txt',out));
