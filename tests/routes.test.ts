import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { exercises } from '../src/exercises';
it('registers every catalog exercise and public navigation route',()=>{const entry=readFileSync('src/main.tsx','utf8');for(const exercise of exercises)expect(entry).toContain(`path="training/${exercise.id}"`);for(const path of ['training','session','program','stats','stats/arithmetic','testing','profile'])expect(entry).toContain(`path="${path}"`);});
it('configures SPA fallback for direct links on Vercel',()=>{const config=JSON.parse(readFileSync('vercel.json','utf8'));expect(config.outputDirectory).toBe('dist');expect(config.buildCommand).toBe('npm run build');expect(config.rewrites).toContainEqual({source:'/(.*)',destination:'/index.html'});});
