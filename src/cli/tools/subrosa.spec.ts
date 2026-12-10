import { arch } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { CompressionService, LinkToolService } from '../services/index.ts';
import { SubrosaInstallService } from './subrosa.ts';
import { scope } from '~test/http-mock.ts';
import { ensurePaths } from '~test/path.ts';
import { mockToolFiles, toolContext, toolFile } from '~test/tool.ts';

const { execaMock } = vi.hoisted(() => ({ execaMock: vi.fn() }));
vi.mock('execa', () => ({ execa: execaMock }));
vi.mock('node:os', async (importOriginal) => ({
  ...(await importOriginal<typeof import('node:os')>()),
  arch: vi.fn(() => 'x64'),
}));
vi.mock('../utils/index.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../utils/index.ts')>()),
  getDistro: () =>
    Promise.resolve({
      name: 'Ubuntu',
      versionCode: 'noble',
      versionId: '24.04',
    }),
}));

const version = '0.1.0';
const release = `/rebasedinc/subrosa/releases/download/subrosa-v${version}`;
const archives = [
  { host: 'x64', arch: 'amd64', dir: 'subrosa-x86_64-unknown-linux-gnu' },
  { host: 'arm64', arch: 'arm64', dir: 'subrosa-aarch64-unknown-linux-gnu' },
] as const;

describe('cli/tools/subrosa', () => {
  beforeAll(async () => {
    await ensurePaths(['tmp', 'opt/containerbase/bin']);
  });

  test.each(archives)('installs sr on $arch', async ({ host, dir }) => {
    vi.mocked(arch).mockReturnValue(host);
    mockToolFiles(
      archives.map((asset) =>
        toolFile(
          `https://github.com${release}/${asset.dir}.tar.gz`,
          asset.dir,
          asset.arch,
        ),
      ),
    );
    scope('https://github.com').get(`${release}/${dir}.tar.gz`).reply(200, dir);
    const { svc, pathSvc } = await toolContext(SubrosaInstallService);
    const extract = vi
      .spyOn(CompressionService.prototype, 'extract')
      .mockResolvedValue();

    await svc.install(version);

    expect(extract).toHaveBeenCalledExactlyOnceWith({
      file: expect.stringContaining(`/${dir}.tar.gz`),
      cwd: join(pathSvc.versionedToolPath('subrosa', version), 'bin'),
      strip: 1,
      files: [`${dir}/sr`],
    });
  });

  test('rejects a release with no file for the host', async () => {
    vi.mocked(arch).mockReturnValue('x64');
    mockToolFiles();
    const { svc } = await toolContext(SubrosaInstallService);

    await expect(svc.install(version)).rejects.toThrow(
      'There is no tool-versions file for subrosa 0.1.0 on amd64',
    );
  });

  test('links and runs sr', async () => {
    const { svc, pathSvc } = await toolContext(SubrosaInstallService);
    const link = vi
      .spyOn(LinkToolService.prototype, 'shellwrapper')
      .mockResolvedValue();
    execaMock.mockResolvedValue({ failed: false });

    await svc.link(version);
    await svc.test(version);

    expect(link).toHaveBeenCalledExactlyOnceWith('subrosa', {
      name: 'sr',
      srcDir: join(pathSvc.versionedToolPath('subrosa', version), 'bin'),
    });
    expect(execaMock).toHaveBeenCalledWith(
      'sr',
      ['--version'],
      expect.any(Object),
    );
  });
});
