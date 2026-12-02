# Lumen the Firefly — 12 Waves at Glowmoth Hollow

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Usogakie/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Usogakie/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade arena shooter built for the
[make.fun "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

**Lumen**, a firefly guardian, defends **Glowmoth Hollow** from the Gloom:
**12 waves**, **3 named bosses** (Murkwing the Gloom Moth, Queen Vexara the
Thorn Wasp, The Hollow King), **6 named charms** (Sunseed Burst, Twin Glow,
Rapid Wing, Petal Shield, Magnet Bloom, Heart Nectar), a combo meter up to
x25, a pick-1-of-3 upgrade between waves, **12 feats**, and a persistent
best score. Five enemy kinds each behave differently: mites chase, darts
lunge, beetles march, spitters shoot, splitters burst into mites.

## How to play

- **WASD / arrows** — fly
- **Mouse** — aim
- **Hold click or SPACE** — shoot
- **P** — pause, **M** — mute
- **1–3** or click — pick an upgrade between waves
- **ENTER** — start / restart

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network requests, no dependencies — plain static files
under `game/`, with all sound synthesised by WebAudio.

## Screenshots

Deterministic scenes via query string, e.g. `?shot=start&seed=1`,
`?shot=play&seed=1`, `?shot=end&seed=1` (see `shots.json`).

## License

MIT — see [LICENSE](LICENSE).
