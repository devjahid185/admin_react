# Admin redesign notes

- Run `npm install` once (adds tailwindcss 3, postcss, autoprefixer as devDependencies), then `npm run dev` / `npm run build`.
- Tailwind now builds at compile time (the CDN script was removed from index.html): faster first load.
- Design system: `src/theme.css` (tokens, flat look, motion, shell) and `src/mobile-admin.css` (small screens).
- One typeface everywhere: Hind Siliguri (woff2 in `public/fonts`). Weights above 600 use the SemiBold face.
- No shadows or gradients: Tailwind shadow utilities and `bg-gradient-*` are neutralised in `theme.css`.
- Pages are lazy-loaded (see `DashboardPage.jsx`), so each service page is its own small chunk.
