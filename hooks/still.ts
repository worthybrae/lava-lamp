// What shows where the shader doesn't play yet (the moment a chat opens, before
// the GPU has its first frame) or at all (Reduce Motion, the phone, an app
// with no GPU): the lamp's liquid alone, one flat near-black shade in the
// top wax's tint, so opening a chat goes dark and the wax comes up in it.
// Its middle is the room's own colour, light or dark with the app, which is
// how the shader tells the two apart.
import { css, roomDark, roomLight } from './color'

// top: the top wax's hue, in turns round the colour wheel
export function still(top: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 10" preserveAspectRatio="none">
<style>rect{fill:${css(roomDark(top))}}@media (prefers-color-scheme:light){rect{fill:${css(roomLight(top))}}}</style>
<rect width="16" height="10"/></svg>`
}
