import { Container, injectFromHierarchy, injectable } from 'inversify';
import type { ShellWrapperConfig } from '../services/index.ts';
import {
  BuildListService,
  DataService,
  IpcClient,
  LinkToolService,
  PathService,
  TOOL_VERSION_RESOLVER,
  ToolVersionResolverService,
  VersionService,
  createContainer,
} from '../services/index.ts';
import { ApkoInstallService } from '../tools/apko.ts';
import { ApmInstallService } from '../tools/apm.ts';
import { AubeInstallService } from '../tools/aube.ts';
import { BazeliskInstallService } from '../tools/bazelisk.ts';
import { BufInstallService } from '../tools/buf.ts';
import { BunInstallService } from '../tools/bun.ts';
import { DartInstallService } from '../tools/dart/index.ts';
import { DenoInstallService } from '../tools/deno.ts';
import { DevboxInstallService } from '../tools/devbox.ts';
import { BuildxInstallService } from '../tools/docker/buildx.ts';
import { DockerComposeInstallService } from '../tools/docker/compose.ts';
import { DockerInstallService } from '../tools/docker/index.ts';
import { DotnetInstallService } from '../tools/dotnet/index.ts';
import { MonoInstallService } from '../tools/dotnet/mono.ts';
import { NugetInstallService } from '../tools/dotnet/nuget.ts';
import { PaketInstallService } from '../tools/dotnet/paket.ts';
import { PowershellInstallService } from '../tools/dotnet/powershell.ts';
import { ElixirInstallService } from '../tools/erlang/elixir.ts';
import { ErlangInstallService } from '../tools/erlang/index.ts';
import { Rebar3InstallService } from '../tools/erlang/rebar3.ts';
import { FlutterInstallService } from '../tools/flutter.ts';
import { FluxInstallService } from '../tools/flux.ts';
import { GhInstallService } from '../tools/gh.ts';
import { GitInstallService } from '../tools/git/index.ts';
import { GitLfsInstallService } from '../tools/git/lfs.ts';
import { GleamInstallService } from '../tools/gleam.ts';
import { GolangInstallService } from '../tools/golang.ts';
import { CabalInstallService } from '../tools/haskell/cabal.ts';
import { GhcInstallService } from '../tools/haskell/ghc.ts';
import { HelmInstallService } from '../tools/helm.ts';
import { HelmfileInstallService } from '../tools/helmfile.ts';
import { ResolverMap, getToolType, packageName } from '../tools/index.ts';
import { AndroidSdkCmdlineToolsInstallService } from '../tools/java/android.ts';
import { GradleInstallService } from '../tools/java/gradle.ts';
import {
  JavaInstallService,
  JavaJdkInstallService,
  JavaJreInstallService,
} from '../tools/java/index.ts';
import { MavenInstallService } from '../tools/java/maven.ts';
import { SbtInstallService } from '../tools/java/sbt.ts';
import { ScalaInstallService } from '../tools/java/scala.ts';
import { JsonnetBundlerInstallService } from '../tools/jb.ts';
import { JqInstallService } from '../tools/jq.ts';
import { JuliaInstallService } from '../tools/julia.ts';
import { KubectlInstallService } from '../tools/kubectl.ts';
import { KustomizeInstallService } from '../tools/kustomize.ts';
import { MiseInstallService } from '../tools/mise.ts';
import { NixInstallService } from '../tools/nix.ts';
import { NodeInstallService } from '../tools/node/index.ts';
import {
  RenovateInstallService,
  YarnInstallService,
  YarnSlimInstallService,
} from '../tools/node/npm.ts';
import { NpmBaseInstallService } from '../tools/node/utils.ts';
import { VpInstallService } from '../tools/node/vp.ts';
import { NubInstallService } from '../tools/nub.ts';
import { ComposerInstallService } from '../tools/php/composer.ts';
import { PhpInstallService } from '../tools/php/index.ts';
import { PixiInstallService } from '../tools/pixi.ts';
import { ProtocInstallService } from '../tools/protoc.ts';
import { ConanInstallService } from '../tools/python/conan.ts';
import { PythonInstallService } from '../tools/python/index.ts';
import { PipBaseInstallService } from '../tools/python/utils.ts';
import { CocoapodsInstallService } from '../tools/ruby/cocoapods.ts';
import { RubyInstallService } from '../tools/ruby/index.ts';
import { RubyBaseInstallService } from '../tools/ruby/utils.ts';
import { RustInstallService } from '../tools/rust.ts';
import { SkopeoInstallService } from '../tools/skopeo.ts';
import { SopsInstallService } from '../tools/sops.ts';
import { SwiftInstallService } from '../tools/swift.ts';
import { TerraformInstallService } from '../tools/terraform.ts';
import { TofuInstallService } from '../tools/tofu.ts';
import { VendirInstallService } from '../tools/vendir.ts';
import {
  bindVersionResolvers,
  createGenericVersionResolver,
} from '../tools/version-resolvers.ts';
import { WallyInstallService } from '../tools/wally.ts';
import { NotSupported } from '../utils/codes.ts';
import {
  type HostDistroCode,
  type InstallToolType,
  type ToolType,
  logger,
} from '../utils/index.ts';
import type { BaseInstallService } from './base-install.service.ts';
import {
  V1ToolInstallService,
  V2ToolInstallService,
} from './install-legacy-tool.service.ts';
import {
  INSTALL_TOOL_TOKEN,
  InstallToolService,
} from './install-tool.service.ts';

/**
 * Creates a container with all install services, including a generic one for
 * every v2 shell tool. The generic ones are bound last, so a modern service
 * wins over a custom v2 shell tool with the same name.
 */
export async function prepareInstallContainer(): Promise<Container> {
  logger.trace('preparing install container');
  const container = createContainer();

  // core services
  container.bind(InstallToolService).toSelf();
  container.bind(V1ToolInstallService).toSelf();

  // modern tool services
  container.bind(INSTALL_TOOL_TOKEN).to(AndroidSdkCmdlineToolsInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(ApkoInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(ApmInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(AubeInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(ComposerInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(BazeliskInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(BuildxInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(BufInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(BunInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(CabalInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(CocoapodsInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(ConanInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(DartInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(DenoInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(DevboxInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(DockerInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(DockerComposeInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(DotnetInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(ElixirInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(ErlangInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(FlutterInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(FluxInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(GhInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(GitInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(GitLfsInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(GhcInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(GleamInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(GolangInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(GradleInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(HelmInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(HelmfileInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(JavaInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(JavaJreInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(JavaJdkInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(JqInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(JsonnetBundlerInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(JuliaInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(KubectlInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(KustomizeInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(MavenInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(MiseInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(MonoInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(NixInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(NugetInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(NodeInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(NubInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(PaketInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(PhpInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(PixiInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(PowershellInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(ProtocInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(PythonInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(Rebar3InstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(RenovateInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(RubyInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(RustInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(SbtInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(ScalaInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(SkopeoInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(SopsInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(SwiftInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(TerraformInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(TofuInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(VendirInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(VpInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(WallyInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(YarnInstallService);
  container.bind(INSTALL_TOOL_TOKEN).to(YarnSlimInstallService);

  // v2 tool services
  const pathSvc = await container.getAsync(PathService);
  const legacyTools = await pathSvc.findLegacyTools();
  for (const tool of legacyTools) {
    @injectable()
    @injectFromHierarchy()
    class GenericInstallService extends V2ToolInstallService {
      override readonly name: string = tool;
    }
    container.bind(INSTALL_TOOL_TOKEN).to(GenericInstallService);
  }

  logger.trace('preparing install container done');
  return container;
}

/** Creates a container with all tool version resolvers. */
function prepareResolveContainer(): Container {
  logger.trace('preparing resolve container');
  const container = createContainer();

  bindVersionResolvers(container);

  logger.trace('preparing container done');
  return container;
}

/**
 * The parent tool a dynamically installed tool is installed for.
 */
const dynamicParents: Record<InstallToolType, string> = {
  gem: 'ruby',
  npm: 'node',
  pip: 'python',
};

/**
 * A tool `install-tool` accepts by name.
 */
export interface SupportedTool {
  /**
   * Tool name
   */
  name: string;
  /**
   * The package manager installing the tool.
   */
  type?: ToolType;
  /**
   * The tool this tool depends on, eg. composer depends on php.
   */
  parent?: string;
  /**
   * Deprecated tools should not be used any more.
   */
  deprecated?: true;
  /**
   * The tool can only be installed as root, so only at image build time.
   */
  root?: true;
  /**
   * The oldest version containerbase supports for the tool, on the default
   * distro.
   */
  minVersion?: string;
  /**
   * The oldest version supported on an Ubuntu release, for the releases whose
   * floor differs from `minVersion`, the floor on the default distro.
   */
  distroMinVersion?: Partial<Record<HostDistroCode, string>>;
}

/**
 * Adds the tools which are implicitly mapped to `install-<type>`, they have no
 * install service of their own.
 */
function addDynamicTools(
  tools: Map<string, SupportedTool>,
  map: Record<string, InstallToolType>,
): void {
  for (const [name, type] of Object.entries(map)) {
    tools.set(name, {
      name,
      type,
      parent: dynamicParents[type],
    });
  }
}

/**
 * Lists all tools `install-tool` supports, sorted by name.
 *
 * Tools installed with an arbitrary package name via `install-gem`,
 * `install-npm` or `install-pip` are not included, as that list is unbounded.
 * The v1 shell tools are not included either, this repository ships none and
 * they have no install service to describe. Tools which need root to install
 * are included, marked with `root`.
 */
export async function listSupportedTools(): Promise<SupportedTool[]> {
  const container = await prepareInstallContainer();
  const tools = new Map<string, SupportedTool>();

  // the implicit mappings first, a tool with an install service overrides them
  addDynamicTools(tools, ResolverMap);

  const toolSvcs =
    await container.getAllAsync<BaseInstallService>(INSTALL_TOOL_TOKEN);
  for (const svc of toolSvcs) {
    tools.set(svc.name, {
      name: svc.name,
      ...(svc.type && { type: svc.type }),
      ...(svc.parent && { parent: svc.parent }),
      ...(svc.needsRoot && { root: true }),
      ...(svc.minVersion && { minVersion: svc.minVersion }),
      ...(svc.distroMinVersion && {
        distroMinVersion: svc.distroMinVersion,
      }),
    });
  }

  // explicit locale, the generated data must not depend on the system locale
  return Array.from(tools.values()).sort((a, b) =>
    a.name.localeCompare(b.name, 'en', { numeric: true }),
  );
}

/**
 * Installs a tool version. For a `gem`, `npm` or `pip` type, a generic
 * install service is registered for the package first, which installs the
 * package without the type prefix of `tool`, see `packageKey`.
 */
export async function installTool(
  tool: string,
  version: string,
  dryRun = false,
  type?: InstallToolType,
): Promise<number | void> {
  const container = await prepareInstallContainer();
  const pkg = packageName(tool);
  if (type) {
    const verSvc = await container.getAsync(VersionService);
    await verSvc.setType(tool, type);
    switch (type) {
      case 'gem': {
        @injectable()
        @injectFromHierarchy()
        class GenericInstallService extends RubyBaseInstallService {
          override readonly name: string = tool;

          /** The gem, without the type prefix. */
          protected override tool(_version: string): string {
            return pkg;
          }

          /** Packages need no prepare step. */
          override needsPrepare(): boolean {
            return false;
          }

          /** Tests the package, ignoring failures of the version check. */
          override async test(version: string): Promise<void> {
            try {
              // some npm packages may not have a `--version` flag
              await super.test(version);
            } catch (err) {
              logger.debug(err);
            }
          }
        }
        container.bind(INSTALL_TOOL_TOKEN).to(GenericInstallService);
        break;
      }
      case 'npm': {
        @injectable()
        @injectFromHierarchy()
        class GenericInstallService extends NpmBaseInstallService {
          override readonly name: string = tool;

          /** The npm package, without the type prefix. */
          protected override tool(_version: string): string {
            return pkg;
          }

          /** Packages need no prepare step. */
          override needsPrepare(): boolean {
            return false;
          }

          /** Tests the package, ignoring failures of the version check. */
          override async test(version: string): Promise<void> {
            try {
              // some npm packages may not have a `--version` flag
              await super.test(version);
            } catch (err) {
              logger.debug(err);
            }
          }
        }
        container.bind(INSTALL_TOOL_TOKEN).to(GenericInstallService);
        break;
      }
      case 'pip': {
        @injectable()
        @injectFromHierarchy()
        class GenericInstallService extends PipBaseInstallService {
          override readonly name: string = tool;

          /** The pip package, without the type prefix. */
          protected override tool(_version: string): string {
            return pkg;
          }

          /** Packages need no prepare step. */
          override needsPrepare(): boolean {
            return false;
          }

          /**
           * Tests the package, ignoring failures of the version check unless
           * it is a known pip tool.
           */
          override async test(version: string): Promise<void> {
            try {
              // some pip packages may not have a `--version` flag
              await super.test(version);
            } catch (err) {
              if (getToolType(ResolverMap, pkg) === 'pip') {
                // those tools are known and should work, also as a package
                throw err;
              }
              logger.debug(err);
            }
          }
        }
        container.bind(INSTALL_TOOL_TOKEN).to(GenericInstallService);
        break;
      }
    }
  }

  const svc = await container.getAsync(InstallToolService);
  return svc.install(tool, version, dryRun);
}

/**
 * Creates a shell wrapper for a tool binary, through the ipc server of the
 * running install when there is one, else directly. The running install has
 * already checked the folders, so only a direct link checks the bin folder.
 *
 * @throws when the bin folder is not writable
 */
export async function linkTool(
  tool: string,
  options: ShellWrapperConfig,
): Promise<number | void> {
  const container = createContainer();

  const svc = await container.getAsync(IpcClient);
  if (!(await svc.hasServer())) {
    logger.debug('ipc server not running, linking tool directly');
    const pathSvc = await container.getAsync(PathService);
    await pathSvc.ensureWritableDirs(pathSvc.binDir);
    const ltSvc = await container.getAsync(LinkToolService);
    await ltSvc.legacyShellwrapper(tool, options);
    return 0;
  }

  logger.debug('ipc server found, linking tool via ipc');
  await svc.start();
  try {
    return await svc.linkTool(tool, options);
  } finally {
    svc.stop();
  }
}

/**
 * Resolves the version to install, eg. `latest` to a concrete version. For a
 * `gem`, `npm` or `pip` type, a generic resolver is registered after the tool
 * resolvers, so a tool's own resolver wins.
 * @param data - whether the resolvers may read the tool-versions data first:
 * true for `install-tool`, false for `install-gem`, `install-npm` and
 * `install-pip`, which always ask their registry
 */
export async function resolveVersion(
  tool: string,
  version: string | undefined,
  type?: InstallToolType,
  data = true,
): Promise<string | undefined> {
  const container = prepareResolveContainer();

  if (type) {
    container
      .bind(TOOL_VERSION_RESOLVER)
      .to(createGenericVersionResolver(type, tool));
  }
  const svc = await container.getAsync(ToolVersionResolverService);
  return svc.resolve(tool, version, data);
}

interface UninstallToolConfig {
  tool: string;
  version?: string | undefined;
  dryRun?: boolean;
  recursive?: boolean;
  type?: InstallToolType | undefined;
}

/**
 * Uninstalls a tool version, or all versions without one. Generic install
 * services are registered for every installed `gem`, `npm` or `pip` package.
 * A package name, see `packageKey`, which isn't installed while the name
 * without the type is installed as a tool, eg. by `install-tool pnpm`, fails
 * with an error pointing to `uninstall-tool`.
 *
 * @throws when the containerbase folders are not writable, except for a dry
 * run
 */
export async function uninstallTool({
  tool,
  version,
  dryRun = false,
  recursive = false,
}: UninstallToolConfig): Promise<number | void> {
  const container = await prepareUninstallContainer(dryRun);
  const name = packageName(tool);
  if (name !== tool) {
    const verSvc = await container.getAsync(VersionService);
    if (
      !(await verSvc.findInstalled(tool)).length &&
      (await verSvc.findInstalled(name)).length
    ) {
      logger.error(
        { tool: name },
        `${name} is installed as a tool, not as a package, use \`uninstall-tool ${name}\``,
      );
      return NotSupported;
    }
  }
  const svc = await container.getAsync(InstallToolService);
  return svc.uninstall(tool, version, dryRun, recursive);
}

/**
 * Sets up `/opt/containerbase` from the build-time list of the image, when it
 * differs from the copy on the volume, see `InstallToolService.setupVolume`.
 * Without a difference, eg. in an image without a volume, it only reads two
 * small files. A failure is only logged, as the shims install what is missing.
 */
export async function setupVolume(): Promise<void> {
  try {
    const base = createContainer();
    const list = await base.getAsync(BuildListService);
    if (!(await list.changed())) {
      return;
    }
    logger.debug('setting up the volume from the build-time list');
    // the base folders of the empty volume first, with the owner and mode
    // containerbase sets, before the databases load or the setup writes
    await (await base.getAsync(PathService)).ensureBasePaths();
    const container = await prepareInstallContainer();
    await (await container.getAsync(InstallToolService)).setupVolume();
  } catch (err) {
    logger.warn({ err }, 'cannot set up the volume');
  }
}

/**
 * Makes a command of an installed tool run again, see
 * `InstallToolService.ensure`. Generic install services are registered for
 * every installed `gem`, `npm` or `pip` package.
 *
 * @throws when the containerbase folders are not writable or the install
 * fails
 */
export async function ensureTool(command: string): Promise<number | void> {
  const container = await prepareUninstallContainer(false);
  const svc = await container.getAsync(InstallToolService);
  return svc.ensure(command);
}

/**
 * Creates the install container with a generic install service for every
 * installed `gem`, `npm` or `pip` package, so they can be uninstalled or
 * installed again by `ensure`. Like for `installTool`, they install the
 * package without the type prefix of the recorded name, see `packageKey`. A
 * dry run opens the databases read-only, so they are never written.
 *
 * @throws when the containerbase folders are not writable, except for a dry
 * run
 */
export async function prepareUninstallContainer(
  dryRun: boolean,
): Promise<Container> {
  const container = await prepareInstallContainer();
  if (dryRun) {
    // only reads, so the databases are never written
    (await container.getAsync(DataService)).readOnly();
  } else {
    await (await container.getAsync(PathService)).ensureWritable();
  }
  const verSvc = await container.getAsync(VersionService);
  for (const { name: tool, type } of await verSvc.getTypes()) {
    const pkg = packageName(tool);
    switch (type) {
      case 'gem': {
        @injectable()
        @injectFromHierarchy()
        class GenericInstallService extends RubyBaseInstallService {
          override readonly name: string = tool;

          /** The gem, without the type prefix. */
          protected override tool(_version: string): string {
            return pkg;
          }
        }
        container.bind(INSTALL_TOOL_TOKEN).to(GenericInstallService);
        break;
      }
      case 'npm': {
        @injectable()
        @injectFromHierarchy()
        class GenericInstallService extends NpmBaseInstallService {
          override readonly name: string = tool;

          /** The npm package, without the type prefix. */
          protected override tool(_version: string): string {
            return pkg;
          }
        }
        container.bind(INSTALL_TOOL_TOKEN).to(GenericInstallService);
        break;
      }
      case 'pip': {
        @injectable()
        @injectFromHierarchy()
        class GenericInstallService extends PipBaseInstallService {
          override readonly name: string = tool;

          /** The pip package, without the type prefix. */
          protected override tool(_version: string): string {
            return pkg;
          }
        }
        container.bind(INSTALL_TOOL_TOKEN).to(GenericInstallService);
        break;
      }
    }
  }
  return container;
}
