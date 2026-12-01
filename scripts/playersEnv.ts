import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  namesNotInLeague,
  readPlayerList,
  toPlayersEnv
} from '../src/league/playerList';
import { League } from '../src/league/types';

const root = path.resolve(__dirname, '..');
const file = path.resolve(
  process.argv[2] ?? path.join(root, '.data/players.json')
);

if (!existsSync(file)) {
  console.error(`No existe ${file}`);
  process.exit(1);
}

const seasons: League[] = readdirSync(path.join(root, 'public'))
  .filter((name) => /^leagueData.*\.json$/.test(name))
  .map((name) =>
    JSON.parse(readFileSync(path.join(root, 'public', name), 'utf8'))
  );

const list = readPlayerList(readFileSync(file, 'utf8'));
const unknown = namesNotInLeague(list.players, seasons);

if (unknown.length > 0)
  console.error(`No están en la liga: ${unknown.join(', ')}`);
console.error(`Sin teléfono (no se exportan): ${list.withoutPhone}`);
list.problems.forEach((problem) => console.error(problem));

if (list.problems.length > 0) {
  console.error('No exporto nada hasta corregir lo anterior.');
  process.exit(1);
}
console.error(`Exportados: ${list.players.size}`);
console.log(toPlayersEnv(list.players));
