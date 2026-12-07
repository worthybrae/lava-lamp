# lava

A pixel-art lava lamp behind your chats in the Claude desktop app. Two waxes, one pooled at the bottom and one gathered along the top, rise and sink as solid blobs lit from the bulb below. It's drawn in hard-edged pixels with ordered dithering and no blur, in dark shades, so white text stays easy to read on top.

You can see it running live at [worthyrae.com/art/lava-lamp](https://worthyrae.com/art/lava-lamp).

## What you'll see

- **It runs on your messages.** Each message you send is a jolt of electricity for the bulb, and the charge drains away with time since your last one. The bulb needs a certain charge before it can heat the wax at all: one or two messages aren't enough, about three a minute or so apart are. Past that mark the wax warms, and blobs break away from the lumps one at a time and start to rise and sink, slowly, as a real lamp does. A message every couple of minutes keeps it going; the faster you talk, the hotter it runs.
- **It starts cold, and cools when you stop.** A new chat's lamp is two cold lumps, one colour along the top and the other along the bottom. Leave the chat quiet and the charge drains: after about ten minutes the wax has cooled and the blobs have sunk back into their lumps.
- **Blobs of every size.** Eight big blobs and eight smaller clumps of varied sizes. The small ones move a little quicker and merge into the bigger wax when they meet.
- **Two waxes of any colour.** Each new chat gets a random pair, always far enough apart on the colour wheel that they don't look alike. Every hue gets the same ten shades, from deep to glowing, so no colour comes out washed out or too bright.
- **It mixes as you go.** The waxes start apart, each in its own half of the lamp. As the chat's turns add up they roam further and start to marble into each other: about two thirds mixed by turn 10, nearly all by turn 30.
- **It stirs when Claude works.** While Claude is on a turn, warm wax gently speeds up and swells, a little more as the turn calls more tools, and settles when the turn is done. Every change eases in over several seconds, so the wax never jumps.

## How it works

A chat window is mostly empty space, and a lava lamp is about the most patient thing you can put there: it moves slowly enough to ignore and is still nice to look up at. It sits behind the conversation, so it stays dark and calm enough for white text to read cleanly on top. There's a longer write-up at [worthyrae.com/art/lava-lamp](https://worthyrae.com/art/lava-lamp).

### It runs on electricity

A real lava lamp only flows once the bulb has heated the wax, and this one is no different, except the electricity comes from you. Every message you send is a jolt of charge for the bulb. The charge drains away with the time since your last message, about two thirds of it gone six minutes later.

The bulb also needs a certain amount of charge before it can heat the wax at all. One or two messages fall short of that mark, so a new chat stays cold. About three messages a minute or so apart pass it, and from there the wax warms over the next minute. A message every couple of minutes keeps the lamp going, and a quick back and forth runs it hot. Stop talking for about ten minutes and it has cooled right back down.

![The charge through an example chat: it rises with each message, passes the mark the bulb needs on the third, and drains away in a quiet spell. Below it, the wax heats up while the charge is past the mark and cools after.](docs/charge.svg)

| | Value |
| --- | --- |
| One message adds | 0.35 charge |
| Charge drains | about two thirds gone 6 minutes after the last message |
| Bulb starts heating at | 0.7 charge |
| Fully hot at | 1.1 charge |
| Wax warms / cools | over about 40 s / 2 minutes |

### From cold to flowing

1. **Cold.** A new chat. The wax sits in two lumps, one along the top and one along the bottom.
2. **Charging.** Each message adds a jolt. One or two are not enough to heat anything.
3. **Warming.** Past the mark the bulb heats the wax, and blobs tear free one at a time.
4. **Flowing.** Kept charged, the wax rises and sinks. The more you talk, the hotter it runs.
5. **Cooling.** Go quiet and the charge drains. The blobs slow, sink and settle back into their lumps.

While Claude is on a turn, warm wax stirs a little faster and swells, and settles when the turn ends. Every change eases in over several seconds, so it never jumps. Claude working doesn't add charge, though. Only your messages do that.

### Two waxes, any colour

The shades are built in OKLCH, a colour space where equal steps look equally different to the eye, so every hue gets the same ten shades from deep to glowing. Where a screen can't show that much colour at a given lightness, the shade gives up a little colour rather than clipping, so greens and blues don't jump in hard steps. The brightest shade stops short of pale, which keeps text readable over it.

### Drawn in pixels

The lamp is worked out on the GPU once per big pixel, two points a side, then blown up with hard edges. Each blob is a metaball: it adds to a field that falls off with distance, and anywhere the field passes one is wax, so blobs pull into each other as they meet and stretch apart as they leave. The wax is lit from the bulb below, brightest at the foot of each blob and deepest at its crown, in ten flat shades with 4×4 ordered dithering where two shades meet. There's no blur and no glow, so nothing around the chat looks out of focus.

All of it lives in [`hooks/lamp.ts`](hooks/lamp.ts), written in Claude Code's shader language. The charge and the wax's heat are kept between frames in two one-pixel buffers, so the mod only has to pass in the colours, the message and turn counts, and how busy Claude is.

## Install

In a terminal session of Claude Code:

```
/plugin install lava --marketplace worthybrae/lava-lamp
```

Answer `y` to add the marketplace, then press Enter to install for your user. From a shell instead:

```bash
claude plugin install lava --marketplace worthybrae/lava-lamp
```

In the desktop app, where `/plugin` doesn't run: click + next to the prompt box, then Plugins, then Add marketplace with `worthybrae/lava-lamp`, then Add plugin.

The lamp shows in sessions you start after installing.

## Using it

The lamp turns on by itself in every new session.

- `/lava` pours a new random pair of waxes.
- `/lava <top> <bottom>` picks them. Each one can be a name (`lava`, `ocean`, `acid`, `violet`, `gold`, `bubblegum`), degrees round the colour wheel (`0` to `360`), or a hex colour (`#ff7a1a`). Leave out the bottom for a random one, for example `/lava ocean` or `/lava 200 30`.
- `/lava off` turns the lamp off. New sessions stay off until you turn it back on.
- `/lava on` turns it back on.

It only draws in the desktop app. The terminal and other surfaces are left alone.

## Good to know

- **Reduce motion.** If your system has reduce motion turned on, the lamp doesn't animate, and the backdrop is a plain dark shade in the top wax's colour.
- **CPU and GPU.** It runs on the GPU at 30 frames a second and only while it's on screen. In our tests that came to roughly 40% of one CPU core for the app's renderer and GPU process while the lamp was visible, and nothing when the window was hidden. `/lava off` stops it.
- **Network.** None. It reads nothing about you and sends nothing anywhere.

## License

MIT. See [LICENSE](LICENSE).
