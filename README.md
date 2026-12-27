# Shelter Run

Plan a compact inspection loop around missing shelter records in San Francisco, log what you find and hand off a clean CSV.

[Open Shelter Run](https://winterlabs.srv1165436.hstgr.cloud/shelter-run/) · [Watch the 46-second film](https://winterlabs.srv1165436.hstgr.cloud/shelter-run/watch.html) · [Read the project notes](projects/shelter-run/README.md)

[![Shelter Run film poster](projects/shelter-run/poster.jpg)](https://winterlabs.srv1165436.hstgr.cloud/shelter-run/watch.html)

Built for [UrbanForge: Engineering Tomorrow's Cities](https://urbanforge.devpost.com/). OpenAI Codex developed the project and tests at Ayush Ojha’s request. See the [full credits and limitations](projects/shelter-run/README.md) for the methods, data and tools used.

## Run locally

Use Node.js 22 or newer and Python 3.12 from the repository root. The browser build uses Node's built-in modules.

```sh
npm test
npm run build
npm start
```

Open [the local app](http://127.0.0.1:8090/shelter-run/). The server binds to loopback. The film streams from Winter Labs.

## Browser checks

In a Python virtual environment, run these commands after the build. The test starts its own server for desktop and mobile checks.

```sh
python -m pip install -r test/requirements.txt
python -m playwright install chromium
python test/flows.py shelter-run
```

To test the hosted app and film playback, run `python test/flows.py shelter-run --url https://winterlabs.srv1165436.hstgr.cloud --video`.

## Source and film

The [application source](projects/shelter-run/) matches the [deployed project snapshot](https://github.com/ayushozha/winter-labs-2026/tree/dc8cd0cb1a2cd9a7dda6793947e6dfe804b2ee85/projects/shelter-run/) byte for byte. The per-project build and test runner are adapted for this repository.

The [Motion Studio composition](https://github.com/ayushozha/winter-labs-2026/tree/dc8cd0cb1a2cd9a7dda6793947e6dfe804b2ee85/motion/shelter-run) includes the creative brief and render checks. [Download the MP4](https://winterlabs.srv1165436.hstgr.cloud/films/shelter-run.mp4) or read the [captions](projects/shelter-run/captions.vtt). The film’s SHA-256 digest is `0f5a29fade5afea2d3ab2f88dd9ebf9574c937a8f25ea67a8bfbfe70014f594a`.
