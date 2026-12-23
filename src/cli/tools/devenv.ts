import { join } from 'node:path';
import { injectFromHierarchy, injectable } from 'inversify';
import { BaseInstallService } from '../install-tool/base-install.service.ts';
import { PrebuildVersionResolver } from './utils/prebuild.ts';

@injectable()
@injectFromHierarchy()
export class DevenvInstallService extends BaseInstallService {
  readonly name = 'devenv';

  /**
   * The first release with a static aarch64 build, v2.3.0 fails to link it on
   * a duplicate blake3 symbol (cachix/devenv#3159).
   */
  override readonly minVersion = '2.3.1';

  /** The architecture name used by the devenv prebuilds. */
  private get ghArch(): string {
    switch (this.envSvc.arch) {
      case 'arm64':
        return 'aarch64';
      case 'amd64':
        return 'x86_64';
    }
  }

  /**
   * Downloads the containerbase devenv prebuild from the tool-versions data,
   * verified against its checksum, and extracts it into the tool path.
   * @throws when the data has no file for the version on this host
   */
  override async install(version: string): Promise<void> {
    const file = await this.downloadNamedToolFile(
      version,
      `${this.name}-${version}-${this.ghArch}.tar.xz`,
    );
    if (!file) {
      throw new Error(
        `There is no tool-versions file for devenv ${version} on this host`,
      );
    }

    const path = await this.pathSvc.ensureToolPath(this.name);
    await this.compress.extract({ file, cwd: path });
  }

  /**
   * Links the `devenv` binary into the global bin folder. It statically links
   * the nix libraries, so it shares the store of the `nix` tool.
   */
  override async link(version: string): Promise<void> {
    const src = join(this.pathSvc.versionedToolPath(this.name, version), 'bin');
    const cache = join(this.pathSvc.cachePath, 'nix');

    await this.shellwrapper({
      srcDir: src,
      exports: [
        `NIX_STORE_DIR=${cache}/store`,
        `NIX_DATA_DIR=${cache}/data`,
        `NIX_LOG_DIR=${cache}/log`,
        `NIX_STATE_DIR=${cache}/state`,
        `NIX_CONF_DIR=${cache}/conf`,
      ].join(' '),
    });
  }

  /** Checks that `devenv version` runs. */
  override async test(_version: string): Promise<void> {
    await this._spawn(this.name, ['version']);
  }
}

@injectable()
@injectFromHierarchy()
export class DevenvVersionResolver extends PrebuildVersionResolver {
  readonly tool = 'devenv';
}
