import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base relative : fonctionne sur https://<compte>.github.io/<dépôt>/ sans connaître le nom du dépôt.
export default defineConfig({ base: './', plugins: [react(), tailwindcss()] });
