import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';
import { resolve } from 'path';

export default defineConfig({
  plugins: [
    react(),
    dts({
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['**/*.stories.tsx', '**/*.test.tsx', '**/*.spec.tsx'],
      outDir: 'dist',
      rollupTypes: false,
      insertTypesEntry: false,
      beforeWriteFile: (filePath, content) => {
        // Flatten the types output path - remove component organization folders
        const newPath = filePath.replace(/\/components\/(atoms|molecules|organisms)\//g, '/');
        return { filePath: newPath, content };
      },
    }),
  ],
  build: {
    lib: {
      entry: {
        index: resolve(__dirname, 'src/index.ts'),
      },
      formats: ['es'],
    },
    rollupOptions: {
      external: [
        'react',
        'react-dom',
        'react/jsx-runtime',
        'framer-motion',
        'lottie-react',
        'react-lazy-load-image-component',
        'react-remove-scroll',
        'clsx',
        'tailwind-merge',
        'class-variance-authority'
      ],
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: (chunkInfo) => {
          // Flatten component paths: remove atoms/molecules/organisms folders
          const flattened = chunkInfo.name
            .replace(/^components\/(atoms|molecules|organisms)\//, '')
            .replace(/^components\//, '');
          // Convert ComponentName/ComponentName.tsx -> ComponentName/index.js
          const [dir, file] = flattened.split('/');
          if (dir && file && dir === file)
            return `${dir}/index.js`;

          return `${flattened}.js`;
        },
        assetFileNames: (assetInfo) => {
          if (assetInfo.name === 'style.css') return 'style.css';
          return 'assets/[name][extname]';
        },
      },
    },
    cssCodeSplit: false,
    outDir: 'dist',
    emptyOutDir: true,
  },
});
