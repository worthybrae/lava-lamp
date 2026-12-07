# lava

A pixel-art lava lamp behind your chats in the Claude desktop app. Two waxes, one pooled at the bottom and one gathered along the top, rise and sink as solid blobs lit from the bulb below. It's drawn in hard-edged pixels with ordered dithering and no blur, in dark shades, so white text stays easy to read on top.

You can see it running live at [worthyrae.com/art/lava-lamp](https://worthyrae.com/art/lava-lamp).

## What you'll see

- **It starts cold.** When the lamp comes on, all the wax sits in two lumps, one colour along the top and the other along the bottom. Over the next couple of minutes it warms, and blobs break away from the lumps one at a time and start to rise and sink, slowly, as a real lamp does.
- **Blobs of every size.** Eight big blobs and eight smaller clumps of varied sizes. The small ones move a little quicker and merge into the bigger wax when they meet.
- **Two waxes of any colour.** Each new chat gets a random pair, always far enough apart on the colour wheel that they don't look alike. Every hue gets the same ten shades, from deep to glowing, so no colour comes out washed out or too bright.
- **It mixes as you go.** The waxes start apart, each in its own half of the lamp. As the chat's turns add up they roam further and start to marble into each other: about two thirds mixed by turn 10, nearly all by turn 30.
- **Each message heats it.** A message you send is like a jolt of electricity to the bulb: the wax warms and quickens a little, then cools back down over the next couple of minutes if nothing more is said. Send a few in a row and it runs hotter.
- **It works when Claude works.** While Claude is on a turn the wax gently speeds up and swells, a little more as the turn calls more tools, and settles when the turn is done. Every change eases in over several seconds, so the wax never jumps.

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
