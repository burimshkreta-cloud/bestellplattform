import { dirname } from 'path';
import { fileURLToPath } from 'url';
import { FlatCompat } from '@eslint/eslintrc';
const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });
const config = [
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  { rules: { '@next/next/no-img-element': 'off' } }, // logos come from Supabase storage in many sizes
  { ignores: ['.next/**', 'node_modules/**', 'src/lib/database.types.ts', 'referenz/**', 'netlify/**', 'next-env.d.ts'] },
];
export default config;
