import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En ligne sur https://grvdi243.github.io/Capy/ : tous les chemins partent de /Capy/
export default defineConfig({
  base: '/Capy/',
  plugins: [react()],
})
