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
ARG CONTAINERBASE_DEBUG
ARG CONTAINERBASE_LOG_LEVEL

COPY --chown=12021:0 test/devenv/test test
# devenv runs nix, so it shares the token helper of the nix tests
COPY --chown=12021:0 test/nix/with-github-token.sh test/with-github-token.sh
WORKDIR /test

#--------------------------------------
# test: devenv
#--------------------------------------
FROM base AS testa

USER 12021

# renovate: datasource=github-releases packageName=containerbase/devenv-prebuild versioning=semver
RUN install-tool devenv 2.4.0

RUN set -ex; \
  devenv version

RUN --mount=type=secret,id=GITHUB_TOKEN,uid=12021 \
  set -ex; \
  ./with-github-token.sh devenv update; \
  test -f devenv.lock

#--------------------------------------
# final
#--------------------------------------
FROM base

COPY --from=testa /.dummy /.dummy
