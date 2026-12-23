// Sandbox entrypoint for predicted-stocks-week-01 (Node 22, standard library only).
// Copies the bind receipt PREDICTED.json to /output; live trading runs outside the sandbox.
import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(OUTPUT_DIR, { recursive: true });
copyFileSync(join(BOT_DIR, 'PREDICTED.json'), join(OUTPUT_DIR, 'PREDICTED.json'));
console.log('PREDICTED.json copied to output');
