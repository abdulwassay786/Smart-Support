import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [preact()],
  server: {
    host: '0.0.0.0', // Bind to all network interfaces
    port: 9000,      // Use port 9000 for development
    strictPort: true, // Fail if port is already in use
  },
  preview: {
    host: '0.0.0.0', // Also configure for preview mode
    port: 8080,      // Use port 8080 for preview (commonly open)
    strictPort: true,
  }
})
