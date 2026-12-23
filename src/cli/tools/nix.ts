import { join } from 'node:path';
import { injectFromHierarchy, injectable } from 'inversify';
import { BaseInstallService } from '../install-tool/base-install.service.ts';

/**
 * The exports which put the nix store and state folders below the containerbase
 * cache, shared by the tools which run nix, so they use the same store.
 * @param cachePath - the containerbase cache folder
 */
export function nixExports(cachePath: string): string {
  const cache = join(cachePath, 'nix');
  return [
    `NIX_STORE_DIR=${cache}/store`,
    `NIX_DATA_DIR=${cache}/data`,
    `NIX_LOG_DIR=${cache}/log`,
    `NIX_STATE_DIR=${cache}/state`,
    `NIX_CONF_DIR=${cache}/conf`,
  ].join(' ');
}

@injectable()
@injectFromHierarchy()
export class NixInstallService extends BaseInstallService {
  readonly name = 'nix';

  /**
   * Nix 2.10.0 to 2.10.2 use an auto-chroot store although `NIX_STORE_DIR`
   * and `NIX_STATE_DIR` are set (NixOS/nix#6732), older versions are
   * untested.
   */
  override readonly minVersion = '2.10.3';

  /** The architecture name used by the nix prebuilds. */
  private get ghArch(): string {
    switch (this.envSvc.arch) {
      case 'arm64':
        return 'aarch64';
      case 'amd64':
        return 'x86_64';
    }
  }

  /**
   * Downloads the containerbase nix prebuild and extracts it into the tool
   * path. The file and its checksum come from the tool-versions data, without
   * data it is verified against its `.sha512`.
   */
  override async install(version: string): Promise<void> {
    const url = `https://github.com/containerbase/${this.name}-prebuild/releases/download/${version}/${this.name}-${version}-${this.ghArch}.tar.xz`;

    const file = await this.downloadChecksumSidecar(version, url, '.sha512', {
      checksumType: 'sha512',
    });

    const path = await this.pathSvc.ensureToolPath(this.name);
    await this.compress.extract({ file, cwd: path });
  }

  /**
   * Links the `nix` binary into the global bin folder, with the nix store and
   * state folders below the containerbase cache.
   */
  override async link(version: string): Promise<void> {
    const src = join(this.pathSvc.versionedToolPath(this.name, version), 'bin');

    await this.shellwrapper({
      srcDir: src,
      exports: nixExports(this.pathSvc.cachePath),
    });
  }

  /** Checks that `nix --version` runs. */
  override async test(_version: string): Promise<void> {
    await this._spawn(this.name, ['--version']);
  }
}
