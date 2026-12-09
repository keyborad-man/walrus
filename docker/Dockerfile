# Stage 1: Build React SPA
FROM node:22-alpine AS frontend
ARG NPM_REGISTRY=
WORKDIR /src/web
COPY web/package.json web/package-lock.json* ./
RUN if [ -n "$NPM_REGISTRY" ]; then npm config set registry "$NPM_REGISTRY"; fi && \
    (npm ci || npm install)
COPY web/ ./
RUN npm run build

# Stage 2: Build Go single static binary with embedded frontend
FROM golang:1.24-bookworm AS backend
ARG GOPROXY=https://proxy.golang.org,direct
ARG WALRUS_VERSION=dev
ARG WALRUS_COMMIT=none
ARG WALRUS_BUILD_TIME=unknown
ENV GOPROXY=${GOPROXY}
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . ./
COPY --from=frontend /src/web/dist ./web/dist
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath \
    -ldflags="-s -w -X walrus/internal/version.Version=${WALRUS_VERSION} -X walrus/internal/version.Commit=${WALRUS_COMMIT} -X walrus/internal/version.BuildTime=${WALRUS_BUILD_TIME}" \
    -o /out/walrus ./cmd/walrus

# Stage 3: Build 32-bit & 64-bit memory optimization preload libs (jemalloc + KSM opt-in)
FROM ubuntu:24.04 AS memopt
ARG JEMALLOC_VERSION=5.3.0
ARG JEMALLOC_SHA256=2db82d1e7119df3e71b7640219b6dfe84789bc0537983c3b7ac4f7189aecfeaa
ARG JEMALLOC_URL=https://github.com/jemalloc/jemalloc/releases/download/5.3.0/jemalloc-5.3.0.tar.bz2
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
      ca-certificates \
      curl \
      bzip2 \
      make \
      gcc \
      gcc-multilib \
      libc6-dev-i386 && \
    rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY docker/memopt/walrus_memopt.c ./walrus_memopt.c
RUN mkdir -p /out && \
    curl -fsSL "${JEMALLOC_URL}" -o jemalloc.tar.bz2 && \
    echo "${JEMALLOC_SHA256}  jemalloc.tar.bz2" | sha256sum -c - && \
    tar -xjf jemalloc.tar.bz2 && \
    cp -a "jemalloc-${JEMALLOC_VERSION}" jemalloc-64 && \
    cp -a "jemalloc-${JEMALLOC_VERSION}" jemalloc-32 && \
    cd /src/jemalloc-64 && \
    ./configure --with-lg-page=12 --disable-initial-exec-tls --disable-cxx --disable-stats --disable-prof --disable-debug && \
    make -j"$(nproc)" build_lib_shared && \
    cp lib/libjemalloc.so.2 /out/libjemalloc_64.so && \
    cd /src/jemalloc-32 && \
    CC="gcc -m32" CFLAGS="-m32 -O2" LDFLAGS="-m32" ./configure --host=i686-pc-linux-gnu --with-lg-page=12 --with-lg-vaddr=32 --disable-initial-exec-tls --disable-cxx --disable-stats --disable-prof --disable-debug && \
    make -j"$(nproc)" build_lib_shared && \
    cp lib/libjemalloc.so.2 /out/libjemalloc_32.so && \
    gcc -O2 -shared -fPIC /src/walrus_memopt.c -o /out/libwalrus_memopt_64.so && \
    gcc -m32 -O2 -shared -fPIC /src/walrus_memopt.c -o /out/libwalrus_memopt_32.so && \
    strip --strip-unneeded /out/*.so

# Stage 4: Ubuntu runtime with SteamCMD & DST dedicated server libs
FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive \
    WALRUS_ADDR=:8080 \
    WALRUS_DATA_DIR=/data \
    WALRUS_RUNTIME=linux \
    TZ=Asia/Shanghai

RUN dpkg --add-architecture i386 && \
    apt-get update && \
    apt-get install -y --no-install-recommends \
      ca-certificates \
      curl \
      tar \
      gzip \
      unzip \
      lib32gcc-s1 \
      lib32stdc++6 \
      libcurl3t64-gnutls \
      libcurl3t64-gnutls:i386 \
      util-linux \
      tzdata && \
    rm -rf /var/lib/apt/lists/*

# Pre-stage SteamCMD tarball extraction directory
RUN mkdir -p /opt/steamcmd /data && \
    curl -sqL "https://steamcdn-a.akamaihd.net/client/installer/steamcmd_linux.tar.gz" | tar -xz -C /opt/steamcmd

COPY --from=backend /out/walrus /usr/local/bin/walrus
COPY --from=memopt /out/ /usr/local/lib/walrus/
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN sed -i 's/\r$//' /usr/local/bin/entrypoint.sh && \
    chmod +x /usr/local/bin/walrus /usr/local/bin/entrypoint.sh

EXPOSE 8080/tcp
EXPOSE 10990-11060/udp

VOLUME ["/data"]

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
