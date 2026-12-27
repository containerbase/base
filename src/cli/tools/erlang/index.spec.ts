import fs from 'node:fs/promises';
import { arch } from 'node:os';
import { join } from 'node:path';
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  CompressionService,
  EnvService,
  LinkToolService,
} from '../../services/index.ts';
import { getDistro } from '../../utils/index.ts';
import { ErlangInstallService, ErlangPrepareService } from './index.ts';
import { scope } from '~test/http-mock.ts';
import { ensurePaths } from '~test/path.ts';
import { checksum, mockToolFiles, toolContext, toolFile } from '~test/tool.ts';

const { execaMock } = vi.hoisted(() => ({ execaMock: vi.fn() }));
vi.mock('execa', () => ({ execa: execaMock }));
vi.mock('node:os', async (importOriginal) => ({
  ...(await importOriginal<typeof import('node:os')>()),
  arch: vi.fn(() => 'x64'),
}));
vi.mock('../../utils/index.ts', async (importActual) => ({
  ...(await importActual<typeof import('../../utils/index.ts')>()),
  getDistro: vi.fn(),
}));

const githubUrl = 'https://github.com';
const archive = 'erlang archive';

/** The prebuild download path for `version`, `codename` and `ghArch`. */
function prebuildPath(
  version: string,
  codename: string,
  ghArch: string,
): string {
  return `/containerbase/erlang-prebuild/releases/download/${version}/erlang-${version}-${codename}-${ghArch}.tar.xz`;
}

describe('cli/tools/erlang/index', () => {
  beforeAll(async () => {
    await ensurePaths([
      'tmp',
      'home/ubuntu',
      'opt/containerbase/bin',
      'usr/local',
    ]);
  });

  beforeEach(() => {
    vi.mocked(arch).mockReturnValue('x64');
    vi.mocked(getDistro).mockResolvedValue({
      name: 'Ubuntu',
      versionCode: 'noble',
      versionId: '24.04',
    });
    // no tool-versions data, the prebuild is verified against its checksum file
    mockToolFiles();
    execaMock.mockResolvedValue({ failed: false });
  });

  describe('ErlangPrepareService', () => {
    test('prepare', async () => {
      const { svc, child, pathSvc } = await toolContext(ErlangPrepareService);
      const envSvc = await child.getAsync(EnvService);

      await expect(svc.prepare()).resolves.toBeUndefined();

      expect(await fs.readlink(join(envSvc.rootDir, 'usr/local/erlang'))).toBe(
        pathSvc.toolPath('erlang'),
      );
    });

    test('prepare keeps an existing erlang link', async () => {
      const { svc, child, pathSvc } = await toolContext(ErlangPrepareService);
      const envSvc = await child.getAsync(EnvService);

      await expect(svc.prepare()).resolves.toBeUndefined();
      await expect(svc.prepare()).resolves.toBeUndefined();

      expect(await fs.readlink(join(envSvc.rootDir, 'usr/local/erlang'))).toBe(
        pathSvc.toolPath('erlang'),
      );
    });
  });

  describe('ErlangInstallService', () => {
    describe('validate', () => {
      test.each([
        '28.5.0.7',
        '24.3.4.17',
        '26.2.5.0',
        '28.5.0.7+1',
        '28.5.0.7-rc1',
      ])('accepts %s', async (version) => {
        const { svc } = await toolContext(ErlangInstallService);

        await expect(svc.validate(version)).resolves.toBe(true);
      });

      test.each(['26.2.5', '26', 'foo', '26.2.5.'])(
        'rejects %s',
        async (version) => {
          const { svc } = await toolContext(ErlangInstallService);

          await expect(svc.validate(version)).resolves.toBe(false);
        },
      );
    });

    test.each([
      { code: 'noble', id: '24.04', version: '25.3.0.2' },
      { code: 'resolute', id: '26.04', version: '25.3.0.3' },
    ])(
      'install on $code uses the jammy prebuild',
      async ({ code, id, version }) => {
        vi.mocked(getDistro).mockResolvedValue({
          name: 'Ubuntu',
          versionCode: code,
          versionId: id,
        });
        const { svc, pathSvc } = await toolContext(ErlangInstallService);
        const path = prebuildPath(version, 'jammy', 'x86_64');
        scope(githubUrl)
          .get(`${path}.sha512`)
          .reply(200, `${checksum(archive, 'sha512')}  erlang.tar.xz\n`)
          .get(path)
          .reply(200, archive);
        const extract = vi.spyOn(CompressionService.prototype, 'extract');

        await expect(svc.install(version)).resolves.toBeUndefined();

        expect(extract).toHaveBeenCalledExactlyOnceWith({
          file: expect.stringContaining(
            `erlang-${version}-jammy-x86_64.tar.xz`,
          ),
          cwd: pathSvc.toolPath('erlang'),
        });
      },
    );

    test.each([
      { hostArch: 'x64', ghArch: 'x86_64' },
      { hostArch: 'arm64', ghArch: 'aarch64' },
    ] as const)(
      'install $ghArch from the prebuild',
      async ({ hostArch, ghArch }) => {
        vi.mocked(arch).mockReturnValue(hostArch);
        const version = '25.3.1.0';
        const { svc, pathSvc } = await toolContext(ErlangInstallService);
        const path = prebuildPath(version, 'jammy', ghArch);
        scope(githubUrl)
          .get(`${path}.sha512`)
          .reply(200, `${checksum(archive, 'sha512')}  erlang.tar.xz\n`)
          .get(path)
          .reply(200, archive);
        const extract = vi.spyOn(CompressionService.prototype, 'extract');

        await expect(svc.install(version)).resolves.toBeUndefined();

        expect(extract).toHaveBeenCalledExactlyOnceWith({
          file: expect.stringContaining(
            `erlang-${version}-jammy-${ghArch}.tar.xz`,
          ),
          cwd: pathSvc.toolPath('erlang'),
        });
      },
    );

    test('install: verifies a version below 25.3.0.0 too', async () => {
      const version = '24.3.4.17';
      const { svc, pathSvc } = await toolContext(ErlangInstallService);
      const path = prebuildPath(version, 'jammy', 'x86_64');
      scope(githubUrl)
        .get(`${path}.sha512`)
        .reply(200, checksum(archive, 'sha512'))
        .get(path)
        .reply(200, archive);
      const extract = vi.spyOn(CompressionService.prototype, 'extract');

      await expect(svc.install(version)).resolves.toBeUndefined();

      expect(extract).toHaveBeenCalledExactlyOnceWith({
        file: expect.stringContaining(`erlang-${version}-jammy-x86_64.tar.xz`),
        cwd: pathSvc.toolPath('erlang'),
      });
    });

    test.each([
      { code: 'noble', versionId: '24.04', version: '29.1.0.1' },
      { code: 'resolute', versionId: '26.04', version: '29.1.0.2' },
    ])(
      'install: downloads the jammy tool-versions file on $code without the .sha512',
      async ({ code, versionId, version }) => {
        vi.mocked(getDistro).mockResolvedValue({
          name: 'Ubuntu',
          versionCode: code,
          versionId,
        });
        // only jammy prebuilds are published
        const files = mockToolFiles(
          (['aarch64', 'x86_64'] as const).map((ghArch) => ({
            ...toolFile(
              `${githubUrl}${prebuildPath(version, 'jammy', ghArch)}`,
              ghArch === 'x86_64' ? archive : 'arm',
              ghArch === 'x86_64' ? 'amd64' : 'arm64',
            ),
            distro: 'jammy',
          })),
        );
        // there is no interceptor for the `.sha512`
        scope(githubUrl)
          .get(prebuildPath(version, 'jammy', 'x86_64'))
          .reply(200, archive);
        const extract = vi.spyOn(CompressionService.prototype, 'extract');
        const { svc, pathSvc } = await toolContext(ErlangInstallService);

        await expect(svc.install(version)).resolves.toBeUndefined();

        // the own distro first, then the jammy fallback
        expect(files).toHaveBeenCalledTimes(2);
        expect(extract).toHaveBeenCalledExactlyOnceWith({
          file: expect.stringContaining(
            `erlang-${version}-jammy-x86_64.tar.xz`,
          ),
          cwd: pathSvc.toolPath('erlang'),
        });
      },
    );

    test('install: throws on an unsupported distro', async () => {
      vi.mocked(getDistro).mockResolvedValue({
        name: 'Ubuntu',
        versionCode: 'jammy',
        versionId: '22.04',
      });
      const { svc } = await toolContext(ErlangInstallService);

      await expect(svc.install('25.3.0.0')).rejects.toThrow(
        "Tool 'erlang' not supported on: jammy!",
      );
    });

    test('link', async () => {
      const { svc, pathSvc } = await toolContext(ErlangInstallService);
      const spy = vi.spyOn(LinkToolService.prototype, 'shellwrapper');

      await expect(svc.link('25.3.0.0')).resolves.toBeUndefined();

      const srcDir = join(
        pathSvc.versionedToolPath('erlang', '25.3.0.0'),
        'bin',
      );
      expect(spy).toHaveBeenCalledTimes(2);
      expect(spy).toHaveBeenCalledWith('erlang', { name: 'erl', srcDir });
      expect(spy).toHaveBeenCalledWith('erlang', { name: 'escript', srcDir });
    });

    test('runs the tool test', async () => {
      const { svc } = await toolContext(ErlangInstallService);

      await expect(svc.test('25.3.0.0')).resolves.toBeUndefined();

      expect(execaMock).toHaveBeenCalledWith(
        'erl',
        [
          '-eval',
          'erlang:display(erlang:system_info(otp_release)), halt().',
          '-noshell',
        ],
        expect.any(Object),
      );
    });
  });
});
