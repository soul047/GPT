import {WebWorkerMLCEngineHandler} from './vendor/webllm-0.2.89.js';
const engine = new WebWorkerMLCEngineHandler();
self.onmessage = event => engine.onmessage(event);
