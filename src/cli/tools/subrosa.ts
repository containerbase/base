import { join } from 'node:path';
import { injectFromHierarchy, injectable } from 'inversify';
import { BaseInstallService } from '../install-tool/base-install.service.ts';

@injectable()
@injectFromHierarchy()
export class SubrosaInstallService extends BaseInstallService {
  readonly name = 'subrosa';

  /** Installs the verified GNU/Linux binary for the host architecture. */
  override async install(version: string): Promise<void> {
    const arch = this.envSvc.arch === 'arm64' ? 'aarch64' : 'x86_64';
    const dir = `subrosa-${arch}-unknown-linux-gnu`;
    const file = await this.downloadNamedToolFile(version, `${dir}.tar.gz`);
    if (!file) {
      throw new Error(`There is no tool-versions file for subrosa ${version} on ${arch}`);
    }
    await this.pathSvc.ensureToolPath(this.name);
    const cwd = await this.pathSvc.createVersionedToolPath(this.name, version, 'bin');
    await this.compress.extract({ file, cwd, strip: 1, files: [`${dir}/sr`] });
  }

  /** Exposes the native command as sr. */
  override async link(version: string): Promise<void> {
    const srcDir = join(this.pathSvc.versionedToolPath(this.name, version), 'bin');
    await this.shellwrapper({ name: 'sr', srcDir });
  }

  /** Executes the installed binary. */
  override async test(_version: string): Promise<void> {
    await this._spawn('sr', ['--version']);
  }
}
