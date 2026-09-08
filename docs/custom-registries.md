# Custom registries

It's now possible to change the registries used by the `install-tool` and `prepare-tool` commands.
This can be done by url replacements.
You can find the default urls in the tool sections below.

## General configuration

The number of `URL_REPLACE_*_FROM` and `URL_REPLACE_*_TO` environment variables must match.
Theses variables are case sensitive.
The numbers will be processed in numerical order and can have gaps.
Each `URL_REPLACE_*_FROM` replaces the url only when it starts with it, applied to the result of the replacements before.
With `CONTAINERBASE_CDN` set, its rewrite runs first, so match the cdn url, see [containerbase CDN](./cdn.md).
Use the full url prefix with `http://` or `https://`, a `URL_REPLACE_*_FROM` without one, like a bare host, prints a warning.

```Dockerfile
FROM containerbase/base

ENV URL_REPLACE_5_FROM=https://storage.googleapis.com/dart-archive/channels/stable/release/
ENV URL_REPLACE_5_TO=https://artifactory.proxy.test/virtual/dart-archive/

ENV URL_REPLACE_0_FROM=https://download.docker.com/linux/static/stable/
ENV URL_REPLACE_0_TO=https://artifactory.proxy.test/virtual/docker-com/

# renovate: datasource=github-releases packageName=moby/moby
RUN install-tool docker v24.0.2

# renovate: datasource=docker
RUN install-tool dart 2.18.0
```

## GitHub (github.com)

GitHub releases are redirecting from `https://github.com/<org>/<repo>/releases/download/<version>/<file>` to `https://objects.githubusercontent.com/<some-url>` which seems to be an Amazon S3 bucket.

## Tool versions data (containerbase.github.io)

The image ships the tool versions data, which lists the files and checksums of the tool versions.
For a version without embedded data, it's fetched from:

- `<https://containerbase.github.io/tool-versions/v1/>`

Samples:

```txt
https://containerbase.github.io/tool-versions/v1/mise.json
https://containerbase.github.io/tool-versions/v1/mise.integrity.json
https://containerbase.github.io/tool-versions/v1/mise/2026.2.13.json
```

The tools then download the listed files from the urls shown in their sections below, without their checksum files.
Installing an exact version which isn't in the embedded data looks it up online first, before the tool's own download, so a blocked host costs the request timeout.

Resolving a missing version, `latest` or a major or major.minor version of a tool from the data reads `<tool>.json` online too, when the embedded data is older than the max age (24 hours by default, set by `CONTAINERBASE_RESOLVER_MAX_AGE`), was built in the future because the clock of the container is behind, or has no `release.json`, with the embedded data as fallback, see [tool-versions data](./tools.md#tool-versions-data).
A tool-versions request gives up after at most 30 s.
Set `CONTAINERBASE_RESOLVER_OFFLINE=true` to never read the online data, a version which isn't in the embedded data is then downloaded from the source of its installer.

## `apko`

apko releases are downloaded from:

- `<https://github.com/chainguard-dev/apko/releases>`

Samples:

```txt
https://github.com/chainguard-dev/apko/releases/download/v0.30.11/apko_0.30.11_linux_amd64.tar.gz
https://github.com/chainguard-dev/apko/releases/download/v0.30.11/apko_0.30.11_linux_arm64.tar.gz
https://github.com/chainguard-dev/apko/releases/download/v0.30.11/checksums.txt
```

## `apm`

APM (Agent Package Manager) releases are downloaded from:

- `https://github.com/microsoft/apm/releases`

Samples:

```txt
https://github.com/microsoft/apm/releases/download/v0.24.0/apm-linux-x86_64.tar.gz
https://github.com/microsoft/apm/releases/download/v0.24.0/apm-linux-x86_64.tar.gz.sha256
https://github.com/microsoft/apm/releases/download/v0.24.0/apm-linux-arm64.tar.gz
https://github.com/microsoft/apm/releases/download/v0.24.0/apm-linux-arm64.tar.gz.sha256
```

## `aube`

Aube releases are downloaded from the urls of the [tool versions data](#tool-versions-data-containerbasegithubio), which point to:

- `https://github.com/aubepkg/aube/releases`

Samples:

```txt
https://github.com/aubepkg/aube/releases/download/v1.41.0/aube-v1.41.0-aarch64-unknown-linux-gnu.tar.gz
https://github.com/aubepkg/aube/releases/download/v1.41.0/aube-v1.41.0-x86_64-unknown-linux-gnu.tar.gz
```

## `bazelisk`

Bazelisk releases are downloaded from:

- `https://github.com/bazelbuild/bazelisk/releases`

Samples:

```txt
https://github.com/bazelbuild/bazelisk/releases/download/v1.19.0/bazelisk-linux-amd64
https://github.com/bazelbuild/bazelisk/releases/download/v1.19.0/bazelisk-linux-arm64
```

## `buf`

Buf releases are downloaded from:

- `https://github.com/bufbuild/buf/releases`

Samples:

```txt
https://github.com/bufbuild/buf/releases/download/v1.67.0/buf-Linux-x84_64.tar.gz
https://github.com/bufbuild/buf/releases/download/v1.67.0/buf-Linux-aarch64.tar.gz
https://github.com/bufbuild/buf/releases/download/v1.67.0/sha256.txt
```

## `bun`

Bun releases are downloaded from:

- `https://github.com/oven-sh/bun/releases`

Samples:

```txt
https://github.com/oven-sh/bun/releases/download/bun-v1.0.0/bun-linux-x64.zip
https://github.com/oven-sh/bun/releases/download/bun-v1.0.0/bun-linux-x64-baseline.zip
https://github.com/oven-sh/bun/releases/download/bun-v1.0.0/bun-linux-aarch64.zip
https://github.com/oven-sh/bun/releases/download/bun-v1.0.0/SHASUMS256.txt
```

## `dart`

Dart releases are downloaded from:

- `https://storage.googleapis.com/dart-archive/channels/stable/release`

Samples:

```txt
https://storage.googleapis.com/dart-archive/channels/stable/release/1.11.0/sdk/dartsdk-linux-x64-release.zip
https://storage.googleapis.com/dart-archive/channels/stable/release/2.18.0/sdk/dartsdk-linux-x64-release.zip
https://storage.googleapis.com/dart-archive/channels/stable/release/2.19.4/sdk/dartsdk-linux-x64-release.zip.sha256sum
https://storage.googleapis.com/dart-archive/channels/stable/release/2.19.4/sdk/dartsdk-linux-arm64-release.zip
https://storage.googleapis.com/dart-archive/channels/stable/release/2.19.4/sdk/dartsdk-linux-arm64-release.zip.sha256sum
```

## `deno`

Deno releases are downloaded from:

- `https://github.com/denoland/deno/releases`

Samples:

```txt
https://github.com/denoland/deno/releases/download/v2.4.5/deno-aarch64-unknown-linux-gnu.zip
https://github.com/denoland/deno/releases/download/v2.4.5/deno-aarch64-unknown-linux-gnu.zip.sha256sum
https://github.com/denoland/deno/releases/download/v2.4.5/deno-x86_64-unknown-linux-gnu.zip
https://github.com/denoland/deno/releases/download/v2.4.5/deno-x86_64-unknown-linux-gnu.zip.sha256sum
```

## `devbox`

Devbox releases are downloaded from:

- `https://github.com/jetify-com/devbox/releases`

Samples:

```txt
https://github.com/jetify-com/devbox/releases/download/0.12.0/devbox_0.12.0_linux_amd64.tar.gz
https://github.com/jetify-com/devbox/releases/download/0.12.0/devbox_0.12.0_linux_arm64.tar.gz
https://github.com/jetify-com/devbox/releases/download/0.12.0/checksums.txt
```

## `devenv`

Devenv releases are downloaded from:

- `https://github.com/containerbase/devenv-prebuild/releases`

Samples:

```txt
https://github.com/containerbase/devenv-prebuild/releases/download/2.3.1/devenv-2.3.1-x86_64.tar.xz.sha512
https://github.com/containerbase/devenv-prebuild/releases/download/2.3.1/devenv-2.3.1-x86_64.tar.xz
https://github.com/containerbase/devenv-prebuild/releases/download/2.3.1/devenv-2.3.1-aarch64.tar.xz.sha512
https://github.com/containerbase/devenv-prebuild/releases/download/2.3.1/devenv-2.3.1-aarch64.tar.xz
https://github.com/containerbase/devenv-prebuild/releases/latest/download/version
```

## `docker`

Docker releases are downloaded from:

- `https://download.docker.com/linux/static/stable`

Samples:

```txt
https://download.docker.com/linux/static/stable/x86_64/docker-20.10.7.tgz
https://download.docker.com/linux/static/stable/aarch64/docker-24.0.5.tgz
```

## `dotnet`

Dotnet releases are downloaded from:

- `https://builds.dotnet.microsoft.com/dotnet/Sdk`

Samples:

```txt
https://builds.dotnet.microsoft.com/dotnet/Sdk/6.0.413/dotnet-sdk-6.0.413-linux-x64.tar.gz
https://builds.dotnet.microsoft.com/dotnet/Sdk/6.0.413/dotnet-sdk-6.0.413-linux-arm64.tar.gz
```

### `mono`

Mono releases are downloaded from:

- `https://github.com/containerbase/mono-prebuild/releases`

Samples:

```txt
https://github.com/containerbase/mono-prebuild/releases/download/6.14.1/mono-6.14.1-jammy-x86_x64.tar.xz.sha512
https://github.com/containerbase/mono-prebuild/releases/download/6.14.1/mono-6.14.1-jammy-x86_x64.tar.xz
https://github.com/containerbase/mono-prebuild/releases/download/6.14.1/mono-6.14.1-jammy-aarch64.tar.xz.sha512
https://github.com/containerbase/mono-prebuild/releases/download/6.14.1/mono-6.14.1-jammy-aarch64.tar.xz
```

#### `nuget`

Nuget releases are downloaded from:

- `https://dist.nuget.org`

The last url is used to find the latest version if no version was provided.

Samples:

```txt
https://dist.nuget.org/win-x86-commandline/v6.14.1/nuget.exe
https://dist.nuget.org/tools.json
```

### `paket`

Paket releases are downloaded with `dotnet tool install paket` from:

- `https://api.nuget.org/`

### `powershell`

Powershell releases are downloaded from:

- `https://github.com/PowerShell/PowerShell/releases`

Samples:

```txt
https://github.com/PowerShell/PowerShell/releases/download/v7.4.1/powershell-7.4.1-linux-arm64.tar.gz
https://github.com/PowerShell/PowerShell/releases/download/v7.4.1/powershell-7.4.1-linux-x64.tar.gz
https://github.com/PowerShell/PowerShell/releases/download/v7.4.1/hashes.sha256
```

## `erlang`

Erlang releases are downloaded from:

- `https://github.com/containerbase/erlang-prebuild/releases`

Samples:

```txt
https://github.com/containerbase/erlang-prebuild/releases/download/25.3.2.8/erlang-25.3.2.8-jammy-x86_64.tar.xz.sha512
https://github.com/containerbase/erlang-prebuild/releases/download/25.3.2.8/erlang-25.3.2.8-jammy-x86_64.tar.xz
https://github.com/containerbase/erlang-prebuild/releases/download/25.3.2.8/erlang-25.3.2.8-jammy-aarch64.tar.xz.sha512
https://github.com/containerbase/erlang-prebuild/releases/download/25.3.2.8/erlang-25.3.2.8-jammy-aarch64.tar.xz
```

### `elixir`

Elixir releases are downloaded from:

- `https://github.com/elixir-lang/elixir/releases`

Samples:

```txt
https://github.com/elixir-lang/elixir/releases/download/v1.16.0/elixir-otp-24.zip.sha256sum
https://github.com/elixir-lang/elixir/releases/download/v1.16.0/elixir-otp-24.zip
https://github.com/elixir-lang/elixir/releases/download/v1.14.0/elixir-otp-23.zip
https://github.com/elixir-lang/elixir/releases/download/v1.13.0/Precompiled.zip
https://github.com/elixir-lang/elixir/releases/download/v1.20.0/elixir-otp-27.zip
```

## `flutter`

Flutter releases are downloaded from:

- `https://github.com/containerbase/flutter-prebuild/releases`

Samples:

```txt
https://github.com/containerbase/flutter-prebuild/releases/download/3.13.7/flutter-3.13.7-x86_64.tar.xz
https://github.com/containerbase/flutter-prebuild/releases/download/3.13.7/flutter-3.13.7-x86_64.tar.xz.sha512
https://github.com/containerbase/flutter-prebuild/releases/download/3.13.7/flutter-3.13.7-aarch64.tar.xz
https://github.com/containerbase/flutter-prebuild/releases/download/3.13.7/flutter-3.13.7-aarch64.tar.xz.sha512
```

## `flux`

Flux releases are downloaded from:

- `https://github.com/fluxcd/flux2/releases`

Samples:

```txt
https://github.com/fluxcd/flux2/releases/download/v0.19.0/flux_0.19.0_linux_amd64.tar.gz
https://github.com/fluxcd/flux2/releases/download/v2.1.0/flux_2.1.0_linux_arm64.tar.gz
```

## `gh`

GitHub CLI releases are downloaded from:

- `https://github.com/cli/cli/releases`

Samples:

```txt
https://github.com/cli/cli/releases/download/v2.97.0/gh_2.97.0_linux_amd64.tar.gz
https://github.com/cli/cli/releases/download/v2.97.0/gh_2.97.0_linux_arm64.tar.gz
https://github.com/cli/cli/releases/download/v2.97.0/gh_2.97.0_checksums.txt
```

## `git`

Git releases are downloaded from:

- `https://github.com/containerbase/git-prebuild/releases`

The last url is used to find the latest version: for a missing version, `latest` or a partial version when the [tool versions data](#tool-versions-data-containerbasegithubio) has no match, and for an exact version before `2.48.0` or any other version which isn't an exact `X.Y.Z` one, which never ask the data.

Samples:

```txt
https://github.com/containerbase/git-prebuild/releases/download/2.56.0/git-2.56.0-noble-x86_64.tar.xz.sha512
https://github.com/containerbase/git-prebuild/releases/download/2.56.0/git-2.56.0-noble-x86_64.tar.xz
https://github.com/containerbase/git-prebuild/releases/download/2.56.0/git-2.56.0-noble-aarch64.tar.xz.sha512
https://github.com/containerbase/git-prebuild/releases/download/2.56.0/git-2.56.0-noble-aarch64.tar.xz
https://github.com/containerbase/git-prebuild/releases/latest/download/version
```

Noble and resolute both use the noble builds.

The checksum of the download comes from the tool versions data, without data the download is verified against its `.sha512` file, so a mirror needs to provide both files.
An exact `X.Y.Z` version from `2.48.0` on is downloaded as is, a release without a prebuild fails the download.
A partial version, like `2.50`, resolves from the tool versions data first, to the newest `2.50.x`.
A partial version without a match in the data, a version before `2.48.0` or any other version which isn't an exact `X.Y.Z` one, like a prerelease `2.57.0-rc0` or a vendor version like `2.43.0-1ubuntu1`, falls back to the newest prebuild with a warning.
The runtime libraries git needs are installed via `apt` package manager by `prepare-tool git`, which `install-tool git` runs when git isn't prepared yet, see [custom base image](./custom-base-image.md#git).

### `git-lfs`

Git LFS releases are downloaded from:

- `https://github.com/git-lfs/git-lfs/releases`

Samples:

```txt
https://github.com/git-lfs/git-lfs/releases/download/v3.4.1/git-lfs-linux-amd64-v3.4.1.tar.gz
https://github.com/git-lfs/git-lfs/releases/download/v3.4.1/sha256sums.asc
```

## gleam

Gleam releases are downloaded from:

- `https://github.com/gleam-lang/gleam/releases`

Samples:

```txt
https://github.com/gleam-lang/gleam/releases/download/v0.34.1/gleam-v0.34.1-aarch64-unknown-linux-musl.tar.gz
https://github.com/gleam-lang/gleam/releases/download/v0.34.1/gleam-v0.34.1-aarch64-unknown-linux-musl.tar.gz.sha512
https://github.com/gleam-lang/gleam/releases/download/v0.34.1/gleam-v0.34.1-x86_64-unknown-linux-musl.tar.gz
https://github.com/gleam-lang/gleam/releases/download/v0.34.1/gleam-v0.34.1-x86_64-unknown-linux-musl.tar.gz.sha512
```

## `golang`

Go releases are downloaded from:

- `https://github.com/containerbase/golang-prebuild/releases`
- `https://dl.google.com/go/`
- `https://go.dev/dl/?mode=json&include=all`

The second url is used as fallback for older versions.
The third url is used to find the checksums.

Samples:

```txt
https://github.com/containerbase/golang-prebuild/releases/download/1.22.5/golang-1.22.5-x86_64.tar.xz.sha512
https://github.com/containerbase/golang-prebuild/releases/download/1.22.5/golang-1.22.5-x86_64.tar.xz
https://github.com/containerbase/golang-prebuild/releases/download/1.22.5/golang-1.22.5-aarch64.tar.xz.sha512
https://github.com/containerbase/golang-prebuild/releases/download/1.22.5/golang-1.22.5-aarch64.tar.xz
https://go.dev/dl/?mode=json&include=all
https://dl.google.com/go/go1.21.6.linux-arm64.tar.gz
https://dl.google.com/go/go1.17.5.linux-amd64.tar.gz
```

## `haskell`

Haskell tools are separated.

### `cabal`

Cabal releases are downloaded from:

- `https://downloads.haskell.org/~cabal/`

Releases since v3.18 only publish a generic `linux-unknown` build, earlier
releases publish a static `linux-deb10` build.

Samples:

```txt
https://downloads.haskell.org/~cabal/cabal-install-3.16.1.0/cabal-install-3.16.1.0-aarch64-linux-deb10.tar.xz
https://downloads.haskell.org/~cabal/cabal-install-3.16.1.0/cabal-install-3.16.1.0-x86_64-linux-deb10.tar.xz
https://downloads.haskell.org/~cabal/cabal-install-3.16.1.0/SHA256SUMS
https://downloads.haskell.org/~cabal/cabal-install-3.18.1.0/cabal-install-3.18.1.0-aarch64-linux-unknown.tar.xz
https://downloads.haskell.org/~cabal/cabal-install-3.18.1.0/cabal-install-3.18.1.0-x86_64-linux-unknown.tar.xz
https://downloads.haskell.org/~cabal/cabal-install-3.18.1.0/SHA256SUMS
```

### `ghc`

GHC releases are downloaded from:

- `https://downloads.haskell.org/~ghc/`

Samples:

```txt
https://downloads.haskell.org/~ghc/ghc-9.2.1/ghc-9.2.1-aarch64-deb10-linux.tar.xz
https://downloads.haskell.org/~ghc/ghc-9.2.1/ghc-9.2.1-x86_64-deb10-linux.tar.xz
https://downloads.haskell.org/~ghc/ghc-9.2.1/SHA256SUMS
```

## `helm`

Helm releases are downloaded from:

- `https://get.helm.sh`

Samples:

```txt
https://get.helm.sh/helm-v3.7.1-linux-amd64.tar.gz
```

## `helmfile`

Helmfile releases are downloaded from:

- `https://github.com/helmfile/helmfile/releases`

Samples:

```txt
https://github.com/helmfile/helmfile/releases/download/v0.161.0/helmfile_0.161.0_linux_amd64.tar.gz
```

## `java`

Java releases are downloaded from:

- `https://api.adoptium.net/v3/info/release_versions`
- `https://api.adoptium.net/v3/assets/version/`
- `https://github.com/adoptium/temurin<major>-binaries/releases`

Each major version has its own GitHub repository.
Without [tool versions data](#tool-versions-data-containerbasegithubio) the download url and checksum come from the Adoptium API.
`prepare-tool java` downloads the latest LTS jre, whose cacerts it copies, only from the tool versions data.

Samples:

```txt
https://api.adoptium.net/v3/info/release_versions?architecture=x64&heap_size=normal&image_type=jdk&os=linux&page=0&page_size=1&project=jdk&release_type=ga&sort_order=DESC&version=%5B11%2C12%29
https://api.adoptium.net/v3/assets/version/21.0.1+12.0.LTS?architecture=x86_64&image_type=jre&heap_size=normal&os=linux&page=0&page_size=1&project=jdk&semver=true
https://api.adoptium.net/v3/assets/version/11.0.22+7?architecture=x86_64&image_type=jdk&heap_size=normal&os=linux&page=0&page_size=1&project=jdk&semver=true
https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.1%2B12/OpenJDK21U-jre_x64_linux_hotspot_21.0.1_12.tar.gz
https://github.com/adoptium/temurin11-binaries/releases/download/jdk-11.0.22%2B7/OpenJDK11U-jdk_x64_linux_hotspot_11.0.22_7.tar.gz
```

### `android-sdk`

`android-sdk-cmdline-tools` releases are downloaded from:

- `https://dl.google.com/android/repository/`

The `repository2-3.xml` file is used to determine the checksum and find latest release of the `cmdline-tools`.
Without [tool versions data](#tool-versions-data-containerbasegithubio) the download is verified against the checksum of that file.

Samples:

```txt
https://dl.google.com/android/repository/commandlinetools-linux-14742923_latest.zip
https://dl.google.com/android/repository/repository2-3.xml
```

### `gradle`

Gradle releases are downloaded from:

- `https://services.gradle.org/distributions`
- `https://services.gradle.org/versions/current`

The second url is only used when `latest` is passed as version.
Then we try to find the latest version from the that url.

Samples:

```txt
https://services.gradle.org/versions/current
https://services.gradle.org/distributions/gradle-8.5-bin.zip
https://services.gradle.org/distributions/gradle-6.9.4-bin.zip
```

### `maven`

Maven releases are downloaded from:

- `https://github.com/containerbase/maven-prebuild/releases`
- `https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven`

The first url is preferred and the second is used for versions without a prebuild.
Without [tool versions data](#tool-versions-data-containerbasegithubio) the downloads are verified against their `.sha512` file, or `.sha1` for old Apache releases, so a mirror needs to provide both files.

Samples:

```txt
https://github.com/containerbase/maven-prebuild/releases/download/3.0.4/maven-3.0.4.tar.xz.sha512
https://github.com/containerbase/maven-prebuild/releases/download/3.0.4/maven-3.0.4.tar.xz
https://github.com/containerbase/maven-prebuild/releases/latest/download/version
https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.0.4/apache-maven-3.0.4-bin.tar.gz
https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.0.4/apache-maven-3.0.4-bin.tar.gz.sha1
https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.6.2/apache-maven-3.6.2-bin.tar
https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.6.2/apache-maven-3.6.2-bin.tar.gz.sha512
```

### `sbt`

SBT releases are downloaded from:

- `https://github.com/sbt/sbt/releases`

Samples:

```txt
https://github.com/sbt/sbt/releases/download/v1.5.5/sbt-1.5.5.tgz
https://github.com/sbt/sbt/releases/download/v1.5.5/sbt-1.5.5.tgz.sha256
```

### `scala`

Scala releases are downloaded from:

- `https://github.com/scala/scala/releases`
- `https://downloads.lightbend.com`

The first url is used for v2.10.5 and later, the second only for older releases.

Scala v3 is not supported.

Samples:

```txt
https://github.com/scala/scala/releases/download/v2.13.18/scala-2.13.18.tgz
https://downloads.lightbend.com/scala/2.10.4/scala-2.10.4.tgz
```

## `jb`

jsonnet-bundler releases are downloaded from:

- `https://github.com/jsonnet-bundler/jsonnet-bundler/releases`
- `https://github.com/containerbase/jb-prebuild/releases`

The first url is used for semver versions like `0.5.1`, the second for four part versions like `0.6.0.1`.
Without [tool versions data](#tool-versions-data-containerbasegithubio) the prebuild download is verified against its `.sha512` file, so a mirror needs to provide both files.

Samples:

```txt
https://github.com/jsonnet-bundler/jsonnet-bundler/releases/download/v0.5.1/jb-linux-amd64
https://github.com/containerbase/jb-prebuild/releases/download/0.6.0.1/jb-0.6.0.1-x86_64.tar.xz.sha512
https://github.com/containerbase/jb-prebuild/releases/download/0.6.0.1/jb-0.6.0.1-x86_64.tar.xz
https://github.com/containerbase/jb-prebuild/releases/download/0.6.0.1/jb-0.6.0.1-aarch64.tar.xz.sha512
https://github.com/containerbase/jb-prebuild/releases/download/0.6.0.1/jb-0.6.0.1-aarch64.tar.xz
```

## `jq`

jq releases are downloaded from:

- `https://github.com/jqlang/jq/releases`

The download is always verified against `sha256sum.txt`, so a mirror needs to provide both files.

Samples:

```txt
https://github.com/jqlang/jq/releases/download/jq-1.8.2/jq-linux-amd64
https://github.com/jqlang/jq/releases/download/jq-1.8.2/jq-linux-arm64
https://github.com/jqlang/jq/releases/download/jq-1.8.2/sha256sum.txt
```

## `julia`

Julia releases are downloaded from the urls of the [tool versions data](#tool-versions-data-containerbasegithubio), which point to:

- `https://julialang-s3.julialang.org/bin/linux/`

Samples:

```txt
https://julialang-s3.julialang.org/bin/linux/aarch64/1.13/julia-1.13.3-linux-aarch64.tar.gz
https://julialang-s3.julialang.org/bin/linux/x64/1.13/julia-1.13.3-linux-x86_64.tar.gz
```

## `kustomize`

Kustomize releases are downloaded from:

- `https://github.com/kubernetes-sigs/kustomize/releases`

Samples:

```txt
https://github.com/kubernetes-sigs/kustomize/releases/download/kustomize/v5.3.0/kustomize_v5.3.0_linux_amd64.tar.gz
https://github.com/kubernetes-sigs/kustomize/releases/download/kustomize/v5.3.0/checksums.txt
```

## `mise`

mise releases are downloaded from:

- `https://github.com/jdx/mise/releases`

When no version is specified, the url `https://mise.jdx.dev/VERSION` is used to find the latest version.

Samples:

```txt
https://github.com/jdx/mise/releases/download/v2026.2.13/mise-v2026.2.13-linux-x64.tar.xz
https://github.com/jdx/mise/releases/download/v2026.2.13/mise-v2026.2.13-linux-arm64.tar.xz
https://github.com/jdx/mise/releases/download/v2026.2.13/SHASUMS256.txt
https://mise.jdx.dev/VERSION
```

## `nix`

Nix releases are downloaded from:

- `https://github.com/containerbase/nix-prebuild/releases`

Samples:

```txt
https://github.com/containerbase/nix-prebuild/releases/download/2.24.2/nix-2.24.2-x86_x64.tar.xz.sha512
https://github.com/containerbase/nix-prebuild/releases/download/2.24.2/nix-2.24.2-x86_x64.tar.xz
https://github.com/containerbase/nix-prebuild/releases/download/2.24.2/nix-2.24.2-aarch64.tar.xz.sha512
https://github.com/containerbase/nix-prebuild/releases/download/2.24.2/nix-2.24.2-aarch64.tar.xz
```

## `node`

Node releases are downloaded from:

- `https://github.com/containerbase/node-prebuild/releases`
- `https://nodejs.org/dist`

The first url is preferred and the second is used as fallback for older versions.

Samples:

```txt
https://github.com/containerbase/node-prebuild/releases/download/18.12.0/node-18.12.0-jammy-x86_x64.tar.xz.sha512
https://github.com/containerbase/node-prebuild/releases/download/18.12.0/node-18.12.0-jammy-aarch64.tar.xz
https://nodejs.org/dist/v20.0.0/SHASUMS256.txt
https://nodejs.org/dist/v20.0.0/node-v20.0.0-linux-x64.tar.xz
https://nodejs.org/dist/v20.0.0/node-v20.0.0-linux-arm64.tar.xz
https://nodejs.org/dist/index.json
```

The url `https://nodejs.org/dist/index.json` is used to find the latest version if no version was provided.

### `npm` tools

Npm tools are downloaded from:

- `https://registry.npmjs.org`
- `https://github.com/containerbase/node-re2-prebuild/releases` (renovate only)

Those tools are installed via `npm` package manager.

Known tools:

- `corepack`
- `npm`
- `pnpm`
- `renovate`
- `yarn`
- `yarn-slim`

The `install-npm` command uses those urls too.

Renovate additionally uses the following urls for downloading `re2` binaries.

```txt
https://github.com/containerbase/node-re2-prebuild/releases/download/1.20.9/linux-arm64-115.br
https://github.com/containerbase/node-re2-prebuild/releases/download/1.20.9/linux-x64-108.br
```

## `nub`

Nub releases are downloaded from:

- `https://github.com/nubjs/nub/releases`

Samples:

```txt
https://github.com/nubjs/nub/releases/download/v0.9.3/nub-linux-x64.tar.gz
https://github.com/nubjs/nub/releases/download/v0.9.3/nub-linux-x64.tar.gz.sha256
https://github.com/nubjs/nub/releases/download/v0.9.3/nub-linux-arm64.tar.gz
https://github.com/nubjs/nub/releases/download/v0.9.3/nub-linux-arm64.tar.gz.sha256
```

## `php`

PHP releases are downloaded from:

- `https://github.com/containerbase/php-prebuild/releases`

Samples:

```txt
https://github.com/containerbase/php-prebuild/releases/download/8.3.2/php-8.3.2-jammy-x86_x64.tar.xz.sha512
https://github.com/containerbase/php-prebuild/releases/download/8.3.2/php-8.3.2-jammy-x86_x64.tar.xz
https://github.com/containerbase/php-prebuild/releases/latest/download/version
```

### `composer`

Composer releases are downloaded from:

- `https://github.com/containerbase/composer-prebuild/releases`

Samples:

```txt
https://github.com/containerbase/composer-prebuild/releases/download/2.7.7/composer-2.7.7.tar.xz.sha512
https://github.com/containerbase/composer-prebuild/releases/download/2.7.7/composer-2.7.7.tar.xz
https://github.com/containerbase/composer-prebuild/releases/latest/download/version
```

## `protoc`

Protoc releases are downloaded from:

- `https://github.com/protocolbuffers/protobuf/releases`

Samples:

```txt
https://github.com/protocolbuffers/protobuf/releases/download/v29.3/protoc-29.3-linux-x86_64.zip
```

## `python`

Python releases are downloaded from:

- `https://github.com/containerbase/python-prebuild/releases`
- `https://pypi.org/simple`

The second url is used to install and update global `pip` and `virtualenv` packages of the python package.

Samples:

```txt
https://github.com/containerbase/python-prebuild/releases/download/3.12.1/python-3.12.1-jammy-x86_64.tar.xz.sha512
https://github.com/containerbase/python-prebuild/releases/download/3.12.1/python-3.12.1-jammy-x86_64.tar.xz
https://github.com/containerbase/python-prebuild/releases/download/3.12.1/python-3.12.1-jammy-aarch64.tar.xz.sha512
https://github.com/containerbase/python-prebuild/releases/download/3.12.1/python-3.12.1-jammy-aarch64.tar.xz
```

### `pip` tools

Pip tools are downloaded from:

- `https://pypi.org/simple`

Those tools are installed via `pip` package manager.

Known tools:

- `checkov`
- `conan`
- `copier`
- `hashin`
- `kas`
- `mercurial`
- `pdm`
- `pip-tools`
- `pipenv`
- `poetry`
- `uv`

## `ruby`

Ruby releases are downloaded from:

- `https://github.com/containerbase/ruby-prebuild/releases`

Samples:

```txt
https://github.com/containerbase/ruby-prebuild/releases/download/3.4.11/ruby-3.4.11-jammy-x86_64.tar.xz.sha512
https://github.com/containerbase/ruby-prebuild/releases/download/3.4.11/ruby-3.4.11-jammy-x86_64.tar.xz
https://github.com/containerbase/ruby-prebuild/releases/download/3.4.11/ruby-3.4.11-jammy-aarch64.tar.xz.sha512
https://github.com/containerbase/ruby-prebuild/releases/download/3.4.11/ruby-3.4.11-jammy-aarch64.tar.xz
```

Without [tool versions data](#tool-versions-data-containerbasegithubio) the download is verified against its `.sha512` file, so a mirror needs to provide both files.

### `gem` tools

Gem tools are downloaded from:

- `https://rubygems.org`

Those tools are installed via `gem` package manager.

Known tools:

- `bundler`
- `cocoapods`

The `install-gem` command uses those urls too.

## `rust`

Rust releases are downloaded from:

- `https://static.rust-lang.org/dist/`

Samples:

```txt
https://static.rust-lang.org/dist/rust-1.75.0-aarch64-unknown-linux-gnu.tar.xz
https://static.rust-lang.org/dist/rust-1.75.0-aarch64-unknown-linux-gnu.tar.xz.sha256
https://static.rust-lang.org/dist/rust-1.75.0-x86_64-unknown-linux-gnu.tar.xz
https://static.rust-lang.org/dist/rust-1.75.0-x86_64-unknown-linux-gnu.tar.xz.sha256
https://static.rust-lang.org/dist/2024-01-01/rust-nightly-x86_64-unknown-linux-gnu.tar.xz
https://static.rust-lang.org/dist/2024-01-01/rust-nightly-x86_64-unknown-linux-gnu.tar.xz.sha256
```

Releases before v1.19.0 and nightlies before 2017-05-05 are downloaded as `.tar.gz` instead, together with its `.tar.gz.sha256`.

## `swift`

Swift releases are downloaded from:

- `https://download.swift.org`

The build matches the Ubuntu release: noble uses the Ubuntu 24.04 builds from v5.10.1 (older releases fall back to the 22.04 builds) and resolute the Ubuntu 26.04 builds.

Samples:

```txt
https://download.swift.org/swift-5.7-release/ubuntu2204/swift-5.7-RELEASE/swift-5.7-RELEASE-ubuntu22.04.tar.gz
https://download.swift.org/swift-5.7.3-release/ubuntu2204/swift-5.7.3-RELEASE/swift-5.7.3-RELEASE-ubuntu22.04.tar.gz
https://download.swift.org/swift-5.7.3-release/ubuntu2204-aarch64/swift-5.7.3-RELEASE/swift-5.7.3-RELEASE-ubuntu22.04-aarch64.tar.gz
https://download.swift.org/swift-6.4.1-release/ubuntu2404/swift-6.4.1-RELEASE/swift-6.4.1-RELEASE-ubuntu24.04.tar.gz
https://download.swift.org/swift-6.4.1-release/ubuntu2604-aarch64/swift-6.4.1-RELEASE/swift-6.4.1-RELEASE-ubuntu26.04-aarch64.tar.gz
```

## `terraform`

Terraform releases are downloaded from:

- `https://releases.hashicorp.com`

Samples:

```txt
https://releases.hashicorp.com/terraform/1.0.11/terraform_1.0.11_SHA256SUMS
https://releases.hashicorp.com/terraform/1.0.11/terraform_1.0.11_linux_amd64.zip
https://releases.hashicorp.com/terraform/1.0.11/terraform_1.0.11_linux_arm64.zip
```

## `tofu`

OpenTofu releases are downloaded from:

- `https://github.com/opentofu/opentofu`

Samples:

```txt
https://github.com/opentofu/opentofu/releases/download/v1.10.6/tofu_1.10.6_linux_amd64.tar.gz
https://github.com/opentofu/opentofu/releases/download/v1.10.6/tofu_1.10.6_linux_arm64.tar.gz
```

## `vendir`

Vendir releases are downloaded from:

- `https://github.com/vmware-tanzu/carvel-vendir/releases`

Since v0.25.0 the download is verified against the published `checksums.txt`.

Samples:

```txt
https://github.com/vmware-tanzu/carvel-vendir/releases/download/v0.46.2/checksums.txt
https://github.com/vmware-tanzu/carvel-vendir/releases/download/v0.46.2/vendir-linux-amd64
https://github.com/vmware-tanzu/carvel-vendir/releases/download/v0.46.2/vendir-linux-arm64
```

## `vp`

Vite+ releases are downloaded from:

- `https://github.com/voidzero-dev/vite-plus/releases`

Only releases since v0.3.1 are supported, the first ones that publish `vp-checksums.txt`.
The download is always verified against it, so a mirror needs to provide both files.

Samples:

```txt
https://github.com/voidzero-dev/vite-plus/releases/download/v1.0.0/vp-x86_64-unknown-linux-gnu.tar.gz
https://github.com/voidzero-dev/vite-plus/releases/download/v1.0.0/vp-aarch64-unknown-linux-gnu.tar.gz
https://github.com/voidzero-dev/vite-plus/releases/download/v1.0.0/vp-checksums.txt
```

## `wally`

Wally releases are downloaded from:

- `https://github.com/containerbase/wally-prebuild/releases`

Samples:

```txt
https://github.com/containerbase/wally-prebuild/releases/download/0.3.2/wally-0.3.2-jammy-x86_x64.tar.xz.sha512
https://github.com/containerbase/wally-prebuild/releases/download/0.3.2/wally-0.3.2-jammy-x86_x64.tar.xz
```
