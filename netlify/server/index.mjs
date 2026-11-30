// Netlify Server entry: runs the StructAI Express backend (/api/*).
// The frontend (public/) is served by Netlify's CDN; see netlify.toml.
import serverModule from '../../server.js';

const { app } = serverModule;

app.listen(Number(process.env.PORT) || 3000);
