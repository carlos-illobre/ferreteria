// The build-time values the frontend reads (Vite's import.meta.env); RF-US-14. Never secrets: they end up in the
// published files.
interface ImportMetaEnv {
  // "1" only in the GitHub Pages build (frontend-pages.yml): this build is the public demo.
  readonly VITE_PUBLIC_DEMO?: string;
  // The public demo's address, for «Probar la demo» on the real Ingreso (deploy.yml, from the repository).
  readonly VITE_PUBLIC_DEMO_URL?: string;
}
