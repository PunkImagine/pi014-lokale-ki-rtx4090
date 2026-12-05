# praxistest-v2: Werkzeugumgebung fuer die Bauauftraege (PI-014)
# Laeuft mit --network none. Alles, was gebraucht wird, steckt im Image.
FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive \
    LANG=C.UTF-8 \
    PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers

RUN apt-get update && apt-get install -y --no-install-recommends \
        ca-certificates curl xz-utils python3.12 python3.12-venv python3-pip \
        ffmpeg git ripgrep libatomic1 \
        libxi6 libxxf86vm1 libxfixes3 libxrender1 libgl1 libegl1 libxkbcommon0 libsm6 libice6 \
    && rm -rf /var/lib/apt/lists/*

# Node 22 (offizielles Binaerarchiv, MIT)
ARG NODE_VERSION=22.23.5
RUN curl -fsSL https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-x64.tar.xz \
    | tar -xJ -C /opt && ln -s /opt/node-v${NODE_VERSION}-linux-x64/bin/* /usr/local/bin/

# Playwright + Chromium fuer Screenshots und Playtests (Apache-2.0)
RUN python3.12 -m venv /opt/venv && /opt/venv/bin/pip install --no-cache-dir playwright==1.65.3 \
    && /opt/venv/bin/playwright install --with-deps chromium
ENV PATH=/opt/venv/bin:$PATH

# Blender 5.2 headless (offizieller Download, GPL; nur als Werkzeug genutzt)
ARG BLENDER_URL=https://download.blender.org/release/Blender5.2/blender-5.2.5-linux-x64.tar.xz
RUN curl -fsSL "$BLENDER_URL" | tar -xJ -C /opt && ln -s /opt/blender-5.2*/blender /usr/local/bin/blender

# Werkzeugskripte und Offline-Doku kommen per Volume (/werkzeuge, /docs, /vendor read-only)
WORKDIR /projekt
CMD ["sleep", "infinity"]
