// This chat's two waxes from before they could be any colour: the top's
// palette and the bottom's (0 to 5 each). Read once, to keep a chat's waxes.
export type Look = { palette: number; bottom: number; isChosen: boolean }
// This chat's two waxes, as hues in turns round the colour wheel (0 to 1),
// -1 until the chat's first start picks them, and whether the person picked them.
export type Hues = { top: number; bottom: number; isChosen: boolean }
// How busy the chat is: Claude working on a turn, and how hot that turn runs
// (0 to 1, stepping up with the tools it calls).
export type Activity = { isBusy: boolean; heat: number }
// How many of the chat's turns have finished, and how many messages the
// person has sent: the turns mix the waxes, the messages warm the lamp.
export type Progress = { turns: number; messages?: number }

declare module 'claude-code' {
  interface PluginState {
    lava: { look: Look; hues: Hues; activity: Activity; progress: Progress }
  }
}
