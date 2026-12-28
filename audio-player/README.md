# Audio Player

A responsive custom audio player built with semantic HTML5, CSS3, and vanilla JavaScript (ES6+). It uses the native `<audio>` element for playback while providing custom controls, an interactive seek bar, volume and mute controls, and a clickable playlist.

## What it does

- Displays the selected track's title, artist, and CSS-generated artwork.
- Provides custom Previous, Play/Pause, and Next buttons with synchronized labels, icons, and `aria-label` values.
- Shows the current playback time and total duration, with an interactive range slider for seeking.
- Updates progress through the audio element's native events, including `timeupdate`, `loadedmetadata`, `durationchange`, `seeking`, `seeked`, and `ended`.
- Includes a volume slider and a mute/unmute toggle synchronized with the audio element's `volumechange` event.
- Lists every track with its title and artist, highlights the active track, and lets you select and play a track directly from the playlist.
- Handles missing durations, invalid seek values, rejected `audio.play()` promises, and track loading errors gracefully.
- Adapts to mobile, tablet, and desktop screens, supports keyboard controls and visible focus states, and respects `prefers-reduced-motion`.

## How to use

1. Open `audio-player/index.html` in any modern browser. No server, build step, or installation is needed.
2. Press **Play** to start the selected track, or select any track in the playlist.
3. Use **Pause** to pause playback, or press the active playlist item to toggle between playing and pausing.
4. Use **Next** and **Previous** to change tracks. Pressing **Previous** restarts the current track when it has played for more than 3 seconds; otherwise it moves to the previous track.
5. Drag or use the arrow keys on the seek bar to jump to a position in the current track.
6. Adjust the volume slider or press **Mute**/**Unmute** to control the sound level.

Playback behavior at the edges of the playlist is intentionally simple: **Next** wraps from the last track to the first, **Previous** wraps from the first track to the last, and when the last track ends naturally the player returns to the first track paused so you can replay the list.

The player needs an internet connection because the sample audio files are streamed from SoundHelix. If a track fails to load, an error message appears and you can choose another track.

## Concepts practiced

- Using the native HTML `<audio>` element as the playback engine and single source of truth
- Reading and updating audio state through `play()`, `pause()`, `duration`, `currentTime`, `volume`, `muted`, and `paused`
- Handling media events with `addEventListener`: `loadedmetadata`, `durationchange`, `timeupdate`, `seeking`, `seeked`, `play`, `pause`, `ended`, `error`, and `volumechange`
- Handling rejected `audio.play()` promises and ignoring `AbortError` from rapid track switches
- Synchronizing custom buttons, range inputs, and playlist highlights with real audio state
- Building an interactive seek bar and safely rejecting non-finite or out-of-range times
- Managing a playlist with validated data, safe array indexes, and wrap-around navigation
- Formatting seconds as `M:SS` or `H:MM:SS` and handling unknown durations with a placeholder
- Building DOM nodes with `createElement`, `textContent`, and `DocumentFragment` instead of unsafe `innerHTML`
- Accessible controls with semantic landmarks, labelled range inputs, `aria-current`, `aria-pressed`, `aria-valuetext`, and visible focus styles
- Responsive CSS with Grid, `clamp()`, CSS custom properties, and `prefers-reduced-motion`

## What I learned

The `<audio>` element manages the hard part of playback, so the custom interface should reflect it rather than keep a separate "is playing" flag. Listening for `play` and `pause` events and then checking `audio.paused` keeps the button text, aria-label, and artwork animation in sync with whatever the audio element is actually doing.

The seek bar is a `range` input whose `max` is set from the track's valid duration. While metadata is unavailable, the slider stays disabled and the total time shows `--:--`. When the user seeks, the handler clamps the value between `0` and the duration before assigning `audio.currentTime`; `timeupdate` and `seeked` then refresh the displayed time and slider position safely.

Playlist navigation uses modular arithmetic to stay within bounds, and every track change goes through one `loadTrack()` function that resets the timeline, clears errors, updates the playlist highlight, and optionally starts playback. A small request token prevents a rejected `play()` promise from an old track from overwriting the state of a newer one.

## Credits

Built by [mamtaa-dev](https://github.com/mamtaa-dev) for the Vanilla JS Projects Hub.

Sample audio is provided by [SoundHelix](https://www.soundhelix.com/audio-examples) — *SoundHelix Song 1*, *SoundHelix Song 2*, and *SoundHelix Song 3* by T. Schürger. Per the SoundHelix audio examples page, the tracks may be used freely with credit to SoundHelix and the artist. The audio URLs were checked and responded with HTTP 200 and `audio/mpeg` when this project was added. Artwork is generated with CSS and an inline SVG, so there are no external image files or icon libraries.
