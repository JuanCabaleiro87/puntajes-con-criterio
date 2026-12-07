// Cada paquete tiene su propia config de ESLint, así que el lint corre dentro del paquete.
// --no-warn-ignored: los archivos generados (como el schema de la API) se ignoran sin avisar.
const eslintIn = (pkg) => (files) =>
  `pnpm --filter ${pkg} exec eslint --fix --no-warn-ignored --max-warnings=0 ${files.map((f) => `"${f}"`).join(' ')}`;

export default {
  'backend/**/*.ts': [eslintIn('backend'), 'prettier --write'],
  'frontend/**/*.{ts,tsx,mjs}': [eslintIn('frontend'), 'prettier --write'],
  '*.{json,md,yml,yaml,css,mjs}': 'prettier --write',
};
