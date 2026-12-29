# CampusFlow
Run: `npm install && npm run dev`
Production: `npm run build` (output in `dist`)
Netlify: import the GitHub repo; settings are read from `netlify.toml`.
Cloudflare Pages: connect the repo (build command `npm run build`, output `dist`), or `npx wrangler pages deploy dist`.
Routing uses URL hashes, so no redirect rules are needed. No environment variables or backend.
