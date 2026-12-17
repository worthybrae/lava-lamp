<div align="center">

<img src=".claude-plugin/icon.png" width="88" alt="">

# lava

**A pixel-art lava lamp behind your Claude Code chats.**<br>
It runs on your messages: talk to it and the wax warms up and flows.

[![Version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fworthybrae%2Flava-lamp%2Fmain%2F.claude-plugin%2Fplugin.json&query=%24.version&label=version&color=e8743b&style=flat-square)](.claude-plugin/plugin.json)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-8b5cf6?style=flat-square)](#install)
[![Desktop app](https://img.shields.io/badge/runs%20in-desktop%20app-444?style=flat-square)](#good-to-know)
[![License: MIT](https://img.shields.io/badge/license-MIT-444?style=flat-square)](LICENSE)

<img src="docs/lamp.gif" width="640" alt="Orange and violet wax rising and sinking as solid pixel-art blobs in a dark lamp">

[Install](#install) · [How it works](#how-it-works) · [Commands](#commands) · [Live demo](https://worthyrae.com/art/lava-lamp)

</div>

---

## Install

```
/plugin install lava --marketplace worthybrae/lava-lamp
```

Run that in a terminal session of Claude Code, answer `y` to add the marketplace, and press Enter to install for your user. The lamp shows in desktop app sessions you start after that.

<details>
<summary>Other ways to install</summary>

<br>

**From a shell:**

```bash
claude plugin install lava --marketplace worthybrae/lava-lamp
```

**From the desktop app**, where `/plugin` doesn't run: click **+** next to the prompt box, then **Plugins**, then **Add marketplace** with `worthybrae/lava-lamp`, then **Add plugin**.

</details>

## What you'll see

- **It runs on your messages.** Each message switches the bulb fully on. Within half a minute every blob has broken free, and it keeps flowing for an hour.
- **It starts cold.** A new chat's lamp is two lumps, one colour along the top and the other along the bottom. Blobs break away one at a time as it warms.
- **It cools when you stop.** An hour after your last message the charge starts to fall off, slowly. The big blobs settle first, and the last bubbles sink back into their lumps an hour or so later.
- **Two waxes, any colour.** Every chat pours a random pair, far enough apart on the colour wheel that they never look alike. They marble together as the turns add up.
- **It stirs when Claude works.** Warm wax speeds up and swells a little while Claude is on a turn, and every change eases in over several seconds.
- **Easy on the chat.** Dark shades, hard pixel edges, no blur or glow, so white text stays crisp on top.

## How it works

A chat window is mostly empty space, and a lava lamp is about the most patient thing you can put there: it moves slowly enough to ignore and is still nice to look up at. There's a longer write-up at [worthyrae.com/art/lava-lamp](https://worthyrae.com/art/lava-lamp).

### It runs on electricity

A real lava lamp only flows once the bulb has heated the wax, and this one is no different, except the electricity comes from you. Every message you send switches the bulb fully on, and it stays fully on for an hour after your last message. Then the charge falls off slowly, about two thirds gone 25 minutes past the hour.

The wax warms fast once the bulb is on: within half a minute of a message every blob has broken away, small bubbles first. A message now and then keeps the lamp going all day. Go quiet for more than an hour and it winds down in reverse as the charge falls: the big blobs settle about 15 minutes past the hour, the middling ones about half an hour past, and the last bubbles an hour or so after that.

| Setting | Value |
| --- | --- |
| One message | switches the bulb fully on |
| Bulb stays fully on | 1 hour after the last message |
| Then the charge falls off | about two thirds gone 25 minutes later |
| Every blob free | within about 30 seconds of a message |
| Wax warms / cools | over about 10 seconds / 3 minutes |

### From cold to flowing

<p align="center">
<img src="docs/warm-up.gif" width="640" alt="Two cold lumps of wax, orange along the top and violet along the bottom. A message warms it: small bubbles break away first, then middling blobs, then the big ones.">
</p>

1. **Cold.** A new chat. The wax sits in two lumps, one along the top and one along the bottom.
2. **Warming.** A message switches the bulb on. The small bubbles break away first, then the middling blobs, then the big ones, all within about half a minute.
3. **Flowing.** For the next hour the wax rises and sinks at full heat. Each message starts the hour again.
4. **Cooling.** Quiet for more than an hour, the charge falls off. The big blobs settle first, then the middling ones, then the bubbles, over an hour or two.

While Claude is on a turn, warm wax stirs a little faster and swells, and settles when the turn ends. Claude working doesn't add charge, though. Only your messages do that.

### Two waxes, any colour

The shades are built in [OKLCH](https://oklch.com), a colour space where equal steps look equally different to the eye, so every hue gets the same ten shades from deep to glowing. Where a screen can't show that much colour at a given lightness, the shade gives up a little colour rather than clipping, so greens and blues don't jump in hard steps. The brightest shade stops short of pale, which keeps text readable over it.

### Drawn in pixels

The lamp is worked out on the GPU once per big pixel, two points a side, then blown up with hard edges. Each blob is a metaball: it adds to a field that falls off with distance, and anywhere the field passes one is wax, so blobs pull into each other as they meet and stretch apart as they leave. There are eight big blobs and eight smaller clumps of varied sizes. The wax is lit from the bulb below, brightest at the foot of each blob and deepest at its crown, in ten flat shades with 4×4 ordered dithering where two shades meet.

## Commands

The lamp turns on by itself in every new session.

| Command | What it does |
| --- | --- |
| `/lava` | Pours a new random pair of waxes. |
| `/lava <top> <bottom>` | Picks the waxes. Each can be a name, degrees round the colour wheel (`0` to `360`), or a hex colour. Leave out the bottom for a random one. |
| `/lava off` | Turns the lamp off. New sessions stay off until you turn it back on. |
| `/lava on` | Turns it back on. |

Names you can use: `lava`, `ocean`, `acid`, `violet`, `gold`, `bubblegum`. For example `/lava ocean`, `/lava 200 30` or `/lava #ff7a1a violet`.

## Good to know

- **Where it draws.** Only in the Claude desktop app. The terminal and other surfaces are left alone.
- **Reduce motion.** If your system has reduce motion turned on, the lamp doesn't animate, and the backdrop is a plain dark shade in the top wax's colour.
- **CPU and GPU.** It runs on the GPU at 30 frames a second, only while it's on screen, and takes about 5 ms of a frame on a weak GPU. `/lava off` stops it.
- **Privacy.** It sends nothing anywhere and reads none of what you write. It only counts your messages and the chat's turns.

## Project layout

| File | What's in it |
| --- | --- |
| [`hooks/lamp.ts`](hooks/lamp.ts) | The lamp itself, in Claude Code's shader language: the charge, the wax's heat, the blobs, the colours and the dithering. |
| [`hooks/register.tsx`](hooks/register.tsx) | The plugin: picks the waxes, counts messages and turns, follows Claude's work, and adds `/lava`. |
| [`hooks/color.ts`](hooks/color.ts) | The OKLCH colours, shared with the still frame. |
| [`hooks/still.ts`](hooks/still.ts) | The plain backdrop shown when the lamp can't animate. |
| [`tests/lava.test.ts`](tests/lava.test.ts) | Tests for `/lava`, run with `claude plugin test .` |

## License

MIT. See [LICENSE](LICENSE).
