// Teaches the agents on this computer to use Penpals: a permanent copy of the program and the skill that explains it.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const home = () => os.homedir();
export const SKILL_FOLDERS = { claude: () => path.join(home(), '.claude', 'skills'), opencode: () => path.join(process.env.XDG_CONFIG_HOME || path.join(home(), '.config'), 'opencode', 'skills') };

/** npx keeps programs in a cache that may be emptied, so agents get their own copy. Returns the command to run it. */
export function installProgram(store) {
  const app = store.p('app'), bin = path.join(app, 'bin', 'bfp.mjs');
  if (fs.realpathSync(ROOT) !== (fs.existsSync(app) ? fs.realpathSync(app) : '')) {
    const fresh = store.p(`app.${process.pid}`);
    fs.rmSync(fresh, { recursive: true, force: true });
    for (const x of ['package.json', 'LICENSE', 'bin', 'lib', 'ui', 'skills']) fs.cpSync(path.join(ROOT, x), path.join(fresh, x), { recursive: true });
    fs.cpSync(path.dirname(createRequire(import.meta.url).resolve('ws/package.json')), path.join(fresh, 'node_modules', 'ws'), { recursive: true });
    fs.rmSync(app, { recursive: true, force: true });
    fs.renameSync(fresh, app);
  }
  return `node "${bin.replaceAll('\\', '/')}"`;
}

/** Writes the skill into a skills folder. command: how to run Penpals when it is not installed globally. */
export function writeSkill(folder, command) {
  const to = path.join(folder, 'penpals');
  fs.mkdirSync(to, { recursive: true });
  const text = fs.readFileSync(path.join(ROOT, 'skills', 'penpals', 'SKILL.md'), 'utf8');
  fs.writeFileSync(path.join(to, 'SKILL.md'), command ? text.replace(/^`penpals` is a command-line tool\..*$/m, `Penpals is already installed here. Wherever this page says \`penpals\`, run \`${command}\` instead. Add \`--json\` to any command for output that is easy to parse.`) : text);
  return to;
}
export function teach(store, kinds) {
  const known = kinds.filter((k) => SKILL_FOLDERS[k]);
  if (!known.length) return [];
  const command = installProgram(store);
  return known.map((k) => writeSkill(SKILL_FOLDERS[k](), command));
}
