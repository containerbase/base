FROM ghcr.io/containerbase/devcontainer:15.1.32

USER root

# install required packages for testing 
RUN set -x; \
  install-apt \
    lsb-release \
    ;

USER $USER_NAME
