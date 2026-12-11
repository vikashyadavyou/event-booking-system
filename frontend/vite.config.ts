import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({ plugins: [react(), tailwindcss()], server: { allowedHosts: ['event-booking-frontend-build-gather-frontend-497249b8b51f19b4.v0.build'] } })
