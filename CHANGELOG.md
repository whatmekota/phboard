# Changelog

## 0.1.3

- **Fullscreen comes back**: if you were watching in fullscreen when the board came up for your next roll, the next video goes straight back to fullscreen. Needs playhound 2.6.0; older versions work as before.

## 0.1.2

- **The box over the video** fades and slides in and out, where it used to pop; its buttons show the keyboard focus (they had no ring at all) and answer a press.
- The key hint on the Roll button takes its tint from the button's own text colour, so it reads the same in every theme.
- **Buttons, text boxes, switches and the segmented rows are playhound's own** (its plugin kit), so they follow the app's look as it changes. On a playhound without the kit the plugin brings its own copy. Buttons and inputs are a little lower than before (28 px, as in the app).

## 0.1.1

For playhound 2.3.4 and newer (plugin API 11).

- **Intensity tiles go past 100%**, up to your limit for plugins, which goes to 200% from playhound 2.3.4 (Settings → Plugins, still 80% until you raise it). Past 100% the strokes stretch, as with your own knob.
- The plugin contract (`src/types.ts`) is playhound's API 11 copy.

## 0.1.0

For playhound 2.2.8 and newer (plugin API 7). The first release, in the plugin store under For fun from playhound 2.3.3.

- **The board**: a winding path of 15–80 tiles, made at random from a seed, with jumps ahead (green arrows) and back (dashed orange). Jumps never land on another jump, so they can't chain or loop, and the finish can always be reached. Each tile has its type's colour and icon; click one to see what it does.
- **Roll** on the page, in the box over the video, or with **Shift+D** (Alt+Shift+D or Alt+K if that's taken). The die tumbles, the token hops along and glides along a jump. The die goes from 1–2 up to 1–10 (1–6 by default). With **Land exactly on the finish**, a roll past it bounces back.
- **Tiles**: Video (a random stretch of a video from your pool, or until it ends), Clip (one of your saved clips, or one from a clip list; playhound 2.3.2, only when you have clips), Speed, Intensity (never past your limit for plugins), Rest, Task (from your own list, with a countdown), Jump ahead and back, Roll again, Skip a turn. Each on or off, with how often it comes up and its own settings.
- **Video pool**: only with a script, only starred, tags in and out, a playlist, how hard the script goes. Falls back to the whole library, with a notice, when nothing matches.
- **Modes**: Classic, Endless (the finish leads to a fresh board, counting laps) and Timed (how far you get in 3–60 min).
- **The box over the video** while a tile plays: the tile, the time left, Next, Board, and Roll once it's done. Back to the board after a tile, or stay on the player (a setting).
- **Board codes**: every board has a short code to copy, share and play again. **Saved boards** keep a board's tiles and your settings. **Surprise me** shuffles the board, the die and the tile mix within sensible ranges and makes a new board.
- The game is saved as you go and waits for you after playhound closes. The Timed clock pauses while playhound is closed and on panic.
- On a phone the die and Roll stay at the bottom of the page, and the button finishes a rest or task without scrolling.
- 11 achievements, two of them hidden.
- The plugin contract (`src/types.ts`) is playhound's API 10 copy. Clips (API 9) are feature-detected.
