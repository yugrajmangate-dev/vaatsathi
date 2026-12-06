// Vercel function: every /api/* request (see vercel.json rewrites) runs through the same handler as the Node server.
// Static pages and assets are served by Vercel from public/.
import { handler } from '../server.mjs';

export default handler;
