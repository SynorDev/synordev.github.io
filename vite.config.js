import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  root: '.',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        herramientas: resolve(import.meta.dirname, 'herramientas.html'),
        transcripciones: resolve(import.meta.dirname, 'transcripciones.html'),
        videoAAudio: resolve(import.meta.dirname, 'video-a-audio.html'),
        dividirMedia: resolve(import.meta.dirname, 'dividir-media.html'),
        planes: resolve(import.meta.dirname, 'planes.html'),
        noticia: resolve(import.meta.dirname, 'noticia.html'),
        privacidad: resolve(import.meta.dirname, 'privacidad.html'),
        terminos: resolve(import.meta.dirname, 'terminos.html'),
        contacto: resolve(import.meta.dirname, 'contacto.html'),
      },
    },
  },
});
