import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// 페이지 하나로 묶어서 어디에 올려도 그대로 열리게 한다.
export default defineConfig({
  base: './',
  assetsInclude: ['**/*.bin'],
  plugins: [viteSingleFile()],
  build: { chunkSizeWarningLimit: 2000 },
});
