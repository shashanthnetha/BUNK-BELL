# BUNK//BELL: Campus Shift

A third-person 3D stealth-comedy game set on a reference-informed slice of CMR College of Engineering & Technology in Kandlakoya, Hyderabad. The campus's inhabitants, discipline system and playable interiors are fictional.

## Play

Open the game preview in OhMyGame. Pick **Start shift** for the 30-minute day or **Express shift** for an 8-minute run using the same campus clock. Visit the event crew near the courtyard to start Projector Panic. Use the rear passages to reach the inner court, library and cafeteria. Press **M** or click the minimap header to open the full campus plan. It pauses the shift and marks jobs with diamonds and charged Pulse Nodes with gold circles. Press **M** or **Escape** to return. The canteen sells temporary boosts. A DC confrontation costs some current-window score and puts you back by Seminar 01 with the same run and rewards.

| Input | Action |
| --- | --- |
| WASD / arrows | Jog |
| Alt | Walk |
| Shift | Sprint |
| C / left Ctrl | Crouch |
| Click and move mouse, or drag | Look |
| V | Switch camera shoulder |
| E | Interact |
| Q | Use queued powerup |
| F / middle click | Tap the loose tin when nearby |
| M | Campus map |
| Tab | Job list |
| Esc | Pause or close a panel |

Pointer lock is optional in Settings. The game recognizes a standard gamepad and displays on-screen movement and action controls for coarse pointers. Runs and settings are stored on this device. Settings include keyboard remapping, field of view, sensitivity, axis inversion, text scaling, reduced camera motion, captions, high contrast, wardrobe presets and independent effects and ambience levels.

## Build and test

Node 24 and npm are recommended. The lockfile pins Babylon.js and its GLB loader 9.38.1, TypeScript 7.0.2, Vite 8.4.1 and Playwright 1.65.2.

```sh
npm ci
npm test
npm run build
npm run validate:release
```

OhMyGame manages the editor preview. For standalone local development, the `dev` script is the Vite entry point. The static production build is in [dist](dist/index.html) and uses relative asset URLs. Serve the directory over HTTP(S) from any static hosting prefix.

The browser test runner uses an existing Vite preview and installed Chrome. Point `BUNK_TEST_URL` at the development preview for browser tests. After building, the suite also opens `/dist/index.html` and checks production assets and settings. Use `BUNK_BROWSER_CHANNEL` to select an installed Chromium channel. Baselines were captured with Chrome on macOS.

```sh
BUNK_TEST_URL=<preview-origin> npm run test:e2e
BUNK_TEST_URL=<preview-origin> npm run profile
BUNK_TEST_URL=<preview-origin> npm run capture:campus
npm run draw:plan
npm run assets:generate
```

Set `BUNK_SCREENSHOTS=docs/screenshots` to record gameplay captures during the suite. Review intentional changes before running Playwright with `--update-snapshots`. Development-only query flags include `?perf` for counters and `?renderer=webgl` for renderer comparison.

## Phase 2 visual references

- [Before-and-after captures](docs/screenshots/phase-2/README.md)
- [Orthographic view](docs/screenshots/phase-2/overview.png)
- [Compass-oriented footprint diagram](docs/campus-plan.svg)
- [Reference investigation](docs/REFERENCE_INDEX.md)

See [PROGRESS.md](PROGRESS.md) for verification, [KNOWN_ISSUES.md](KNOWN_ISSUES.md) for open gates, and the [campus evidence](docs/CAMPUS_EVIDENCE.md) and [asset provenance](docs/ASSET_LICENSES.md) for reference decisions.
