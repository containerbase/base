import { arch } from 'node:os';
import { join } from 'node:path';
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { CompressionService, LinkToolService } from '../services/index.ts';
import { DevenvInstallService, DevenvVersionResolver } from './devenv.ts';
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
const releases = '/containerbase/devenv-prebuild/releases';
const prebuild = `${releases}/download`;
const archive = 'devenv archive';

describe('cli/tools/devenv', () => {
  beforeAll(async () => {
    await ensurePaths(['tmp', 'opt/containerbase/bin']);
  });

  beforeEach(() => {
    vi.mocked(arch).mockReturnValue('x64');
    mockToolFiles();
    execaMock.mockResolvedValue({ failed: false });
  });

  test.each([
    { hostArch: 'x64', toolArch: 'amd64', ghArch: 'x86_64', version: '2.3.1' },
    {
      hostArch: 'arm64',
      toolArch: 'arm64',
      ghArch: 'aarch64',
      version: '2.4.0',
    },
  ] as const)(
    'install on $toolArch',
    async ({ hostArch, toolArch, ghArch, version }) => {
      vi.mocked(arch).mockReturnValue(hostArch);
      const filename = `devenv-${version}-${ghArch}.tar.xz`;
      mockToolFiles([
        toolFile(
          `${baseUrl}${prebuild}/${version}/${filename}`,
          archive,
          toolArch,
        ),
      ]);
      scope(baseUrl)
        .get(`${prebuild}/${version}/${filename}`)
        .reply(200, archive);
      const extract = vi.spyOn(CompressionService.prototype, 'extract');
      const { svc, pathSvc } = await toolContext(DevenvInstallService);

      await expect(svc.install(version)).resolves.toBeUndefined();

      expect(extract).toHaveBeenCalledExactlyOnceWith({
        file: expect.stringContaining(filename),
        cwd: pathSvc.toolPath('devenv'),
      });
    },
  );

  test('install: rejects without a tool-versions file', async () => {
    const { svc } = await toolContext(DevenvInstallService);

    await expect(svc.install('2.4.0')).rejects.toThrow(
      'There is no tool-versions file for devenv 2.4.0 on this host',
    );
  });

  test('link shares the nix dirs of the nix tool', async () => {
    const { svc, pathSvc } = await toolContext(DevenvInstallService);
    const spy = vi.spyOn(LinkToolService.prototype, 'shellwrapper');
    const cache = join(pathSvc.cachePath, 'nix');

    await expect(svc.link('2.4.0')).resolves.toBeUndefined();

    expect(spy).toHaveBeenCalledExactlyOnceWith('devenv', {
      srcDir: join(pathSvc.versionedToolPath('devenv', '2.4.0'), 'bin'),
      exports: `NIX_STORE_DIR=${cache}/store NIX_DATA_DIR=${cache}/data NIX_LOG_DIR=${cache}/log NIX_STATE_DIR=${cache}/state NIX_CONF_DIR=${cache}/conf`,
    });
  });

  test('runs the tool test', async () => {
    const { svc } = await toolContext(DevenvInstallService);

    await expect(svc.test('2.4.0')).resolves.toBeUndefined();

    expect(execaMock).toHaveBeenCalledWith(
      'devenv',
      ['version'],
      expect.any(Object),
    );
  });

  test.each([
    { version: '2.3.1', valid: true },
    { version: '2.4.0', valid: true },
    { version: '2.4', valid: false },
    { version: 'latest', valid: false },
  ])('validates $version', async ({ version, valid }) => {
    const { svc } = await toolContext(DevenvInstallService);

    await expect(svc.validate(version)).resolves.toBe(valid);
  });

  test('has the minimum 2.3.1', async () => {
    const { svc } = await toolContext(DevenvInstallService);

    expect(await svc.hostMinVersion()).toBe('2.3.1');
  });

  test('resolves latest from the prebuild release', async () => {
    const { svc } = await toolContext(DevenvVersionResolver);
    scope(baseUrl)
      .get(`${releases}/latest/download/version`)
      .reply(200, '2.4.0');

    await expect(svc.resolve('latest')).resolves.toBe('2.4.0');
  });

  test('keeps an explicit version', async () => {
    const { svc } = await toolContext(DevenvVersionResolver);

    await expect(svc.resolve('2.3.1')).resolves.toBe('2.3.1');
  });
});
