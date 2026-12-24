// Serves a production build of the website against the simulated-price deployment, on port 3101.
// It uses its own build folder, so it can run next to `npm run dev`.
import { spawnSync } from 'node:child_process';

const options = {
  cwd: 'web',
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, NEXT_PUBLIC_DEPLOYMENT: 'stress', NEXT_DIST_DIR: '.next-simulated' },
};
const built = spawnSync('npx next build', options);
if (built.status === 0) spawnSync('npx next start -p 3101', options);
