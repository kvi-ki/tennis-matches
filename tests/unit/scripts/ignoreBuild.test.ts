/** @jest-environment node */
import { execFileSync, spawnSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const { ignoreCommand } = JSON.parse(readFileSync('vercel.json', 'utf8'));

const BUILD = 1;
const SKIP = 0;

describe('vercel ignoreCommand', () => {
  let repo: string;

  const gitEnv = {
    ...process.env,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Test',
    GIT_AUTHOR_EMAIL: 'test@example.com',
    GIT_COMMITTER_NAME: 'Test',
    GIT_COMMITTER_EMAIL: 'test@example.com'
  };

  const git = (...args: string[]) =>
    execFileSync('git', args, {
      cwd: repo,
      env: gitEnv,
      encoding: 'utf8'
    }).trim();

  const write = (file: string, content: string) => {
    mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
    writeFileSync(path.join(repo, file), content);
  };

  const commit = (...files: string[]) => {
    files.forEach((file) => write(file, `${file} ${Math.random()}`));
    git('add', '-A');
    git('commit', '-m', `change ${files.join(' ')}`);
    return git('rev-parse', 'HEAD');
  };

  const deploy = (env: Record<string, string> = {}) =>
    spawnSync('sh', ['-c', ignoreCommand], {
      cwd: repo,
      env: { ...gitEnv, ...env }
    }).status;

  beforeEach(() => {
    repo = mkdtempSync(path.join(tmpdir(), 'ignore-build-'));
    git('init', '--quiet');
    cpSync('scripts', path.join(repo, 'scripts'), { recursive: true });
    commit('src/app.ts', 'public/leagueData.json');
  });

  afterEach(() => rmSync(repo, { recursive: true, force: true }));

  it('builds without a previous deployment of the branch', () => {
    commit('src/app.ts');
    commit('public/leagueData.json');

    expect(deploy()).toBe(BUILD);
    expect(deploy({ VERCEL_GIT_PREVIOUS_SHA: '' })).toBe(BUILD);
  });

  it('skips when every commit since the last deployment only changes the league data', () => {
    const deployed = git('rev-parse', 'HEAD');
    commit('public/leagueData.json');
    commit('public/leagueData.json');

    expect(deploy({ VERCEL_GIT_PREVIOUS_SHA: deployed })).toBe(SKIP);
  });

  it.each([
    ['code', ['src/app.ts']],
    ['an archived season', ['public/leagueData-2025.json']],
    ['code and the league data', ['src/app.ts', 'public/leagueData.json']]
  ])('builds a commit that changes %s', (_, files) => {
    const deployed = git('rev-parse', 'HEAD');
    commit(...files);

    expect(deploy({ VERCEL_GIT_PREVIOUS_SHA: deployed })).toBe(BUILD);
  });

  it('builds when an earlier commit since the last deployment changes code', () => {
    const deployed = git('rev-parse', 'HEAD');
    commit('src/app.ts');
    commit('public/leagueData.json');

    expect(deploy({ VERCEL_GIT_PREVIOUS_SHA: deployed })).toBe(BUILD);
  });

  it('builds when the last deployment is not in the clone', () => {
    commit('public/leagueData.json');

    expect(deploy({ VERCEL_GIT_PREVIOUS_SHA: 'a'.repeat(40) })).toBe(BUILD);
  });
});
