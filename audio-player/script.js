(() => {
  "use strict";

  const RESTART_THRESHOLD_SECONDS = 3;
  const DEFAULT_VOLUME = 0.8;

  // Track metadata lives in one place. SoundHelix examples are free to use
  // with credit to SoundHelix and the artist (T. Schürger).
  const TRACK_SOURCE = [
    {
      title: "SoundHelix Song 1",
      artist: "T. Schürger (SoundHelix)",
      src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
      art: { from: "#f5b942", to: "#c2410c" },
    },
    {
      title: "SoundHelix Song 2",
      artist: "T. Schürger (SoundHelix)",
      src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
      art: { from: "#3dd6c6", to: "#1d4ed8" },
    },
    {
      title: "SoundHelix Song 3",
      artist: "T. Schürger (SoundHelix)",
      src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
      art: { from: "#f472b6", to: "#6d28d9" },
    },
  ];

  function normalizeTrack(track) {
    if (!track || typeof track !== "object") return null;
    if (typeof track.title !== "string" || track.title.trim() === "") return null;
    if (typeof track.src !== "string" || track.src.trim() === "") return null;

    const artist =
      typeof track.artist === "string" && track.artist.trim() !== ""
        ? track.artist.trim()
        : "Unknown artist";

    const art = track.art && typeof track.art === "object" ? track.art : {};
    const from =
      typeof art.from === "string" && art.from.trim() !== "" ? art.from : "#f5b942";
    const to =
      typeof art.to === "string" && art.to.trim() !== "" ? art.to : "#c2410c";

    return {
      title: track.title.trim(),
      artist,
      src: track.src.trim(),
      art: { from, to },
    };
  }

  const playlist = TRACK_SOURCE.map(normalizeTrack).filter(Boolean);

  const dom = {};
  let audio = null;
  let currentTrackIndex = -1;
  let playRequestToken = 0;
  let playlistButtons = [];
  let initialized = false;

  function setText(element, value) {
    if (!element) return;
    if (element.textContent !== value) {
      element.textContent = value;
    }
  }

  function setAttribute(element, name, value) {
    if (!element) return;
    if (element.getAttribute(name) !== value) {
      element.setAttribute(name, value);
    }
  }

  function toggleClass(element, className, force) {
    if (!element) return;
    element.classList.toggle(className, Boolean(force));
  }

  function on(element, eventName, handler) {
    if (!element) return;
    element.addEventListener(eventName, handler);
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";

    const totalSeconds = Math.floor(seconds);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    const paddedSecs = String(secs).padStart(2, "0");

    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, "0")}:${paddedSecs}`;
    }
    return `${minutes}:${paddedSecs}`;
  }

  function formatDuration(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0) return "--:--";
    return formatTime(seconds);
  }

  function getValidDuration() {
    if (!audio) return 0;
    const duration = audio.duration;
    return Number.isFinite(duration) && duration > 0 ? duration : 0;
  }

  function updateRangeFill(input, ratio) {
    if (!input) return;
    const safeRatio = Number.isFinite(ratio)
      ? Math.min(Math.max(ratio, 0), 1)
      : 0;
    input.style.setProperty("--fill", `${(safeRatio * 100).toFixed(2)}%`);
  }

  function setStatus(message, isError = false) {
    setText(dom.playerStatus, message || "");
    toggleClass(dom.playerStatus, "is-error", Boolean(message && isError));
  }

  function updateControlsAvailability() {
    const hasTracks = playlist.length > 0;
    const buttons = [
      dom.playPauseBtn,
      dom.previousBtn,
      dom.nextBtn,
      dom.muteBtn,
    ];
    for (const button of buttons) {
      if (button) button.disabled = !hasTracks;
    }
    if (dom.volumeBar) dom.volumeBar.disabled = !hasTracks;
  }

  function updatePlaylistHighlight() {
    playlistButtons.forEach((button, index) => {
      const isActive = index === currentTrackIndex;
      if (isActive) {
        setAttribute(button, "aria-current", "true");
      } else if (button.hasAttribute("aria-current")) {
        button.removeAttribute("aria-current");
      }

      const track = playlist[index];
      if (!track) return;
      const isPlaying = isActive && audio && !audio.paused && !audio.ended;
      const verb = isPlaying ? "Pause" : "Play";
      setAttribute(button, "aria-label", `${verb} ${track.title} by ${track.artist}`);
    });
  }

  function renderPlaylist() {
    if (!dom.playlist) return;

    dom.playlist.replaceChildren();
    playlistButtons = [];

    if (dom.playlistEmpty) {
      dom.playlistEmpty.hidden = playlist.length > 0;
    }
    setText(
      dom.playlistCount,
      `${playlist.length} ${playlist.length === 1 ? "track" : "tracks"}`,
    );

    if (playlist.length === 0) return;

    const fragment = document.createDocumentFragment();

    playlist.forEach((track, index) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "playlist__item";
      button.dataset.index = String(index);

      const indexEl = document.createElement("span");
      indexEl.className = "playlist__index";
      indexEl.setAttribute("aria-hidden", "true");
      indexEl.textContent = String(index + 1).padStart(2, "0");

      const textWrap = document.createElement("span");
      textWrap.className = "playlist__text";

      const titleEl = document.createElement("span");
      titleEl.className = "playlist__title";
      titleEl.textContent = track.title;

      const artistEl = document.createElement("span");
      artistEl.className = "playlist__artist";
      artistEl.textContent = track.artist;
      textWrap.append(titleEl, artistEl);

      const bars = document.createElement("span");
      bars.className = "playlist__bars";
      bars.setAttribute("aria-hidden", "true");
      for (let barIndex = 0; barIndex < 3; barIndex += 1) {
        const bar = document.createElement("span");
        bar.className = "playlist__bar";
        bars.append(bar);
      }

      button.append(indexEl, textWrap, bars);
      button.addEventListener("click", () => handlePlaylistSelection(index));

      item.append(button);
      fragment.append(item);
      playlistButtons.push(button);
    });

    dom.playlist.append(fragment);
    updatePlaylistHighlight();
  }

  function updateTrackInfo(track) {
    setText(dom.trackTitle, track.title);
    setText(dom.trackArtist, track.artist);

    if (dom.artwork) {
      dom.artwork.style.setProperty("--art-a", track.art.from);
      dom.artwork.style.setProperty("--art-b", track.art.to);
    }
  }

  function syncPlaybackState() {
    if (!audio) return;

    const isPlaying = !audio.paused && !audio.ended;
    toggleClass(dom.player, "is-playing", isPlaying);

    setText(dom.playPauseLabel, isPlaying ? "Pause" : "Play");
    setAttribute(
      dom.playPauseBtn,
      "aria-label",
      isPlaying ? "Pause current track" : "Play current track",
    );

    updatePlaylistHighlight();
  }

  function clearPlaylistErrorState() {
    for (const button of playlistButtons) {
      button.classList.remove("is-error");
    }
  }

  function markActiveTrackError() {
    const button = playlistButtons[currentTrackIndex];
    if (button) button.classList.add("is-error");
  }

  function resetProgressUI() {
    setText(dom.currentTime, "0:00");
    setText(dom.totalDuration, "--:--");

    if (dom.seekBar) {
      dom.seekBar.max = "0";
      dom.seekBar.value = "0";
      dom.seekBar.disabled = true;
      updateRangeFill(dom.seekBar, 0);
      setAttribute(dom.seekBar, "aria-valuetext", "Seek unavailable");
    }
  }

  function updateDurationUI() {
    if (!audio) return;

    const duration = getValidDuration();

    if (duration > 0) {
      if (dom.seekBar) {
        dom.seekBar.disabled = false;
        dom.seekBar.max = String(duration);
      }
      setText(dom.totalDuration, formatDuration(duration));
    } else {
      if (dom.seekBar) {
        dom.seekBar.disabled = true;
        dom.seekBar.max = "0";
        dom.seekBar.value = "0";
        updateRangeFill(dom.seekBar, 0);
        setAttribute(dom.seekBar, "aria-valuetext", "Seek unavailable");
      }
      setText(dom.totalDuration, "--:--");
    }

    updateProgress();
  }

  function updateProgress() {
    if (!audio) return;

    // During an active seek the slider and labels are driven by seekTrack().
    if (audio.seeking) return;

    const duration = getValidDuration();
    const rawTime = audio.currentTime;
    const currentTime =
      Number.isFinite(rawTime) && rawTime > 0 ? rawTime : 0;
    const clampedTime =
      duration > 0 ? Math.min(currentTime, duration) : currentTime;

    setText(dom.currentTime, formatTime(clampedTime));

    if (!dom.seekBar) return;

    if (duration > 0) {
      const safeTime = Math.min(clampedTime, duration);
      dom.seekBar.value = String(safeTime);
      updateRangeFill(dom.seekBar, safeTime / duration);
      setAttribute(
        dom.seekBar,
        "aria-valuetext",
        `${formatTime(safeTime)} of ${formatTime(duration)}`,
      );
    } else {
      dom.seekBar.value = "0";
      updateRangeFill(dom.seekBar, 0);
      setAttribute(dom.seekBar, "aria-valuetext", "Seek unavailable");
    }
  }

  function seekTrack(value) {
    if (!audio) return;

    const duration = getValidDuration();
    const numericValue = Number(value);

    if (duration <= 0 || !Number.isFinite(numericValue)) {
      updateProgress();
      return;
    }

    const clampedValue = Math.min(Math.max(numericValue, 0), duration);

    try {
      audio.currentTime = clampedValue;
    } catch {
      // The media may not be seekable yet; leave the current position alone.
      updateProgress();
      return;
    }

    setText(dom.currentTime, formatTime(clampedValue));

    if (dom.seekBar) {
      dom.seekBar.value = String(clampedValue);
      updateRangeFill(dom.seekBar, clampedValue / duration);
      setAttribute(
        dom.seekBar,
        "aria-valuetext",
        `${formatTime(clampedValue)} of ${formatTime(duration)}`,
      );
    }
  }

  function handleSeeking() {
    if (!audio || !dom.seekBar) return;
    const duration = getValidDuration();
    const current = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;

    if (duration > 0) {
      const clamped = Math.min(Math.max(current, 0), duration);
      updateRangeFill(dom.seekBar, clamped / duration);
    }
  }

  function handleSeeked() {
    updateProgress();
  }

  function updateVolumeUI() {
    if (!audio) return;

    const muted = audio.muted;
    const volume = Number.isFinite(audio.volume)
      ? Math.min(Math.max(audio.volume, 0), 1)
      : 0;
    const displayVolume = muted ? 0 : volume;

    if (dom.volumeBar) {
      dom.volumeBar.value = String(displayVolume);
      updateRangeFill(dom.volumeBar, displayVolume);
      setAttribute(
        dom.volumeBar,
        "aria-valuetext",
        muted ? "Muted" : `${Math.round(volume * 100)}%`,
      );
    }

    toggleClass(dom.muteBtn, "is-muted", muted);
    setAttribute(dom.muteBtn, "aria-pressed", String(muted));
    setAttribute(dom.muteBtn, "aria-label", muted ? "Unmute audio" : "Mute audio");
    setText(dom.muteLabel, muted ? "Unmute" : "Mute");
    setText(dom.volumeValue, muted ? "Muted" : `${Math.round(volume * 100)}%`);
  }

  function handleVolumeInput() {
    if (!audio || !dom.volumeBar) return;

    const value = Number(dom.volumeBar.value);
    if (!Number.isFinite(value)) return;

    const clampedValue = Math.min(Math.max(value, 0), 1);
    if (audio.muted && clampedValue > 0) {
      audio.muted = false;
    }
    audio.volume = clampedValue;
    updateVolumeUI();
  }

  function toggleMute() {
    if (!audio || playlist.length === 0) return;
    audio.muted = !audio.muted;
    updateVolumeUI();
  }

  function handlePlay() {
    setStatus("");
    syncPlaybackState();
  }

  function handlePause() {
    syncPlaybackState();
  }

  function handleEnded() {
    syncPlaybackState();
    playNextTrack({ fromEnded: true });
  }

  function handleAudioError() {
    if (!audio || !audio.error) return;

    const { code } = audio.error;

    // An aborted load usually means a track was switched quickly; ignore it.
    if (code === 1) {
      syncPlaybackState();
      return;
    }

    const reasons = {
      2: "a network error occurred",
      3: "the audio file could not be decoded",
      4: "the audio format or source is not supported",
    };
    const reason = reasons[code] || "the track could not be loaded";
    const track = playlist[currentTrackIndex];

    markActiveTrackError();
    updateDurationUI();
    syncPlaybackState();

    if (track) {
      setStatus(
        `Could not load "${track.title}": ${reason}. Try another track or check your connection.`,
        true,
      );
    } else {
      setStatus(`Playback failed: ${reason}.`, true);
    }
  }

  function handlePlaybackRejection(error, track, token) {
    if (token !== playRequestToken) return;
    if (error && error.name === "AbortError") return;

    syncPlaybackState();

    if (error && error.name === "NotAllowedError") {
      setStatus(
        "Your browser blocked playback. Press Play again to start listening.",
        true,
      );
      return;
    }

    setStatus(
      `Could not play "${track.title}". Check your connection or try another track.`,
      true,
    );
  }

  function playTrack() {
    if (!audio || playlist.length === 0 || !audio.src) return;

    const track = playlist[currentTrackIndex];
    if (!track) return;

    const token = (playRequestToken += 1);
    let playPromise;

    try {
      playPromise = audio.play();
    } catch (error) {
      handlePlaybackRejection(error, track, token);
      return;
    }

    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch((error) => handlePlaybackRejection(error, track, token));
    }
  }

  function pauseTrack() {
    if (!audio) return;
    audio.pause();
    syncPlaybackState();
  }

  function playNextTrack({ fromEnded = false } = {}) {
    if (!audio || playlist.length === 0) return;

    if (fromEnded && currentTrackIndex === playlist.length - 1) {
      loadTrack(0, { autoplay: false });
      setStatus("Playlist finished. Press Play to listen again.");
      return;
    }

    const nextIndex = (currentTrackIndex + 1) % playlist.length;
    loadTrack(nextIndex, { autoplay: true });
  }

  function playPreviousTrack() {
    if (!audio || playlist.length === 0) return;

    const { currentTime } = audio;
    if (Number.isFinite(currentTime) && currentTime > RESTART_THRESHOLD_SECONDS) {
      seekTrack(0);
      return;
    }

    const previousIndex =
      (currentTrackIndex - 1 + playlist.length) % playlist.length;
    loadTrack(previousIndex, { autoplay: true });
  }

  function loadTrack(index, { autoplay = false } = {}) {
    if (!audio || playlist.length === 0) return;

    const requestedIndex = Number.isInteger(index) ? index : 0;
    const safeIndex = Math.min(Math.max(requestedIndex, 0), playlist.length - 1);
    const track = playlist[safeIndex];

    currentTrackIndex = safeIndex;
    playRequestToken += 1;

    clearPlaylistErrorState();
    setStatus("");

    audio.src = track.src;
    audio.load();

    updateTrackInfo(track);
    updatePlaylistHighlight();
    resetProgressUI();
    syncPlaybackState();

    if (autoplay) {
      playTrack();
    }
  }

  function handlePlaylistSelection(index) {
    if (!audio || !playlist[index]) return;

    if (index === currentTrackIndex && !audio.error) {
      if (audio.paused || audio.ended) {
        playTrack();
      } else {
        pauseTrack();
      }
      return;
    }

    loadTrack(index, { autoplay: true });
  }

  function bindAudioEvents() {
    if (!audio) return;

    on(audio, "loadedmetadata", updateDurationUI);
    on(audio, "durationchange", updateDurationUI);
    on(audio, "timeupdate", updateProgress);
    on(audio, "seeking", handleSeeking);
    on(audio, "seeked", handleSeeked);
    on(audio, "play", handlePlay);
    on(audio, "pause", handlePause);
    on(audio, "ended", handleEnded);
    on(audio, "error", handleAudioError);
    on(audio, "volumechange", updateVolumeUI);
  }

  function bindControlEvents() {
    on(dom.playPauseBtn, "click", () => {
      if (!audio || playlist.length === 0) return;
      if (audio.paused || audio.ended) {
        playTrack();
      } else {
        pauseTrack();
      }
    });

    on(dom.previousBtn, "click", playPreviousTrack);
    on(dom.nextBtn, "click", () => playNextTrack());
    on(dom.muteBtn, "click", toggleMute);

    on(dom.seekBar, "input", () => {
      if (!dom.seekBar) return;
      seekTrack(dom.seekBar.value);
    });

    on(dom.volumeBar, "input", handleVolumeInput);
  }

  function initAudioPlayer() {
    if (initialized) return;
    initialized = true;

    dom.audio = document.getElementById("audio");
    dom.player = document.getElementById("player");
    dom.artwork = document.getElementById("artwork");
    dom.trackTitle = document.getElementById("trackTitle");
    dom.trackArtist = document.getElementById("trackArtist");
    dom.seekBar = document.getElementById("seekBar");
    dom.currentTime = document.getElementById("currentTime");
    dom.totalDuration = document.getElementById("totalDuration");
    dom.playPauseBtn = document.getElementById("playPauseBtn");
    dom.playPauseLabel = document.getElementById("playPauseLabel");
    dom.previousBtn = document.getElementById("previousBtn");
    dom.nextBtn = document.getElementById("nextBtn");
    dom.muteBtn = document.getElementById("muteBtn");
    dom.muteLabel = document.getElementById("muteLabel");
    dom.volumeBar = document.getElementById("volumeBar");
    dom.volumeValue = document.getElementById("volumeValue");
    dom.playerStatus = document.getElementById("playerStatus");
    dom.playlist = document.getElementById("playlist");
    dom.playlistEmpty = document.getElementById("playlistEmpty");
    dom.playlistCount = document.getElementById("playlistCount");

    if (!dom.audio || !dom.playlist) return;

    audio = dom.audio;

    renderPlaylist();
    bindAudioEvents();
    bindControlEvents();
    updateControlsAvailability();

    const initialVolume = dom.volumeBar
      ? Number(dom.volumeBar.value)
      : DEFAULT_VOLUME;
    audio.volume = Number.isFinite(initialVolume)
      ? Math.min(Math.max(initialVolume, 0), 1)
      : DEFAULT_VOLUME;

    updateVolumeUI();

    if (playlist.length > 0) {
      loadTrack(0, { autoplay: false });
    } else {
      resetProgressUI();
      syncPlaybackState();
      setStatus("No playable tracks are available.");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAudioPlayer);
  } else {
    initAudioPlayer();
  }
})();
