#!/usr/bin/env node
/**
 * Headless Cocos Creator 3.8.6 web-mobile builder.
 * - Accepts exit code 0 or 36 as success ONLY when build/web-mobile/index.html is produced.
 * - Enforces a strict 10-minute timeout.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'build-config.web.json');
const OUT_INDEX = path.join(ROOT, 'build/web-mobile/index.html');
const TIMEOUT_MS = 10 * 60 * 1000;
const COCOS_BIN =
    process.env.COCOS_CREATOR_PATH ||
    '/Applications/Cocos/Creator/3.8.6/CocosCreator.app/Contents/MacOS/CocosCreator';

if (!existsSync(COCOS_BIN)) {
    console.error(`✗ Cocos Creator binary not found: ${COCOS_BIN}`);
    process.exit(1);
}
if (!existsSync(CONFIG_PATH)) {
    console.error(`✗ Build config not found: ${CONFIG_PATH}`);
    process.exit(1);
}

console.log(`[build:web] Building web-mobile via ${COCOS_BIN}`);
const startedAt = Date.now();

const child = spawn(COCOS_BIN, ['--project', ROOT, '--build', `configPath=${CONFIG_PATH}`], {
    cwd: ROOT,
    stdio: 'inherit',
});

let timedOut = false;
const timer = setTimeout(() => {
    timedOut = true;
    console.error(`✗ [build:web] Timed out after ${TIMEOUT_MS / 1000}s; killing Cocos Creator.`);
    child.kill('SIGKILL');
}, TIMEOUT_MS);

const exitCode = await new Promise((resolve) => {
    child.on('error', (err) => {
        console.error(`✗ [build:web] Failed to spawn Cocos Creator: ${err.message}`);
        resolve(1);
    });
    child.on('close', (code) => resolve(code ?? 1));
});

clearTimeout(timer);
const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);

if (timedOut) {
    process.exit(1);
}

const okCode = exitCode === 0 || exitCode === 36;
if (!okCode) {
    console.error(`✗ [build:web] Cocos Creator exited with code ${exitCode} (${elapsedSec}s)`);
    process.exit(exitCode || 1);
}

if (!existsSync(OUT_INDEX) || (await import('node:fs')).statSync(OUT_INDEX).mtimeMs < startedAt) {
    console.error(`✗ [build:web] Cocos Creator exited with code ${exitCode}, but ${OUT_INDEX} was not generated.`);
    process.exit(1);
}

console.log(`✓ [build:web] Built ${OUT_INDEX} in ${elapsedSec}s (exit code ${exitCode})`);
