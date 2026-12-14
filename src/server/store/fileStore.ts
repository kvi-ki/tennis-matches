import 'server-only';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { League, Result } from '@/league/types';
import {
  LeagueChange,
  LeagueStore,
  StoreError,
  toJson,
  UNAVAILABLE
} from './leagueStore';

const pending = new Map<string, Promise<unknown>>();

const oneAtATime = <T>(file: string, task: () => Promise<T>): Promise<T> => {
  const run = (pending.get(file) ?? Promise.resolve()).then(task, task);
  pending.set(
    file,
    run.catch(() => {})
  );
  return run;
};

export class FileStore implements LeagueStore {
  constructor(
    private readonly file: string,
    private readonly seedFile: string,
    private readonly bundled: League
  ) {}

  read(): Promise<League> {
    return oneAtATime(this.file, async () => {
      try {
        return await this.readOrSeed();
      } catch (error) {
        // Read-only disks (Vercel without GITHUB_TOKEN): show the bundled league.
        console.error(
          'FileStore: reading failed, using the bundled league',
          error
        );
        return this.bundled;
      }
    });
  }

  update<E>(change: LeagueChange<E>): Promise<Result<League, E | StoreError>> {
    return oneAtATime(this.file, async () => {
      try {
        const result = change(await this.readOrSeed());
        if (result.ok) await writeFile(this.file, toJson(result.value));
        return result;
      } catch (error) {
        console.error('FileStore: saving failed', error);
        return { ok: false, error: UNAVAILABLE };
      }
    });
  }

  private async readOrSeed(): Promise<League> {
    try {
      return JSON.parse(await readFile(this.file, 'utf8'));
    } catch (error) {
      if (!isMissingFile(error)) throw error;
      await mkdir(path.dirname(this.file), { recursive: true });
      await copyFile(this.seedFile, this.file);
      return this.readOrSeed();
    }
  }
}

const isMissingFile = (error: unknown) =>
  (error as NodeJS.ErrnoException).code === 'ENOENT';
