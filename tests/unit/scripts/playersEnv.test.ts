/** @jest-environment node */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PHONE = '600 11 12 22';

describe('pnpm players:env', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'players-env-'));
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const run = (entries: unknown[]) => {
    const file = path.join(dir, 'players.json');
    writeFileSync(file, JSON.stringify(entries));
    return spawnSync('pnpm', ['--silent', 'players:env', file], {
      encoding: 'utf8'
    });
  };

  it('prints only the PLAYERS value, with the summary on stderr', () => {
    const result = run([
      { name: 'Javier Salinas', phone: PHONE, email: '', admin: true },
      { name: 'Marc Ramon', phone: '', email: '', admin: false },
      { name: 'Javi Compos', phone: '+34 600-333-444', email: 'j@x.com' }
    ]);

    expect(result.status).toBe(0);
    expect(result.stdout).toBe(
      '{"+34600111222":{"name":"Javier Salinas","admin":true},"+34600333444":{"name":"Javi Compos","email":"j@x.com"}}\n'
    );
    expect(result.stderr).toContain('No están en la liga: Javi Compos\n');
    expect(result.stderr).toContain('Sin teléfono (no se exportan): 1');
    expect(result.stderr).toContain('Exportados: 2');
  });

  it('fails on invalid or repeated phones, naming the players but not the phones', () => {
    const result = run([
      { name: 'Javier Salinas', phone: PHONE },
      { name: 'Marc Ramon', phone: '+34600111222' },
      { name: 'Alejandro Rodriguez', phone: '12345' }
    ]);

    expect(result.status).not.toBe(0);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain('Teléfono no válido: Alejandro Rodriguez');
    expect(result.stderr).toContain(
      'Teléfono repetido: Javier Salinas, Marc Ramon'
    );
    expect(result.stderr).not.toMatch(/600|12345/);
  });
});
