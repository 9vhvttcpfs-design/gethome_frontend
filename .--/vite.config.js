import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'

// The app compares its own version with the latest one, so it is read from the native project files.
const versionIn = (file, pattern) => (readFileSync(new URL(file, import.meta.url), 'utf8').match(pattern) || [])[1] || ''

export default defineConfig({
  plugins: [react()],
  define: {
    __ANDROID_VERSION__: JSON.stringify(versionIn('./android/app/build.gradle', /versionName "([^"]+)"/)),
    __IOS_VERSION__: JSON.stringify(versionIn('./ios/App/App.xcodeproj/project.pbxproj', /MARKETING_VERSION = ([^;]+);/)),
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'react-vendor'
          }
          if (id.includes('node_modules/@supabase')) {
            return 'supabase-vendor'
          }
        },
      },
    },
  },
})
