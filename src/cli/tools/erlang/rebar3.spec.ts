import fs from 'node:fs/promises';
import { arch } from 'node:os';
import { join } from 'node:path';
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { LinkToolService } from '../../services/index.ts';
import { Rebar3InstallService } from './rebar3.ts';
import { scope } from '~test/http-mock.ts';
import { ensurePaths } from '~test/path.ts';
import { mockToolFiles, toolContext, toolFile } from '~test/tool.ts';

const { execaMock } = vi.hoisted(() => ({ execaMock: vi.fn() }));
vi.mock('execa', () => ({ execa: execaMock }));
vi.mock('node:os', async (importOriginal) => ({
  ...(await importOriginal<typeof import('node:os')>()),
  arch: vi.fn(() => 'x64'),
}));

const baseUrl = 'https://github.com';
const escript = 'rebar3 escript';

describe('cli/tools/erlang/rebar3', () => {
  beforeAll(async () => {
    await ensurePaths(['tmp', 'opt/containerbase/bin']);
  });

  beforeEach(() => {
    vi.mocked(arch).mockReturnValue('x64');
    mockToolFiles();
    execaMock.mockResolvedValue({ failed: false });
  });

  test.each([
    { hostArch: 'x64', version: '3.28.1' },
    { hostArch: 'arm64', version: '3.28.0' },
  ] as const)(
    'install on $hostArch uses the same escript',
    async ({ hostArch, version }) => {
      vi.mocked(arch).mockReturnValue(hostArch);
      const path = `/erlang/rebar3/releases/download/${version}/rebar3`;
      mockToolFiles([toolFile(`${baseUrl}${path}`, escript)]);
      scope(baseUrl).get(path).reply(200, escript);
      const { svc, pathSvc } = await toolContext(Rebar3InstallService);

      await expect(svc.install(version)).resolves.toBeUndefined();

      const file = join(
        pathSvc.versionedToolPath('rebar3', version),
        'bin',
        'rebar3',
      );
      expect(await fs.readFile(file, 'utf8')).toBe(escript);
      expect((await fs.stat(file)).mode & 0o777).toBe(0o775);
    },
  );

  test('install: rejects without a tool-versions file', async () => {
    const { svc } = await toolContext(Rebar3InstallService);

    await expect(svc.install('3.28.1')).rejects.toThrow(
      'There is no tool-versions file for rebar3 3.28.1',
    );
  });

  test('link', async () => {
    const { svc, pathSvc } = await toolContext(Rebar3InstallService);
    const spy = vi.spyOn(LinkToolService.prototype, 'shellwrapper');

    await expect(svc.link('3.28.1')).resolves.toBeUndefined();

    expect(spy).toHaveBeenCalledExactlyOnceWith('rebar3', {
      srcDir: join(pathSvc.versionedToolPath('rebar3', '3.28.1'), 'bin'),
    });
  });

  test('runs the tool test', async () => {
    const { svc } = await toolContext(Rebar3InstallService);

    await expect(svc.test('3.28.1')).resolves.toBeUndefined();

    expect(execaMock).toHaveBeenCalledWith(
      'rebar3',
      ['version'],
      expect.any(Object),
    );
  });

  test('needs erlang', async () => {
    const { svc } = await toolContext(Rebar3InstallService);

    expect(svc.parent).toBe('erlang');
  });
});
