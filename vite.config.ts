import { mergeConfig } from 'vite';
import { portalVite } from './kit/vite.ts';
import { traceScript } from './scripts/trace-script.ts';
import worker from './worker/index.ts';

export default mergeConfig(portalVite({ handle: worker.handle }), { plugins: [traceScript()] });
