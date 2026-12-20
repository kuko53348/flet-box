/**
 * @file Video.js
 * @description `<video>` wrapper for media files. A YouTube `src` (watch,
 * short, embed, live or shorts URL) renders as a privacy-enhanced iframe
 * embed instead: a watch page cannot play inside a native `<video>`.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";

const YOUTUBE_RE =
  /(?:youtube(?:-nocookie)?\.com\/(?:watch\?[^#]*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})/;

const youtubeId = (url) => {
  if (typeof url !== "string") return null;
  const match = url.match(YOUTUBE_RE);
  return match ? match[1] : null;
};

const youtubeEmbedUrl = (id, { autoplay, controls, loop, muted }) => {
  const parts = ["rel=0"];
  if (autoplay) parts.push("autoplay=1");
  if (controls === false) parts.push("controls=0");
  if (muted) parts.push("mute=1");
  if (loop) parts.push("loop=1", `playlist=${id}`);
  return `https://www.youtube-nocookie.com/embed/${id}?${parts.join("&")}`;
};

export const Video = (props = {}) => {
  const {
    src,
    width = "100%",
    height = "auto",
    autoplay = false,
    controls = true,
    loop = false,
    muted = false,
    poster,
    // The accessible name of an embed. One per video: three embeds all called
    // "Video" are three identical frames to a screen reader.
    title = "Video",
    captions,
    ref,
    ...rest
  } = props;

  // Playback options stay live so update({src}) can rebuild the embed URL
  // — or swap the element kind — with the current settings.
  const live = { autoplay, controls, loop, muted, poster };
  // A string is one track, an object or a list carries language and label.
  const captionTracks = (Array.isArray(captions) ? captions : captions ? [captions] : [])
    .map((entry) => (typeof entry === "string" ? { src: entry } : entry || null))
    .filter((entry) => entry && entry.src);

  const embedId = youtubeId(src);
  let widget = WidgetFactory({
    tag: embedId ? "iframe" : "video",
    widgetName: "Video",
    src: embedId ? youtubeEmbedUrl(embedId, live) : src,
    width: width,
    height: height,
    // Same flex min-content floor as Image: a media element cannot shrink
    // below its intrinsic size as a flex item unless min-width allows it.
    minWidth: 0,
    ...rest,
  });

  if (embedId) {
    widget.setAttribute("frameborder", "0");
    widget.setAttribute("allowfullscreen", "");
    widget.setAttribute(
      "allow",
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
    );
    widget.setAttribute("title", String(title));
    // An iframe has no intrinsic height; keep YouTube's 16:9 box unless
    // the caller sized it (height or an explicit aspectRatio).
    if (height === "auto" && rest.aspectRatio === undefined) {
      widget.style.aspectRatio = "16 / 9";
    }
  } else {
    // Media attributes are element properties, not CSS — apply them directly.
    widget.controls = Boolean(controls);
    widget.loop = Boolean(loop);
    widget.muted = Boolean(muted);
    widget.autoplay = Boolean(autoplay);
    if (poster) widget.poster = poster;
    // Captions are tracks of the video element; an embed keeps its own.
    captionTracks.forEach((entry, index) => {
      const track = WidgetFactory({ tag: "track" });
      track.setAttribute("kind", "captions");
      track.setAttribute("src", entry.src);
      if (entry.lang) track.setAttribute("srclang", entry.lang);
      if (entry.label) track.setAttribute("label", entry.label);
      // One track is the default unless told otherwise; with several, only the
      // one flagged (or the first) turns itself on.
      if (entry.default === true || (entry.default !== false && index === 0)) {
        track.setAttribute("default", "");
      }
      widget.appendChild(track);
    });
  }

  const swapTo = (nextSrc) => {
    const fresh = Video({
      ...rest,
      src: nextSrc,
      width: width,
      height: height,
      autoplay: live.autoplay,
      controls: live.controls,
      loop: live.loop,
      muted: live.muted,
      poster: live.poster,
      captions,
    });
    const parent = widget.parentNode;
    const previous = widget;
    widget = fresh;
    if (parent) parent.replaceChild(fresh, previous);
  };

  // Media attributes are element properties, not CSS. The factory has no
  // `loop` case in applySpecial, so update({loop}) was a silent no-op.
  // These are owned here instead; a src that crosses the file/YouTube
  // boundary swaps the element kind in place.
  composeUpdate(
    widget,
    ["loop", "controls", "muted", "poster", "autoplay", "src"],
    (next) => {
      if (next.loop !== undefined) live.loop = next.loop;
      if (next.controls !== undefined) live.controls = next.controls;
      if (next.muted !== undefined) live.muted = next.muted;
      if (next.autoplay !== undefined) live.autoplay = next.autoplay;
      if (next.poster !== undefined) live.poster = next.poster;

      if (next.src !== undefined && next.src) {
        const nextId = youtubeId(next.src);
        const isEmbed = widget.tagName === "IFRAME";
        if (Boolean(nextId) !== isEmbed) {
          swapTo(next.src);
          return;
        }
        widget.src = isEmbed
          ? youtubeEmbedUrl(nextId, live)
          : (next.src ?? "");
        return;
      }
      if (next.src !== undefined) widget.src = next.src ?? "";

      if (widget.tagName === "IFRAME") {
        const id = youtubeId(widget.src);
        if (id) widget.src = youtubeEmbedUrl(id, live);
      } else {
        if (next.loop !== undefined) widget.loop = Boolean(next.loop);
        if (next.controls !== undefined)
          widget.controls = Boolean(next.controls);
        if (next.muted !== undefined) widget.muted = Boolean(next.muted);
        if (next.autoplay !== undefined)
          widget.autoplay = Boolean(next.autoplay);
        if (next.poster !== undefined) widget.poster = next.poster ?? "";
      }
    },
  );

  // Playback helpers. On the YouTube embed there is no native playback
  // surface to drive, so they degrade to no-ops instead of throwing.
  widget.playVideo = () => {
    if (typeof widget.play === "function") {
      widget.play().catch ((error) => console.warn("Video play failed:", error));
    }
    return widget;
  };

  widget.pauseVideo = () => {
    if (typeof widget.pause === "function") widget.pause();
    return widget;
  };

  widget.stop = () => {
    widget.pauseVideo();
    if ("currentTime" in widget) widget.currentTime = 0;
    return widget;
  };

  widget.restart = () => {
    if ("currentTime" in widget) widget.currentTime = 0;
    widget.playVideo();
    return widget;
  };

  widget.volumeUp = (step = 0.1) => {
    if (typeof widget.volume === "number") {
      widget.volume = Math.min(1, widget.volume + step);
    }
    return widget;
  };

  widget.volumeDown = (step = 0.1) => {
    if (typeof widget.volume === "number") {
      widget.volume = Math.max(0, widget.volume - step);
    }
    return widget;
  };

  widget.muteVideo = () => {
    widget.muted = true;
    return widget;
  };

  widget.unmuteVideo = () => {
    widget.muted = false;
    return widget;
  };

  // Call the ref after adding the methods
  if (ref && typeof ref === "function") {
    ref(widget);
  }

  return widget;
};

export default Video;
