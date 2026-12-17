ARG BASE_IMAGE=containerbase

#--------------------------------------
# Image: containerbase
#--------------------------------------
FROM ghcr.io/containerbase/ubuntu:24.04 AS containerbase

ENV BASH_ENV=/usr/local/etc/env
SHELL ["/bin/bash" , "-c"]

ARG TARGETARCH
COPY dist/docker/ /
COPY dist/cli/containerbase-cli-${TARGETARCH} /usr/local/containerbase/bin/containerbase-cli

ARG APT_HTTP_PROXY
ARG CONTAINERBASE_CDN
ARG CONTAINERBASE_CDN_GEM
ARG CONTAINERBASE_CDN_NPM
ARG CONTAINERBASE_DEBUG
ARG CONTAINERBASE_LOG_LEVEL

RUN install-containerbase

#--------------------------------------
# Image: base
#--------------------------------------
FROM ${BASE_IMAGE} AS base

RUN touch /.dummy

ARG APT_HTTP_PROXY
ARG CONTAINERBASE_CDN
ARG CONTAINERBASE_CDN_GEM
ARG CONTAINERBASE_CDN_NPM
ARG CONTAINERBASE_DEBUG
ARG CONTAINERBASE_LOG_LEVEL

COPY --chown=12021:0 test/node/test test
RUN chmod -R 775 /test
WORKDIR /test

#--------------------------------------
# build
#--------------------------------------
FROM base AS build

# renovate: datasource=github-releases packageName=containerbase/node-prebuild versioning=node
RUN install-tool node 26.15.0

# ensure npmrc is writable by user
RUN set -ex; [ $(stat --format '%u' "/tmp/containerbase/cache/.npmrc") -eq ${USER_ID} ]

USER 12021


#--------------------------------------
# test: node
#--------------------------------------
FROM build AS testa

SHELL [ "/bin/sh", "-c" ]
ENTRYPOINT [ ]

RUN set -ex; \
  printenv; \
  echo $SHELL; \
  echo "$(command -v node)";

RUN set -ex; \
  [ "$(command -v node)" = "/usr/local/bin/node" ] && echo "works" || exit 1;

RUN node --version
RUN npm --version


#--------------------------------------
# test: yarn
#--------------------------------------
FROM build AS testb

SHELL [ "/bin/sh", "-c" ]

USER root

# renovate: datasource=npm
RUN install-tool yarn 1.22.22

USER 12021

RUN set -ex; \
  [ "$(command -v yarn)" = "/usr/local/bin/yarn" ] && echo "works" || exit 1; \
  yarn --version

RUN set -ex; cd a; yarn; test -d node_modules/.bin || exit 1

RUN install-tool yarn 2.4.2
RUN install-tool yarn 3.8.1

# renovate: datasource=npm packageName=@yarnpkg/cli-dist
RUN install-tool yarn 4.19.0

# renovate: datasource=npm depName=yarn packageName=@yarnpkg/yarn-x86_64-unknown-linux-musl
ARG YARN_VERSION=6.0.0-rc.24

RUN install-tool yarn "${YARN_VERSION}"

RUN test "$(yarn --version)" = "${YARN_VERSION}"

#--------------------------------------
# test: pnpm
#--------------------------------------

FROM build AS testc

# renovate: datasource=npm
RUN install-tool pnpm 12.29.0

RUN set -ex; \
  pnpm --version;

SHELL [ "/bin/sh", "-c" ]

# pnpm 11+ fails on unreviewed build scripts, skip them like older versions did
RUN set -ex; cd a; \
  printf 'allowBuilds:\n  re2: false\n' > pnpm-workspace.yaml; \
  pnpm i

#--------------------------------------
# test: aube
#--------------------------------------
FROM build AS test-aube

# renovate: datasource=github-releases packageName=aubepkg/aube
RUN install-tool aube 2.11.3

RUN set -ex; cd aube; \
  aube install; \
  test -f node_modules/is-number/index.js; \
  test -f postinstall-ran

RUN set -ex; cd aube; \
  rm -rf node_modules postinstall-ran; \
  aube install --ignore-scripts; \
  test -f node_modules/is-number/index.js; \
  test ! -e postinstall-ran

#--------------------------------------
# test: node 24
#--------------------------------------

FROM base AS test-v24

RUN prepare-tool node

USER 12021

# old LTS, no major updates (see .github/renovate.json)
# renovate: datasource=github-releases packageName=containerbase/node-prebuild versioning=node
RUN install-tool node 24.24.0

RUN npm install -g yarn
RUN set -ex; \
  [ "$(command -v yarn)" = "" ] && echo "works" || exit 1; \
  true;

# renovate: datasource=npm
RUN install-tool yarn 1.22.22
RUN set -ex; \
  [ "$(command -v yarn)" = "/usr/local/bin/yarn" ] && echo "works" || exit 1; \
  yarn --version;


COPY --chown=12021:0 test/node/test test

RUN set -ex; \
  npm --version; \
  command -v npm;

RUN set -ex; cd test/a; npm i

# renovate: datasource=npm
RUN install-npm del-cli 8.0.1
RUN del -d test/a/**

#--------------------------------------
# test: node 22
#--------------------------------------

FROM base AS test-v22

RUN prepare-tool node

USER 12021

# old LTS, no major updates (see .github/renovate.json)
# renovate: datasource=github-releases packageName=containerbase/node-prebuild versioning=node
RUN install-tool node 22.24.0

RUN npm install -g yarn
RUN set -ex; \
  [ "$(command -v yarn)" = "" ] && echo "works" || exit 1; \
  true;

# renovate: datasource=npm
RUN install-tool yarn 1.22.22
RUN set -ex; \
  [ "$(command -v yarn)" = "/usr/local/bin/yarn" ] && echo "works" || exit 1; \
  yarn --version;


COPY --chown=12021:0 test/node/test test

RUN set -ex; \
  npm --version; \
  command -v npm;

RUN set -ex; cd test/a; npm i

# renovate: datasource=npm depName=del-cli
ARG DEL_CLI_VERSION=8.0.1
RUN install-npm del-cli "${DEL_CLI_VERSION}"
RUN del -d test/a/**

# the package is recorded and installed with its type
RUN set -ex; \
  containerbase-cli list tools | grep -E "^npm\+del-cli +${DEL_CLI_VERSION}( |$)"; \
  [ -d "/opt/containerbase/tools/npm+del-cli/${DEL_CLI_VERSION}" ]; \
  uninstall-npm del-cli "${DEL_CLI_VERSION}"; \
  [ ! -e "/opt/containerbase/tools/npm+del-cli/${DEL_CLI_VERSION}" ]; \
  if command -v del; then exit 1; fi; \
  true

#--------------------------------------
# test: node partial version
#--------------------------------------

FROM base AS test-partial

RUN prepare-tool node

USER 12021

RUN install-tool node 22

RUN set -ex; \
  node --version | grep '^v22\.';

RUN install-tool pnpm 10

RUN set -ex; \
  pnpm --version | grep '^10\.';

RUN install-tool yarn 4

RUN set -ex; \
  yarn --version | grep '^4\.';

#--------------------------------------
# test: node prerelease
#--------------------------------------

FROM base AS test-prerelease

RUN prepare-tool node

USER 12021

# don't update!! an exact prerelease is installed as is
RUN install-tool node 27.0.0-alpha.0.0.0

RUN set -ex; \
  node --version; \
  test "$(node --version)" = "v27.0.0-alpha.0.0.0"

#--------------------------------------
# test: npm (install-tool npm)
#--------------------------------------
FROM build AS teste

SHELL [ "/bin/sh", "-c" ]

USER root
# don't update!!
RUN install-tool npm 8.0.0

RUN npm --version
RUN npm --version | grep '8.0.0'

USER 12021

# don't update!! Should overwrite npm
RUN install-tool node 18.13.0

RUN set -ex; npm --version
RUN set -ex; npm --version | grep '8.19.3'

# don't update!!
RUN install-tool npm 7.24.2

RUN node --version
RUN npm --version
RUN npm --version | grep '7.24.2'

#--------------------------------------
# test: use npm from node to install
#--------------------------------------
FROM build AS testf

RUN install-tool node 10.24.0
# intentionally fails
RUN install-tool npm 9.5.1 || true
RUN install-tool yarn-slim 1.22.19
RUN install-tool node v20.9.0
RUN install-tool yarn-slim 1.22.19
RUN yarn --version


#--------------------------------------
# test: npm (npm install -g npm)
#--------------------------------------
FROM build AS testg

SHELL [ "/bin/sh", "-c" ]

USER root
# don't update!!
RUN set -ex; npm install -gf npm@8.0.0

RUN set -ex; command -v npm; npm --version
RUN set -ex; npm --version | grep '8.0.0'

USER 12021
RUN set -ex; command -v npm; npm --version
RUN set -ex; npm --version | grep '8.0.0'
RUN chmod -R g+w .

# openshift
USER 1005
# autoload bash env required
SHELL [ "/bin/bash", "-c" ]
RUN set -ex; command -v npm; npm --version
RUN set -ex; npm --version | grep '8.0.0'
RUN set -ex; cd a; npm install

#--------------------------------------
# test: yarn-slim
#--------------------------------------
FROM build AS testh

# renovate: datasource=npm packageName=yarn
RUN install-tool yarn-slim 1.22.22

RUN set -ex; yarn --version
RUN set -ex; cd a; yarn install; [[ ! -d node_modules/.bin ]] || exit 1

#--------------------------------------
# test: npm (install-tool npm v6, node v14, including node-gyp update)
#--------------------------------------
FROM base AS testi

ARG CONTAINERBASE_DEBUG

# exercises https://github.com/containerbase/base/issues/5404
ARG npm_config_build_from_source=true

# don't update!!
RUN install-tool node v14.18.1
ARG NODE_VERSION=14.18.2
RUN install-tool node "v${NODE_VERSION}"

# verify global node-gyp was updated
ARG EXPECTED_NODE_GYP_ABOVE=11.0.0
RUN set -ex; \
  node_gyp_version=$(npm explore npm -g -- npm ls node-gyp --json | jq -er '.dependencies["npm-lifecycle"].dependencies["node-gyp"].version'); \
  printf '%s\n' "${EXPECTED_NODE_GYP_ABOVE}" "${node_gyp_version}" | sort -V | head -n1 | grep -q "^${EXPECTED_NODE_GYP_ABOVE}$"

RUN set -ex; ls -la $USER_HOME/; test -L $USER_HOME/.npmrc

RUN touch /.dummy

USER 12021

COPY --chown=12021:0 test/node/test test
WORKDIR /test

# don't update!!
ARG NPM_VERSION=6.14.15
RUN install-tool npm "${NPM_VERSION}"

RUN node --version
RUN npm --version
RUN npm --version | grep "${NPM_VERSION}"

# verify local node-gyp was updated
RUN set -ex; \
  prefix="/opt/containerbase/tools/npm/${NPM_VERSION}/${NODE_VERSION}"; \
  node_gyp_version=$(npm explore npm --prefix "${prefix}" -- npm ls node-gyp --json | jq -er '.dependencies["npm-lifecycle"].dependencies["node-gyp"].version'); \
  printf '%s\n' "${EXPECTED_NODE_GYP_ABOVE}" "${node_gyp_version}" | sort -V | head -n1 | grep -q "^${EXPECTED_NODE_GYP_ABOVE}$"


# ignore scripts to speedup test (re2 is no longer compatible with node 14)
RUN set -ex; cd a; npm install --ignore-scripts

#--------------------------------------
# test: openshift yarn
#--------------------------------------
FROM build AS testj

USER 1111:0


SHELL [ "/bin/sh", "-c" ]

# renovate: datasource=npm
RUN install-tool yarn 1.22.22

RUN set -ex; \
  [ "$(command -v yarn)" = "/usr/local/bin/yarn" ] && echo "works" || exit 1; \
  yarn --version

RUN set -ex; ls -lah /test/a; cd a; yarn

RUN install-tool yarn 1.22.15

#--------------------------------------
# test: openshift npm (install-tool npm)
#--------------------------------------
FROM build AS testk

ARG CONTAINERBASE_DEBUG
# ENV NPM_CONFIG_LOGLEVEL=verbose

USER 1111:0

SHELL [ "/bin/sh", "-c" ]

# don't update!!
RUN install-tool npm 8.0.0

RUN npm --version
RUN npm --version | grep '8.0.0'

# don't update!!
RUN install-tool npm 7.24.2

RUN node --version
RUN npm --version
RUN npm --version | grep '7.24.2'

# don't update!!
ENV NPM_VERSION=6.14.16

RUN install-tool npm "${NPM_VERSION}"

RUN node --version
RUN npm --version
RUN npm --version | grep "${NPM_VERSION}"

#--------------------------------------
# test: corepack
#--------------------------------------
FROM base AS testl

# node 25+ doesn't bundle corepack, old LTS, no major updates (see .github/renovate.json)
# renovate: datasource=github-releases packageName=containerbase/node-prebuild versioning=node
RUN install-tool node 24.24.0

USER 12021

SHELL [ "/bin/sh", "-c" ]
RUN set -ex; \
  [ "$(command -v corepack)" = "/usr/local/bin/corepack" ] && echo "works" || exit 1;


USER root

# don't update!!
RUN install-tool corepack 0.9.0

RUN corepack --version | tee | grep '0.9.0'

USER 12021

# renovate: datasource=npm
RUN install-tool corepack 0.37.0

RUN corepack --version
RUN corepack --version | grep '0.9.0' && exit 1 || echo 'success'

RUN set -ex; \
  [ "$(command -v pnpm)" = "/usr/local/bin/pnpm" ] && echo "works" || exit 1; \
  [ "$(command -v pnpx)" = "/usr/local/bin/pnpx" ] && echo "works" || exit 1; \
  [ "$(command -v yarn)" = "/usr/local/bin/yarn" ] && echo "works" || exit 1; \
  [ "$(command -v yarnpkg)" = "/usr/local/bin/yarnpkg" ] && echo "works" || exit 1;

#--------------------------------------
# test: yarn (corepack)
#--------------------------------------
FROM build AS testm

SHELL [ "/bin/sh", "-c" ]

# renovate: datasource=npm
RUN install-tool corepack 0.37.0

# renovate: datasource=npm depName=yarn
ARG YARN_VERSION=1.22.22

RUN set -ex; cd a; \
  npm pkg set packageManager=yarn@${YARN_VERSION}; \
  yarn -v | tee | grep ${YARN_VERSION}; \
  yarn install

#--------------------------------------
# test: yarn v3 (corepack)
#--------------------------------------
FROM build AS testn

SHELL [ "/bin/sh", "-c" ]

# renovate: datasource=npm
RUN install-tool corepack 0.37.0

# test if corepack is overriding yarn
# renovate: datasource=npm
RUN install-tool yarn 1.22.22

# renovate: datasource=npm
RUN install-tool corepack 0.37.0


# renovate: datasource=npm depName=yarn
ARG YARN_VERSION=3.3.0

# re2 needs to be deleted https://github.com/uhop/install-artifact-from-github/pull/1
RUN set -ex; cd b; \
  npm pkg set packageManager=yarn@${YARN_VERSION}; \
  yarn -v; \
  yarn -v | tee | grep ${YARN_VERSION}; \
  yarn install --immutable

#--------------------------------------
# test: pnpm (corepack)
#--------------------------------------
FROM build AS testo

SHELL [ "/bin/sh", "-c" ]

# renovate: datasource=npm
RUN install-tool corepack 0.37.0

# test if corepack is overriding pnpm
# renovate: datasource=npm
RUN install-tool pnpm 12.29.0

# renovate: datasource=npm
RUN install-tool corepack 0.37.0

# corepack can't run pnpm 11+, which no longer ships `bin/pnpm.cjs`
# renovate: datasource=npm depName=pnpm-corepack packageName=pnpm
ARG PNPM_VERSION=10.34.10

RUN set -ex; cd a; \
  npm pkg set packageManager=pnpm@${PNPM_VERSION}; \
  pnpm -v | tee | grep ${PNPM_VERSION}; \
  pnpm install

#--------------------------------------
# test: pnpm / yarn (link / wrapper overrides)
#--------------------------------------
FROM build AS testp

ARG PNPM_VERSION=6.0.0
ARG YARN_VERSION=1.22.0
ARG YARN_SLIM_VERSION=1.22.5

ENV URL_REPLACE_0_FROM=https://registry.npmjs.org/
ENV URL_REPLACE_0_TO=https://registry.yarnpkg.com/
# no cdn, it is applied before the url replacements and would bypass them
ENV CONTAINERBASE_CDN=
ENV CONTAINERBASE_CDN_NPM=

RUN install-tool pnpm
RUN install-tool yarn
RUN install-tool yarn-slim

# renovate: datasource=npm
RUN install-tool corepack 0.37.0

RUN install-tool pnpm
RUN install-tool yarn

RUN set -ex; \
  pnpm -v; \
  pnpm -v | grep ${PNPM_VERSION};

RUN set -ex; \
  yarn -v; \
  yarn -v | grep ${YARN_VERSION};


RUN install-tool yarn-slim
RUN set -ex; \
  yarn -v; \
  yarn -v | grep ${YARN_SLIM_VERSION};

#--------------------------------------
# test: renovate (rootless,readonly,uninstall)
#--------------------------------------
FROM base AS testq

RUN set -ex; \
  ls -la /opt/containerbase; \
  ls -la /tmp/containerbase; \
  ls -la /tmp/containerbase/cache; \
  true

RUN prepare-tool node

# emulate empty containerbase folders
RUN set -ex; \
  ls -la /tmp/containerbase/cache; \
  rm -rf /opt/containerbase/*; \
  ls -la /opt/containerbase/; \
  rm -rf /tmp/*; \
  ls -la /tmp/; \
  ls -la /var/lib/containerbase/; \
  cat /var/lib/containerbase/tool.prep; \
  true

USER 1000

RUN [[ ! -d /tmp/containerbase ]] || (echo "/tmp/containerbase should not exist"; exit 1 )
RUN containerbase-cli init tool all
RUN [[ -d /tmp/containerbase ]] || (echo "/tmp/containerbase should exist"; exit 1)
RUN rm -rf /tmp/*;

# install latest version
RUN install-tool node
RUN install-tool yarn
RUN install-npm del-cli

# renovate: datasource=npm depName=renovate
ARG RENOVATE_VERSION=44.222.5
RUN install-tool renovate

RUN set -ex; \
  renovate --version; \
  renovate-config-validator; \
  export NODE_VERSION=$(cat /opt/containerbase/versions/node); \
  ln -sf /opt/containerbase/tools/renovate/${RENOVATE_VERSION}/${NODE_VERSION}/node_modules ./node_modules; \
  node -e "new require('re2')('.*').exec('test'); console.log('re2 usable')"; \
  true


RUN set -ex; \
  install-npm @microsoft/rush; \
  rush -h; \
  true

RUN set -ex; \
  ls -la /usr/local/bin/;\
  containerbase-cli list tools --out /tmp/tools-before.txt; \
  cat /tmp/tools-before.txt; \
  grep -q '^node ' /tmp/tools-before.txt; \
  grep -q '^yarn ' /tmp/tools-before.txt; \
  grep -q '^renovate ' /tmp/tools-before.txt; \
  containerbase-cli list tools --json --out /tmp/tools-before.json; \
  cat /tmp/tools-before.json; \
  grep -q '"name":"npm+del-cli"' /tmp/tools-before.json; \
  grep -q '"name":"npm+@microsoft/rush"' /tmp/tools-before.json; \
  [ -d /opt/containerbase/tools/npm+del-cli ]; \
  [ -d /opt/containerbase/tools/npm+@microsoft__rush ]; \
  uninstall-tool node -a -r; \
  ls -la /usr/local/bin/;\
  if [ -n "$(ls -A /usr/local/bin/)" ]; then echo "tools not uninstalled" >&2; exit 1; fi;\
  containerbase-cli list tools --out /tmp/tools-after.txt; \
  cat /tmp/tools-after.txt; \
  grep -q 'No tools installed.' /tmp/tools-after.txt; \
  true

#--------------------------------------
# test: custom tmp dir
#--------------------------------------
FROM build AS test-tmp-dir

USER root
ENV CONTAINERBASE_TMP_DIR=/var/cache/containerbase

# init at build time moves the folder of the base image into the configured one
RUN set -ex; \
  [[ -d /tmp/containerbase && ! -L /tmp/containerbase ]]; \
  containerbase-cli init tool node; \
  [[ "$(readlink /tmp/containerbase)" == /var/cache/containerbase ]]; \
  [[ -d /var/cache/containerbase/cache/.npm ]]; \
  [[ -d /var/cache/containerbase/cache/.yarn ]]; \
  [[ -f /var/cache/containerbase/cache/.npmrc ]]; \
  [[ -d /var/cache/containerbase/cache/.cache ]]; \
  rm /var/cache/containerbase/tool.init.d/node

# a boot with an empty /tmp only links the configured folder and skips init
RUN set -ex; \
  rm -rf /tmp/containerbase; \
  docker-entrypoint.sh true; \
  [[ "$(readlink /tmp/containerbase)" == /var/cache/containerbase ]]; \
  [[ ! -e /var/cache/containerbase/tool.init.d/node ]]; \
  [[ -d $USER_HOME/.npm ]]; \
  [[ -d $USER_HOME/.yarn ]]

# the fast path also takes a value with a trailing slash and keeps it
RUN set -ex; \
  rm -rf /tmp/containerbase; \
  out=$(CONTAINERBASE_TMP_DIR=/var/cache/containerbase/ docker-entrypoint.sh bash -c 'echo "tmp=${CONTAINERBASE_TMP_DIR}"' 2>&1); \
  echo "${out}"; \
  [[ "${out}" == "tmp=/var/cache/containerbase/" ]]; \
  [[ "$(readlink /tmp/containerbase)" == /var/cache/containerbase ]]; \
  [[ ! -e /var/cache/containerbase/tool.init.d/node ]]

# a root boot takes the fast path through a link to a folder the user owns and can write,
# a folder the user can't write goes through the cli, which warns and keeps the default
RUN set -ex; \
  mkdir -p /var/cache/cb-target/tool.init.d; \
  chown -R 12021 /var/cache/cb-target; \
  chmod 2755 /var/cache/cb-target; \
  ln -s /var/cache/cb-target /var/cache/cb-via-link; \
  rm -rf /tmp/containerbase; \
  CONTAINERBASE_TMP_DIR=/var/cache/cb-via-link docker-entrypoint.sh true; \
  [[ "$(readlink /tmp/containerbase)" == /var/cache/cb-via-link ]]; \
  [[ ! -e /var/cache/cb-target/tool.init.d/node ]]; \
  chmod 0555 /var/cache/cb-target; \
  rm -rf /tmp/containerbase; \
  out=$(CONTAINERBASE_TMP_DIR=/var/cache/cb-via-link docker-entrypoint.sh bash -c 'echo "tmp=${CONTAINERBASE_TMP_DIR}"' 2>&1); \
  echo "${out}"; \
  [[ "${out}" == *"is not writable for the user"* ]]; \
  [[ "${out}" == *"tmp=/tmp/containerbase"* ]]; \
  [[ -d /tmp/containerbase && ! -L /tmp/containerbase ]]

# a boot with an empty mounted folder links and initializes it
RUN set -ex; \
  find /var/cache/containerbase -mindepth 1 -delete; \
  rm -rf /tmp/containerbase; \
  docker-entrypoint.sh true; \
  [[ "$(readlink /tmp/containerbase)" == /var/cache/containerbase ]]; \
  [[ -d /var/cache/containerbase/tool.init.d ]]; \
  [[ -d $USER_HOME/.npm ]]; \
  [[ -d $USER_HOME/.yarn ]]

# a boot replaces a link to another folder
RUN set -ex; \
  rm -rf /tmp/containerbase; \
  ln -s /var/tmp /tmp/containerbase; \
  docker-entrypoint.sh true; \
  [[ "$(readlink /tmp/containerbase)" == /var/cache/containerbase ]]

# a tool wrapper without the entrypoint recreates a missing link
RUN set -ex; \
  rm -rf /tmp/containerbase; \
  node --version; \
  [[ "$(readlink /tmp/containerbase)" == /var/cache/containerbase ]]

# an invalid value at boot goes through the cli, which warns once and uses the default
RUN set -ex; \
  out=$(CONTAINERBASE_TMP_DIR=relative/tmp docker-entrypoint.sh bash -c 'echo "tmp=${CONTAINERBASE_TMP_DIR}"' 2>&1); \
  echo "${out}"; \
  [[ "$(grep -c 'Ignoring invalid CONTAINERBASE_TMP_DIR' <<< "${out}")" -eq 1 ]]; \
  [[ "${out}" == *"tmp=/tmp/containerbase"* ]]; \
  out=$(CONTAINERBASE_TMP_DIR=// docker-entrypoint.sh bash -c 'echo "tmp=${CONTAINERBASE_TMP_DIR}"' 2>&1); \
  echo "${out}"; \
  [[ "$(grep -c 'Ignoring invalid CONTAINERBASE_TMP_DIR' <<< "${out}")" -eq 1 ]]; \
  [[ "${out}" == *"tmp=/tmp/containerbase"* ]]

# a configured link into /tmp skips the fast path, the cli warns and keeps the default
RUN set -ex; \
  mkdir -p /tmp/somewhere/tool.init.d; \
  ln -s /tmp/somewhere /var/cache/cb-link; \
  out=$(CONTAINERBASE_TMP_DIR=/var/cache/cb-link docker-entrypoint.sh bash -c 'echo "tmp=${CONTAINERBASE_TMP_DIR}"' 2>&1); \
  echo "${out}"; \
  [[ "${out}" == *"keeping the default folder"* ]]; \
  [[ "${out}" == *"tmp=/tmp/containerbase"* ]]; \
  [[ "$(readlink /tmp/containerbase)" == /var/cache/containerbase ]]

# a non-root boot with a configured folder it can't create keeps a real default folder
RUN set -ex; \
  rm -rf /tmp/containerbase; \
  mkdir -m 755 /var/cache/root-only

USER 12021

RUN set -ex; \
  export CONTAINERBASE_TMP_DIR=/var/cache/root-only/containerbase; \
  out=$(docker-entrypoint.sh bash -c 'echo "tmp=${CONTAINERBASE_TMP_DIR}"' 2>&1); \
  echo "${out}"; \
  [[ "${out}" == *"keeping the default folder"* ]]; \
  [[ "${out}" == *"tmp=/tmp/containerbase"* ]]; \
  [[ -d /tmp/containerbase && ! -L /tmp/containerbase ]]; \
  containerbase-cli init tool node; \
  [[ -f /tmp/containerbase/tool.init.d/node ]]

USER root

# a non-root boot with a root owned link to another folder keeps that link
RUN set -ex; \
  rm -rf /tmp/containerbase; \
  mkdir -m 777 /var/tmp/other; \
  ln -s /var/tmp/other /tmp/containerbase

USER 12021

RUN set -ex; \
  out=$(docker-entrypoint.sh bash -c 'echo "tmp=${CONTAINERBASE_TMP_DIR}"' 2>&1); \
  echo "${out}"; \
  [[ "${out}" == *"keeping the default folder"* ]]; \
  [[ "${out}" == *"tmp=/tmp/containerbase"* ]]; \
  [[ "$(readlink /tmp/containerbase)" == /var/tmp/other ]]; \
  [[ -f /var/tmp/other/tool.init.d/node ]]

USER root

# a non-root boot on a root owned default folder keeps using that folder without moving it
RUN set -ex; \
  rm -rf /tmp/containerbase; \
  mkdir -m 775 /tmp/containerbase; \
  touch /tmp/containerbase/marker

USER 12021

RUN set -ex; \
  out=$(docker-entrypoint.sh bash -c 'echo "tmp=${CONTAINERBASE_TMP_DIR}"' 2>&1); \
  echo "${out}"; \
  [[ "${out}" == *"keeping the default folder"* ]]; \
  [[ "${out}" == *"tmp=/tmp/containerbase"* ]]; \
  containerbase-cli init tool node; \
  [[ -d /tmp/containerbase && ! -L /tmp/containerbase ]]; \
  [[ -f /tmp/containerbase/marker ]]; \
  [[ ! -e /var/cache/containerbase/marker ]]; \
  [[ -f /tmp/containerbase/tool.init.d/node ]]

USER root

# a root owned configured folder created before the switch is given to the user
RUN set -ex; \
  rm -rf /tmp/containerbase; \
  mkdir -m 755 /var/cache/pre; \
  CONTAINERBASE_TMP_DIR=/var/cache/pre containerbase-cli init tool node; \
  [[ "$(readlink /tmp/containerbase)" == /var/cache/pre ]]; \
  [[ "$(stat --format '%u' /var/cache/pre)" -eq 12021 ]]

USER 12021

RUN set -ex; \
  touch "${USER_HOME}/.npm/user-write"; \
  [[ -f /var/cache/pre/cache/.npm/user-write ]]

USER root

# without a configured folder a non-root boot replaces a leftover link to a folder it can't write
RUN set -ex; \
  rm -rf /tmp/containerbase; \
  mkdir -m 755 /var/cache/root-ro

USER 12021

RUN set -ex; \
  ln -s /var/cache/root-ro /tmp/containerbase; \
  env -u CONTAINERBASE_TMP_DIR docker-entrypoint.sh true; \
  [[ -d /tmp/containerbase && ! -L /tmp/containerbase ]]; \
  [[ -d /tmp/containerbase/tool.init.d ]]

USER root

# a root boot skips the fast path for a shared folder, the cli warns and keeps the default
RUN set -ex; \
  rm -rf /tmp/containerbase; \
  mkdir -m 1777 /var/cache/shared; \
  mkdir /var/cache/shared/tool.init.d; \
  out=$(CONTAINERBASE_TMP_DIR=/var/cache/shared docker-entrypoint.sh bash -c 'echo "tmp=${CONTAINERBASE_TMP_DIR}"' 2>&1); \
  echo "${out}"; \
  [[ "${out}" == *"is a shared folder"* ]]; \
  [[ "${out}" == *"tmp=/tmp/containerbase"* ]]; \
  [[ -d /tmp/containerbase && ! -L /tmp/containerbase ]]

#--------------------------------------
# test: cleanup
#--------------------------------------
FROM build AS test-cleanup

# don't update!! the older version is left unlinked
RUN install-tool pnpm 10.34.7

# renovate: datasource=npm depName=pnpm
ARG PNPM_VERSION=12.29.0
RUN install-tool pnpm "${PNPM_VERSION}"

RUN set -ex; \
  mkdir -p "${USER_HOME}/.npm/_cacache" "${USER_HOME}/.local/share/pnpm/store/v10"; \
  touch "${USER_HOME}/.npm/_cacache/marker" "${USER_HOME}/.local/share/pnpm/store/v10/marker"

RUN set -ex; \
  containerbase-cli cleanup --dry-run; \
  [[ -d /opt/containerbase/tools/pnpm/10.34.7 ]]; \
  [[ -f "${USER_HOME}/.npm/_cacache/marker" ]]; \
  [[ -f "${USER_HOME}/.local/share/pnpm/store/v10/marker" ]]

RUN set -ex; \
  containerbase-cli cleanup; \
  [[ ! -e /opt/containerbase/tools/pnpm/10.34.7 ]]; \
  [[ ! -e "${USER_HOME}/.npm/_cacache" ]]; \
  [[ -L "${USER_HOME}/.npm" ]]; \
  [[ ! -e "${USER_HOME}/.local/share/pnpm/store" ]]; \
  [[ -d "${USER_HOME}/.local/share/pnpm" ]]; \
  node --version; \
  pnpm --version | grep "^${PNPM_VERSION}$"

# renovate: datasource=npm
RUN install-tool yarn 1.22.22

# yarn classic still works with the linked `~/.yarn`, global installs use the npm prefix
RUN set -ex; \
  cd a; \
  yarn install; \
  [[ -d node_modules/semver ]]; \
  [[ "$(yarn global bin)" == /usr/local/bin ]]; \
  yarn global add semver@7.3.2; \
  [[ "$(command -v semver)" == /usr/local/bin/semver ]]

# renovate: datasource=npm depName=yarn packageName=@yarnpkg/cli-dist
ARG YARN_VERSION=4.19.0
RUN install-tool yarn "${YARN_VERSION}"

# the yarn berry global cache is kept in the containerbase cache
RUN set -ex; \
  cd b; \
  yarn install; \
  [[ -L "${USER_HOME}/.yarn" ]]; \
  [[ -n "$(ls -A /tmp/containerbase/cache/.yarn/berry/cache)" ]]; \
  containerbase-cli cleanup cache; \
  [[ ! -e /tmp/containerbase/cache/.yarn/berry/cache ]]; \
  [[ -d /tmp/containerbase/cache/.yarn/berry ]]; \
  yarn install; \
  [[ -n "$(ls -A /tmp/containerbase/cache/.yarn/berry/cache)" ]]; \
  yarn --version | grep "^${YARN_VERSION}$"

# renovate: datasource=npm depName=yarn packageName=@yarnpkg/yarn-x86_64-unknown-linux-musl
ARG YARN6_VERSION=6.0.0-rc.24
RUN install-tool yarn "${YARN6_VERSION}"

# yarn 6 keeps its global cache in `~/.yarn/zpm/cache`
RUN set -ex; \
  mkdir /tmp/yarn6; \
  cp b/package.json /tmp/yarn6/; \
  cd /tmp/yarn6; \
  yarn install; \
  [[ -n "$(ls -A /tmp/containerbase/cache/.yarn/zpm/cache)" ]]; \
  containerbase-cli cleanup cache; \
  [[ ! -e /tmp/containerbase/cache/.yarn/zpm/cache ]]; \
  [[ -d /tmp/containerbase/cache/.yarn/zpm ]]; \
  yarn --version | grep "^${YARN6_VERSION}$"

USER root
RUN rm -rf /tmp/containerbase
USER 12021

# without the entrypoint, the yarn wrapper's init recreates the emptied temp folder with the yarn folder
RUN set -ex; \
  cd /tmp/yarn6; \
  yarn install; \
  [[ -d "${USER_HOME}/.yarn" ]]; \
  [[ -n "$(ls -A /tmp/containerbase/cache/.yarn/zpm/cache)" ]]

#--------------------------------------
# test: vp
#--------------------------------------
FROM build AS test-vp

USER root

# pin the node vp's setup downloads, it uses the latest lts otherwise
# renovate: datasource=github-releases depName=node packageName=containerbase/node-prebuild versioning=node
ARG VP_SETUP_NODE_VERSION=24.24.0

# renovate: datasource=github-releases depName=vp packageName=voidzero-dev/vite-plus
ARG VP_VERSION=1.11.0
RUN install-tool vp "${VP_VERSION}"

COPY test/node/vp/sync-versions.mjs /test/vp/

USER 12021
SHELL ["/bin/sh", "-c"]

RUN set -ex; \
  vp --version | grep "${VP_VERSION}";

RUN node /test/vp/sync-versions.mjs "${VP_VERSION}"

#--------------------------------------
# test: shims
#--------------------------------------
FROM base AS test-shims

RUN prepare-tool node

USER 12021

# old LTS, no major updates (see .github/renovate.json)
# renovate: datasource=github-releases depName=node packageName=containerbase/node-prebuild versioning=node
ARG NODE22_VERSION=22.24.0
RUN install-tool node "${NODE22_VERSION}"

# old LTS, no major updates (see .github/renovate.json)
# renovate: datasource=github-releases depName=node packageName=containerbase/node-prebuild versioning=node
ARG NODE24_VERSION=24.24.0
RUN install-tool node "${NODE24_VERSION}"

# renovate: datasource=npm depName=yarn
ARG YARN_VERSION=1.22.22
RUN install-tool yarn "${YARN_VERSION}"

# the commands are shims, which source the wrapper the pointer links to
RUN set -ex; \
  head -n1 /usr/local/bin/node | grep -q '^#!/bin/bash$'; \
  grep -q 'ensure node ' /usr/local/bin/node; \
  [[ "$(readlink /opt/containerbase/links/node)" == "/opt/containerbase/tools/node/$(cat /opt/containerbase/versions/node)/.wrappers/node" ]]; \
  node --version | grep '^v24\.'

# switching the version moves the pointers
RUN install-tool node "${NODE22_VERSION}"
RUN set -ex; \
  node --version | grep '^v22\.'; \
  npm --version
RUN install-tool node "${NODE24_VERSION}"

# a missing pointer is recreated without an install
RUN set -ex; \
  rm /opt/containerbase/links/npm; \
  npm --version; \
  [[ -L /opt/containerbase/links/npm ]]

# deleted version folders, also of the parent, are installed again on the next call
RUN set -ex; \
  node24="$(cat /opt/containerbase/versions/node)"; \
  rm -rf "/opt/containerbase/tools/node/${node24}" "/opt/containerbase/tools/yarn/${YARN_VERSION}"; \
  [[ ! -e /opt/containerbase/links/node ]]; \
  out=$(yarn --version); \
  [[ "${out}" == "${YARN_VERSION}" ]]; \
  [[ -d "/opt/containerbase/tools/node/${node24}" ]]; \
  node --version | grep '^v24\.'; \
  [[ "$(cat /opt/containerbase/versions/node)" == "${node24}" ]]

# a failed install keeps the shim and the pointer, and the next call tries again
RUN set -ex; \
  node24="$(cat /opt/containerbase/versions/node)"; \
  rm -rf "/opt/containerbase/tools/node/${node24}"; \
  mkdir -p /tmp/no-cache; \
  if CONTAINERBASE_CDN= CONTAINERBASE_CACHE_DIR=/tmp/no-cache URL_REPLACE_0_FROM=https:// URL_REPLACE_0_TO=http://127.0.0.1:9/ node --version; then \
    echo "node should fail without a download"; \
    exit 1; \
  fi; \
  [[ ! -e "/opt/containerbase/tools/node/${node24}" ]]; \
  [[ -L /opt/containerbase/links/node ]]; \
  grep -q 'ensure node ' /usr/local/bin/node; \
  node --version | grep '^v24\.'

# a nested shim without a pointer fails fast with 127 instead of calling ensure again
RUN set -ex; \
  CONTAINERBASE_ENSURE=1 node --version | grep '^v24\.'; \
  rm /opt/containerbase/links/npm; \
  rc=0; \
  CONTAINERBASE_ENSURE=1 npm --version || rc=$?; \
  [[ "${rc}" -eq 127 ]]; \
  [[ ! -e /opt/containerbase/links/npm ]]; \
  npm --version; \
  [[ -L /opt/containerbase/links/npm ]]

# a command without a links row can't be restored
RUN set -ex; \
  sed 's/node/nope/g' /usr/local/bin/node > /usr/local/bin/nope; \
  chmod +x /usr/local/bin/nope; \
  rc=0; \
  nope || rc=$?; \
  rm /usr/local/bin/nope; \
  [[ "${rc}" -eq 127 ]]

# a deleted links folder is restored by init, without downloads
RUN set -ex; \
  rm -rf /opt/containerbase/links; \
  containerbase-cli init tool all; \
  [[ -L /opt/containerbase/links/node ]]; \
  [[ -L /opt/containerbase/links/yarn ]]; \
  [[ "$(yarn --version)" == "${YARN_VERSION}" ]]

#--------------------------------------
# test: migrate a package of containerbase v14
#--------------------------------------
# a v14 release, which records packages in its nedb databases without their
# type, no renovate updates
FROM ghcr.io/containerbase/base:14.67.2 AS test-migrate

ARG APT_HTTP_PROXY
ARG CONTAINERBASE_CDN
ARG CONTAINERBASE_CDN_NPM
ARG CONTAINERBASE_DEBUG
ARG CONTAINERBASE_LOG_LEVEL

# frozen like the base image, no renovate updates
RUN install-tool node 24.22.3
RUN install-npm del-cli 8.0.1

ARG TARGETARCH
COPY dist/docker/ /
COPY dist/cli/containerbase-cli-${TARGETARCH} /usr/local/containerbase/bin/containerbase-cli

# the first run migrates the databases, the folder stays and the new name
# links to it, the v14 wrapper keeps working
RUN set -ex; \
  touch /.dummy; \
  containerbase-cli list tools | grep -E '^npm\+del-cli +8\.0\.1'; \
  [ -L /opt/containerbase/tools/npm+del-cli ]; \
  [ -d /opt/containerbase/tools/del-cli/8.0.1 ]; \
  del --version; \
  [ -f /opt/containerbase/versions/npm+del-cli ]; \
  uninstall-npm del-cli 8.0.1; \
  [ ! -e /opt/containerbase/tools/npm+del-cli ]; \
  [ ! -e /opt/containerbase/tools/del-cli ]; \
  [ ! -e /opt/containerbase/versions/npm+del-cli ]; \
  [ ! -e /usr/local/bin/del ]; \
  true

#--------------------------------------
# final
#--------------------------------------
FROM base

COPY --from=testa /.dummy /.dummy
COPY --from=testb /.dummy /.dummy
COPY --from=testc /.dummy /.dummy
COPY --from=test-aube /.dummy /.dummy
COPY --from=teste /.dummy /.dummy
COPY --from=testf /.dummy /.dummy
COPY --from=testg /.dummy /.dummy
COPY --from=testh /.dummy /.dummy
COPY --from=testi /.dummy /.dummy
COPY --from=testj /.dummy /.dummy
COPY --from=testk /.dummy /.dummy
COPY --from=testl /.dummy /.dummy
COPY --from=testm /.dummy /.dummy
COPY --from=testn /.dummy /.dummy
COPY --from=testo /.dummy /.dummy
COPY --from=testp /.dummy /.dummy
COPY --from=testq /.dummy /.dummy
COPY --from=test-tmp-dir /.dummy /.dummy
COPY --from=test-cleanup /.dummy /.dummy
COPY --from=test-vp /.dummy /.dummy
COPY --from=test-shims /.dummy /.dummy
COPY --from=test-migrate /.dummy /.dummy

COPY --from=test-v24 /.dummy /.dummy
COPY --from=test-v22 /.dummy /.dummy
COPY --from=test-partial /.dummy /.dummy
COPY --from=test-prerelease /.dummy /.dummy
