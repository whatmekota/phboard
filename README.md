# phboard

**18+ only.** A board game made from your [playhound](https://github.com/whatmekota/playhound) library. Roll the die and move along a winding path of tiles, made at random. Every tile does something in playhound: a video from your pool for a while, a change of speed or intensity, a rest, a task with a countdown, a jump ahead or back.

Needs playhound **2.3.4** or newer (plugin API 11). Version 0.1.0 runs on playhound 2.2.8 to 2.3.3.

## Install

It's in playhound's plugin store, under **For fun**: **Settings → Plugins → Discover**, find Board game and install it. On playhound before 2.3.3 it isn't listed yet: there, **Add a plugin from GitHub** and give it `whatmekota/phboard`.

Or drop the zip from the [latest release](https://github.com/whatmekota/phboard/releases/latest) on that page. While working on it, **Load from folder…** this folder (after `npm run build`): `manifest.json` points at `dist/index.js`, and a rebuild reloads it.

It asks for five permissions:

- **Read your library**: the videos the tiles pick from, their tags, stars, playlists and how hard their scripts go, and your saved clips.
- **Play, pause, seek and change the speed**: to play a tile's video from a point in it, pause for rests and tasks, and set a speed tile's speed.
- **See what is playing**: to count a tile's time only while its video plays, and to notice when it ends or you play something else.
- **Show its own page and draw over the video**: the board, and the small box over the video while a tile plays.
- **Session**: to turn the intensity up or down for an intensity tile, and back afterwards.

## Playing

- **Board game** in the left nav opens the board. Press **Roll** (or **Shift+D** anywhere; Alt+Shift+D or Alt+K if that's taken, and the button says which). The die tumbles, the token hops along, and the tile you land on starts.
- A tile that plays a video takes you to the player (a setting). A small box over the video shows the tile, the time left, **Next** to end it early and **Board** to go back. When the tile ends you're back on the board after a moment, or press **Roll** in the box to play on from the player.
- Rests and tasks pause the video and count down on the page. **Done** or **Skip the rest** ends them early.
- Click a tile on the board to see what it does. Hover for a tooltip.
- The die, the start and the finish:
  - **Jumps**: a green arrow sends you ahead, a dashed orange one back. The tile at the other end doesn't play; you just move.
  - **Roll again** gives a free roll that doesn't count as a turn. **Skip a turn** skips your next one.
  - **Land exactly on the finish** (a setting, off by default): a roll past the finish bounces back by as much as it went over.
- Your game is saved as you go, and it waits for you when you close the page or playhound. A tile cut short by closing doesn't play again.

## Modes

- **Classic**: reach the finish. The result says how many turns and minutes it took.
- **Endless**: the finish leads to a fresh board, lap after lap.
- **Timed**: how far you get in the time (3–60 min, 15 by default). The clock starts with your first roll, pauses with the **Pause** button, on panic and when playhound closes, and goes on when you roll again. The finish leads to a fresh board, as in Endless.

The mode you pick is for your next game; the one in play keeps its own.

## Tiles

Each type can be switched off, and has a **How often** weight against the others (2 comes up twice as often as 1). The defaults: Video 6, Clip 3, Speed 2, Intensity 2, Rest 2, Task 2, Roll again 1, Skip a turn 1.

| Tile | What it does |
| --- | --- |
| Video | A video from your pool, for a random time between Shortest and Longest (1–3 min by default), from a random point or the beginning. Or until it ends. |
| Clip | One of the clips you saved from the A–B loop, start to end: any clip, or one from a clip list. Only shown when you have clips (playhound 2.3.2). |
| Speed | A video at another speed, between Slowest and Fastest (75–150% by default), on top of yours. Your speed comes back after, unless you changed it yourself meanwhile. |
| Intensity | A video with the intensity turned up, down or either, by 25% (a setting). Never past what you let plugins set in **Settings → Plugins**. It goes back after. |
| Rest | A pause of 30 s (a setting). |
| Task | A prompt from your own list (**Your tasks**, one a line) with a countdown of 45 s (a setting). |
| Jump ahead, Jump back | Move along the arrow. |
| Roll again, Skip a turn | As they say. |

**Video pool**: which videos the tiles pick from. Only videos with a script (on by default), only starred, with one of some tags, without any of others, a playlist, and how hard the script goes. If nothing matches, the tiles pick from the whole library (with a script, if any have one) and a notice says so. A video isn't picked again soon if there are others.

## Boards

A board is 15–80 tiles long (40 by default) with up to 10 jumps ahead and 10 back (3 and 3 by default), each at most **Longest jump** tiles long (10). Jumps never land on another jump, so they can't chain or loop, and the finish can always be reached. The tile types come from your tile settings, so changing them changes the next board, not this one.

- **New board** makes a fresh random board. **New board with these** under **Game and board** takes the length and jumps you set there.
- Every board has a **board code** in the header, like `K4SQ-8FGF`. Click it to copy it. **Play a board code** under **Game and board** plays the same path and jumps again; the tiles come from your tile settings.
- **Saved boards**: name and save the board you're on. A saved board keeps its tiles and your settings, to play it again exactly.
- **Surprise me** (on the page and in the settings) shuffles the board's length and jumps, the die, exact finish, which tile types are on and how often, and their times and speeds, all within sensible ranges, and makes a new board. Your mode, video pool and tasks stay, and so do the screen settings (the player, the box over the video, animations).

## Settings

On the page, **Game and board** has the mode, the die (1–2 up to 1–10, 1–6 by default; it takes effect at once), exact finish, and the next board's length and jumps. Everything else is in **Settings → Plugins → Board game** (the gear on the page):

- **Game**: the mode and its time, the die, exact finish, going to the player for video tiles, back to the board when a tile ends, the box over the video, animations.
- **Board**: length, jumps ahead and back, longest jump.
- **Video tiles**, **Video pool**, **Clip tiles**, **Speed tiles**, **Intensity tiles**, **Rest and tasks**, **Turns**: each tile type on or off, how often, and its own settings.

## Achievements

In **Stats → Achievements** under Board game: the first roll, the first Classic win, 10 and 50 wins, a win on a board of 70 tiles or more, 5 boards in one Endless game, 100 tiles in one Timed game, a win with exact landing on and no bounce, a Classic win with the die at 1–2, and two hidden ones.

## Development

```sh
npm install
npm run build          # dist/index.js and phboard.zip
npm run build:public   # release/phboard-<version>.zip, release/manifest.json and the icon
npm test
npm run typecheck
```

`src/types.ts` is playhound's plugin contract (`src/plugins/types.ts`), copied as is. The plugin feature-detects the newer parts it uses: `library.clips` (API 9).

## License

MIT
