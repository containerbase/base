import fs from 'node:fs/promises';
import { join } from 'node:path';
import { injectFromHierarchy, injectable } from 'inversify';
import { BaseInstallService } from '../../install-tool/base-install.service.ts';

@injectable()
@injectFromHierarchy()
export class Rebar3InstallService extends BaseInstallService {
  readonly name = 'rebar3';
  override readonly parent = 'erlang';

  /**
   * 3.16.0 is the first release which supports OTP 24, the oldest erlang
   * containerbase installs, 3.16.1 fixes its TLS certificate validation.
   */
  override readonly minVersion = '3.16.1';

  /**
   * Downloads the `rebar3` escript, which runs on every architecture, from the
   * tool-versions data into the versioned `bin` folder.
   * @throws when the data has no file for the version
   */
  override async install(version: string): Promise<void> {
    const file = await this.downloadToolFile(version);
    if (!file) {
      throw new Error(`There is no tool-versions file for rebar3 ${version}`);
    }

    await this.pathSvc.ensureToolPath(this.name);

    const path = await this.pathSvc.createVersionedToolPath(
      this.name,
      version,
      'bin',
    );
    await fs.copyFile(file, join(path, this.name));
    await fs.chmod(join(path, this.name), this.envSvc.umask);
  }

  /** Links the `rebar3` escript into the global bin folder. */
  override async link(version: string): Promise<void> {
    const src = join(this.pathSvc.versionedToolPath(this.name, version), 'bin');
    await this.shellwrapper({ srcDir: src });
  }

  /** Checks that `rebar3 version` runs, which needs a working erlang. */
  override async test(_version: string): Promise<void> {
    await this._spawn(this.name, ['version']);
  }
}
