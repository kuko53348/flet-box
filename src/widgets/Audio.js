/**
 * @file Audio.js
 * @description A thin wrapper around the native `<audio>` element that adds
 * reliable duration detection (with an AudioContext fallback for formats where
 * the browser cannot report duration from metadata alone), progress callbacks,
 * and a clean imperative API for controlling playback.
 */

import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";

/**
 * Creates an Audio widget — an `<audio>` element enriched with helper methods
 * and reliable duration detection.
 *
 * Duration detection works in three stages:
 * 1. Read directly from `audio.duration` on `loadedmetadata` / `canplay`.
 * 2. Poll every 200 ms for up to two seconds if the element still reports NaN or Infinity.
 * 3. Fetch the file as an ArrayBuffer and decode it with AudioContext as a last resort.
 *
 * @param {Object} props - Configuration for the audio widget.
 * @param {string} props.src - URL of the audio file to load.
 * @param {boolean} [props.autoplay=false] - Whether playback starts automatically on load.
 * @param {boolean} [props.controls=true] - Whether to render the browser's native playback controls. Defaults to true so a bare `Audio({src})` shows a player instead of an invisible element.
 * @param {boolean} [props.loop=false] - Whether playback restarts automatically when the track ends.
 * @param {boolean} [props.muted=false] - Whether the audio starts muted.
 * @param {number} [props.volume=1] - Initial volume level (0.0–1.0).
 * @param {Function} [props.onPlay] - Fired when playback begins.
 * @param {Function} [props.onPause] - Fired when playback is paused.
 * @param {Function} [props.onEnd] - Fired when the track finishes.
 * @param {Function} [props.onTimeUpdate] - Fired on each timeupdate event. Receives `(currentTime, duration, percentPlayed)`.
 * @param {Function} [props.onProgress] - Fired on each timeupdate event with only the percent value.
 * @param {Function} [props.onLoad] - Fired once when the duration is successfully resolved. Receives `(duration)`.
 * @param {Function} [props.onError] - Fired when the source fails to load. Receives the native error Event.
 * @param {string} [props.mediaTitle] - Lock-screen/notification title (Media Session metadata).
 * @param {string} [props.mediaArtist] - Lock-screen/notification artist.
 * @param {string} [props.mediaAlbum] - Lock-screen/notification album.
 * @param {string} [props.mediaArtwork] - Lock-screen/notification artwork URL.
 * @param {Function} [props.onPreviousTrack] - System previous-track action (lock screen / headset).
 * @param {Function} [props.onNextTrack] - System next-track action (lock screen / headset).
 * @param {Function} [props.ref] - Callback that receives the `<audio>` element after creation.
 * @returns {HTMLAudioElement} The audio element, extended with playback control methods.
 */
export const Audio = (props = {}) => {
  const {
    src,
    autoplay = false,
    controls = true,
    loop = false,
    muted = false,
    volume = 1,
    onPlay,
    onPause,
    onEnd,
    onTimeUpdate,
    onProgress,
    onLoad,
    onError,
    mediaTitle,
    mediaArtist,
    mediaAlbum,
    mediaArtwork,
    onPreviousTrack,
    onNextTrack,
    ref,
    ...rest
  } = props;

  const audio = WidgetFactory({
    tag: "audio",
    widgetName: "Audio",
    src: src,
    ...rest,
  });

  // Audio attributes are element properties, not CSS attributes — set them directly
  audio.controls = Boolean(controls);
  audio.loop = Boolean(loop);
  audio.muted = Boolean(muted);
  audio.autoplay = Boolean(autoplay);
  audio.preload = "metadata";
  audio.volume = typeof volume === "number" ? volume : 1;

  // Keep native play/pause bound before we might override them
  const nativePlay = audio.play.bind(audio);
  const nativePause = audio.pause.bind(audio);

  let currentTime = 0;
  let duration = 0;
  let durationPoll = null;
  let currentSrc = src;
  let audioContextFallbackAttempted = false;
  // Media Session state (lock screen / notification controls). The handlers
  // for play/pause/seek are wired once; previous/next stay app-owned.
  let media = { title: mediaTitle, artist: mediaArtist, album: mediaAlbum, artwork: mediaArtwork };
  let previousTrackHandler = onPreviousTrack;
  let nextTrackHandler = onNextTrack;
  let mediaSessionWired = false;
  let nativeMediaWired = false;
  let lastNativeStateSecond = -1;
  // Set on unmount so deferred work (the duration fallback, in-flight fetches)
  // never touches a discarded widget.
  let disposed = false;

  /**
   * Recalculates the current playback position and fires the progress callbacks.
   * Called on every `timeupdate` event from the element.
   */
  const updateTime = () => {
    currentTime = audio.currentTime || 0;
    const percent = duration ? (currentTime / duration) * 100 : 0;
    if (onTimeUpdate) onTimeUpdate(currentTime, duration, percent);
    if (onProgress) onProgress(percent);
    if (duration > 0 && typeof navigator !== "undefined" && "mediaSession" in navigator) {
      try {
        navigator.mediaSession.setPositionState({ duration, position: Math.min(currentTime, duration), playbackRate: audio.playbackRate || 1 });
      } catch (_) {}
    }
    const wholeSecond = Math.floor(currentTime);
    if (wholeSecond !== lastNativeStateSecond) {
      lastNativeStateSecond = wholeSecond;
      pushNativePlaybackState(audio.paused ? "paused" : "playing");
    }
  };

  /**
   * Stores the resolved duration and fires `onLoad` exactly once.
   * Clears any active polling interval once the duration is known.
   *
   * @param {number} dur - The resolved audio duration in seconds.
   */
  const setDuration = (dur) => {
    if (dur > 0 && duration === 0) {
      duration = dur;
      // The native session needs the duration in its metadata (lock-screen
      // times/seek bar); publish again now that it is known.
      try { syncMediaSession(); } catch (_) {}
      if (onLoad) onLoad(duration);
      if (durationPoll) clearInterval(durationPoll);
      durationPoll = null;
    }
  };

  /**
   * Attempts to read the duration directly from the audio element.
   *
   * @returns {boolean} `true` if a valid finite duration was obtained.
   */
  const tryGetDurationFromAudio = () => {
    const d = audio.duration;
    if (d && d !== Infinity && d > 0) {
      setDuration(d);
      return true;
    }
    return false;
  };

  /**
   * Starts a polling interval that retries duration detection every 200 ms.
   * Useful for formats (e.g. MP3 with VBR) where the browser reports duration
   * later than `loadedmetadata`.
   */
  const pollDuration = () => {
    if (durationPoll) return;
    let ticks = 0;
    durationPoll = setInterval(() => {
      ticks += 1;
      // Bounded like the fallback timer: ~2s of polling, then it stops
      // instead of running for the element's whole lifetime on a source
      // whose duration never resolves.
      if (tryGetDurationFromAudio() || ticks >= 10) {
        clearInterval(durationPoll);
        durationPoll = null;
      }
    }, 200);
  };

  /**
   * Last-resort fallback: fetches the audio file as a binary buffer, decodes
   * it with the Web Audio API, and extracts the duration from the resulting
   * AudioBuffer. Only attempted once per instance.
   *
   * This is necessary for some file formats where the browser's media pipeline
   * cannot determine duration without fully downloading the file.
   */
  const fallbackGetDuration = async() => {
    if (audioContextFallbackAttempted || disposed) return;
    audioContextFallbackAttempted = true;

    try {
      const response = await fetch(currentSrc);
      const arrayBuffer = await response.arrayBuffer();
      if (disposed) return;
      const audioContext = new (
        window.AudioContext || window.webkitAudioContext
      )();
      // `close()` must run even when decoding fails: AudioContexts are a capped
      // resource (~6 per page in Chromium) and leaking them makes every later
      // context fail to start, which breaks the fallback for good.
      try {
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        setDuration(audioBuffer.duration);
      } finally {
        audioContext.close();
      }
    } catch (err) {
      console.warn("[Audio] Fallback duration fetch failed:", err);
    }
  };

  // Lock-screen / notification controls via the Media Session API: metadata
  // (title/artist/artwork) plus the system transport actions. Play/pause/seek
  // drive this element directly (its events still fire the app callbacks);
  // previous/next are the app's, because only it owns the queue.
  // Native fallback: some Android WebViews ship without the JS MediaSession
  // API at all (measured: neither navigator.mediaSession nor MediaMetadata
  // exists), so the lock-screen widget needs the platform service behind
  // the MediaSession Capacitor plugin (flet-box native media-session).
  // Used only when the JS API is absent — never both at once.
  const nativeMediaSession = () =>
    typeof globalThis !== "undefined" ? globalThis.Capacitor?.Plugins?.MediaSession ?? null : null;

  const hasJsMediaSession = () => typeof navigator !== "undefined" && "mediaSession" in navigator;

  const pushNativePlaybackState = (stateName) => {
    if (hasJsMediaSession()) return;
    const plugin = nativeMediaSession();
    if (!plugin) return;
    try {
      plugin.setState?. ({
        state: stateName,
        positionMs: Math.round((audio.currentTime || 0) * 1000),
        durationMs: Math.round((duration || 0) * 1000),
      });
    } catch (_) {}
  };

  const syncNativeMediaSession = () => {
    const plugin = nativeMediaSession();
    if (!plugin) return;
    try {
      plugin.setMetadata?. ({
        title: media.title || "",
        artist: media.artist || "",
        album: media.album || "",
        artworkUrl: media.artwork || "",
        durationMs: Math.round((duration || 0) * 1000),
      });
      if (!nativeMediaWired) {
        nativeMediaWired = true;
        plugin.ensurePermission?. ()?.catch?. (() => {});
        plugin.addListener?. ("mediaAction", (event) => {
          if (!event) return;
          if (event.action === "play") nativePlay().catch (() => {});
          else if (event.action === "pause") nativePause();
          else if (event.action === "next") nextTrackHandler?. ();
          else if (event.action === "previous") previousTrackHandler?. ();
          else if (event.action === "seek" && typeof event.positionMs === "number") audio.currentTime = event.positionMs / 1000;
        });
      }
    } catch (_) {}
  };

  const syncMediaSession = () => {
    if (!hasJsMediaSession()) {
      syncNativeMediaSession();
      return;
    }
    try {
      if (media.title || media.artist || media.artwork) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: media.title || "",
          artist: media.artist || "",
          album: media.album || "",
          artwork: media.artwork ? [{ src: media.artwork, sizes: "512x512", type: "image/png" }] : [],
        });
      }
      if (!mediaSessionWired) {
        mediaSessionWired = true;
        navigator.mediaSession.setActionHandler("play", () => { nativePlay().catch (() => {}); });
        navigator.mediaSession.setActionHandler("pause", () => { nativePause(); });
        navigator.mediaSession.setActionHandler("seekto", (details) => {
          if (details && typeof details.seekTime === "number") audio.currentTime = details.seekTime;
        });
        navigator.mediaSession.setActionHandler("seekbackward", (details) => {
          audio.currentTime = Math.max(0, audio.currentTime - (details?.seekOffset || 10));
        });
        navigator.mediaSession.setActionHandler("seekforward", (details) => {
          audio.currentTime = audio.currentTime + (details?.seekOffset || 10);
        });
      }
      navigator.mediaSession.setActionHandler("previoustrack", previousTrackHandler ? () => previousTrackHandler() : null);
      navigator.mediaSession.setActionHandler("nexttrack", nextTrackHandler ? () => nextTrackHandler() : null);
    } catch (_) {}
  };
  syncMediaSession();

  // Wire up native audio element events
  audio.addEventListener("loadedmetadata", () => {
    if (!tryGetDurationFromAudio()) pollDuration();
  });
  audio.addEventListener("durationchange", () => tryGetDurationFromAudio());
  audio.addEventListener("canplay", () => {
    if (!tryGetDurationFromAudio()) pollDuration();
  });
  audio.addEventListener("timeupdate", updateTime);
  audio.addEventListener("play", () => {
    if (hasJsMediaSession()) {
      try { navigator.mediaSession.playbackState = "playing"; } catch (_) {}
    } else {
      pushNativePlaybackState("playing");
    }
    if (onPlay) onPlay();
  });
  audio.addEventListener("pause", () => {
    if (hasJsMediaSession()) {
      try { navigator.mediaSession.playbackState = "paused"; } catch (_) {}
    } else {
      pushNativePlaybackState("paused");
    }
    if (onPause) onPause();
  });
  audio.addEventListener("ended", () => {
    if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
      try { navigator.mediaSession.playbackState = "none"; } catch (_) {}
    }
    if (onEnd) onEnd();
  });
  audio.addEventListener("error", (e) => {
    if (onError) onError(e);
    else console.warn("[Audio] Error:", e);
  });

  // Kick off duration detection immediately; if unavailable after 2 s, use fetch fallback
  let fallbackTimer = null;
  if (!tryGetDurationFromAudio()) {
    pollDuration();
    fallbackTimer = setTimeout(() => {
      fallbackTimer = null;
      if (!duration) fallbackGetDuration();
    }, 2000);
  }

  // Live source/media props: swapping `src` restarts duration detection for
  // the new track instead of keeping the old track's duration and callbacks.
  composeUpdate(audio, ["src", "volume", "controls", "loop", "muted", "autoplay", "mediaTitle", "mediaArtist", "mediaAlbum", "mediaArtwork", "onPreviousTrack", "onNextTrack"], (next) => {
    if (next.mediaTitle !== undefined || next.mediaArtist !== undefined || next.mediaAlbum !== undefined || next.mediaArtwork !== undefined || next.onPreviousTrack !== undefined || next.onNextTrack !== undefined) {
      if (next.mediaTitle !== undefined) media.title = next.mediaTitle;
      if (next.mediaArtist !== undefined) media.artist = next.mediaArtist;
      if (next.mediaAlbum !== undefined) media.album = next.mediaAlbum;
      if (next.mediaArtwork !== undefined) media.artwork = next.mediaArtwork;
      if (next.onPreviousTrack !== undefined) previousTrackHandler = next.onPreviousTrack;
      if (next.onNextTrack !== undefined) nextTrackHandler = next.onNextTrack;
      syncMediaSession();
    }
    if (next.src !== undefined && next.src !== currentSrc) {
      currentSrc = next.src;
      audio.src = next.src;
      duration = 0;
      currentTime = 0;
      audioContextFallbackAttempted = false;
      if (durationPoll) {
        clearInterval(durationPoll);
        durationPoll = null;
      }
      if (!tryGetDurationFromAudio()) {
        pollDuration();
        if (fallbackTimer) clearTimeout(fallbackTimer);
        fallbackTimer = setTimeout(() => {
          fallbackTimer = null;
          if (!duration) fallbackGetDuration();
        }, 2000);
      }
    }
    if (next.volume !== undefined) {
      audio.volume = Math.min(1, Math.max(0, Number(next.volume) || 0));
    }
    if (next.controls !== undefined) audio.controls = Boolean(next.controls);
    if (next.loop !== undefined) audio.loop = Boolean(next.loop);
    if (next.muted !== undefined) audio.muted = Boolean(next.muted);
    if (next.autoplay !== undefined) audio.autoplay = Boolean(next.autoplay);
  });

  // Release everything the widget owns on unmount. The 2 s fallback timer was
  // never stored, so after teardown it still fetched the whole file and spun up
  // an AudioContext (and called onLoad) for a widget that no longer exists — and
  // a tree rebuild does that on every state change.
  audio.onUnmount(() => {
    disposed = true;
    if (mediaSessionWired && typeof navigator !== "undefined" && "mediaSession" in navigator) {
      try {
        for (const action of ["play", "pause", "seekto", "seekbackward", "seekforward", "previoustrack", "nexttrack"]) {
          navigator.mediaSession.setActionHandler(action, null);
        }
        navigator.mediaSession.playbackState = "none";
        navigator.mediaSession.metadata = null;
      } catch (_) {}
      mediaSessionWired = false;
    }
    if (durationPoll) {
      clearInterval(durationPoll);
      durationPoll = null;
    }
    if (fallbackTimer) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    // The native service is deliberately NOT stopped here: route rebuilds
    // unmount/remount this element constantly, and the session must survive
    // navigation (a paused track still owns its lock-screen widget). The
    // service ends with the process; the JS MediaSession handlers above are
    // the ones that must be released.
    nativeMediaWired = false;
  });

  // ========== PUBLIC PLAYBACK API ==========

  /**
   * Starts playback. Silently swallows the NotAllowedError thrown by browsers
   * that require a user gesture before audio can play.
   * @returns {HTMLAudioElement} The audio element (for chaining).
   */
  audio.playAudio = () => {
    nativePlay().catch ((e) => console.warn(e));
    return audio;
  };

  /**
   * Pauses playback.
   * @returns {HTMLAudioElement} The audio element (for chaining).
   */
  audio.pauseAudio = () => {
    nativePause();
    return audio;
  };

  /**
   * Stops playback and resets the playhead to the beginning.
   * @returns {HTMLAudioElement} The audio element (for chaining).
   */
  audio.stop = () => {
    nativePause();
    audio.currentTime = 0;
    updateTime();
    return audio;
  };

  /**
   * Seeks to an absolute position in seconds.
   * Silently ignores out-of-range values.
   *
   * @param {number} seconds - Target time in seconds.
   * @returns {HTMLAudioElement} The audio element (for chaining).
   */
  audio.seekTo = (seconds) => {
    if (seconds >= 0 && seconds <= (duration || audio.duration)) {
      audio.currentTime = seconds;
      updateTime();
    }
    return audio;
  };

  /**
   * Seeks to a percentage of the total duration (0–100).
   *
   * @param {number} percent - Target position as a percentage.
   * @returns {HTMLAudioElement} The audio element (for chaining).
   */
  audio.seekToPercent = (percent) => {
    const total = duration || audio.duration;
    if (total) audio.seekTo((percent / 100) * total);
    return audio;
  };

  /** @returns {number} The current playback position in seconds. */
  audio.getCurrentTime = () => currentTime;

  /** @returns {number} The total track duration in seconds, or 0 if not yet known. */
  audio.getDuration = () => duration || audio.duration || 0;

  /** @returns {number} The current playback position as a percentage (0–100). */
  audio.getProgressPercent = () => {
    const total = duration || audio.duration;
    return total ? (currentTime / total) * 100 : 0;
  };

  /**
   * Increases volume by `step` (clamped to 1.0).
   * @param {number} [step=0.1] - Volume increment.
   * @returns {HTMLAudioElement} The audio element (for chaining).
   */
  audio.volumeUp = (step = 0.1) => {
    audio.volume = Math.min(1, audio.volume + step);
    return audio;
  };

  /**
   * Decreases volume by `step` (clamped to 0.0).
   * @param {number} [step=0.1] - Volume decrement.
   * @returns {HTMLAudioElement} The audio element (for chaining).
   */
  audio.volumeDown = (step = 0.1) => {
    audio.volume = Math.max(0, audio.volume - step);
    return audio;
  };

  /**
   * Mutes the audio element without changing the volume setting.
   * @returns {HTMLAudioElement} The audio element (for chaining).
   */
  audio.muteAudio = () => {
    audio.muted = true;
    return audio;
  };

  /**
   * Unmutes the audio element.
   * @returns {HTMLAudioElement} The audio element (for chaining).
   */
  audio.unmuteAudio = () => {
    audio.muted = false;
    return audio;
  };

  /** @returns {boolean} `true` if the audio is currently playing. */
  audio.isPlaying = () => !audio.paused;

  // Expose the element via ref callback if provided
  if (ref && typeof ref === "function") ref(audio);

  return audio;
};

export default Audio;
