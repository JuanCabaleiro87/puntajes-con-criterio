// Cada paquete tiene su propia config de ESLint, así que el lint corre dentro del paquete.
const eslintIn = (pkg) => (files) =>
  `pnpm --filter ${pkg} exec eslint --fix --max-warnings=0 ${files.map((f) => `"${f}"`).join(' ')}`;

export default {
  'backend/**/*.ts': [eslintIn('backend'), 'prettier --write'],
  'frontend/**/*.{ts,tsx,mjs}': [eslintIn('frontend'), 'prettier --write'],
  '*.{json,md,yml,yaml,css,mjs}': 'prettier --write',
};
