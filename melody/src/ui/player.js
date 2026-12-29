const API_URL = "https://www.youtube.com/iframe_api";
const SLOW_START_MS = 8000;
const POLL_MS = 40;
const PLAYING = 1;
function loadApi() {
  return new Promise((resolve, reject) => {
    if (window.YT?.Player) {
      resolve(window.YT);
      return;
    }
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    const script = document.createElement("script");
    script.src = API_URL;
    script.onerror = () => reject(new Error("YouTube API did not load"));
    document.head.append(script);
  });
}
/**
 * Plays the opening seconds of a YouTube video. The clip is measured on the
 * video's own clock, so buffering or an advert never eats into the 5 seconds.
 * @param {HTMLElement} mount element that YouTube replaces with its iframe
 */
export function createPlayer(mount) {
  let token = 0;
  let poll = 0;
  let onError = () => {};
  let loadedId = null;
  const ready = loadApi().then((YT) => new Promise((resolve) => {
    const player = new YT.Player(mount, {
      width: "100%",
      height: "100%",
      playerVars: { playsinline: 1, rel: 0, iv_load_policy: 3, origin: window.location.origin },
      events: {
        onReady: () => resolve(player),
        onError: () => onError(),
      },
    });
  }));
  ready.catch(() => {});
  function cancel() {
    token += 1;
    clearInterval(poll);
    onError = () => {};
    return token;
  }
  async function begin(song, handleError) {
    const mine = cancel();
    let player;
    try {
      player = await ready;
    } catch {
      if (mine === token) handleError();
      return null;
    }
    if (mine !== token) return null;
    onError = () => {
      cancel();
      loadedId = null;
      handleError();
    };
    const startAt = song.startAt ?? 0;
    if (loadedId === song.youtubeId) {
      player.seekTo(startAt, true);
      player.playVideo();
    } else {
      loadedId = song.youtubeId;
      player.loadVideoById(song.youtubeId, startAt);
    }
    return player;
  }
  return {
    /** Plays `seconds` of the song, then pauses. */
    async playClip(song, seconds, { onProgress, onEnd, onSlow, onError: handleError }) {
      const player = await begin(song, handleError);
      if (!player) return;
      const startAt = song.startAt ?? 0;
      const requestedAt = performance.now();
      let started = false;
      let slow = false;
      poll = setInterval(() => {
        const elapsed = player.getCurrentTime() - startAt;
        if (!started) {
          // After a replay the player can briefly report the old position.
          if (player.getPlayerState() === PLAYING && elapsed > 0 && elapsed < seconds / 2) started = true;
          else if (!slow && performance.now() - requestedAt > SLOW_START_MS) {
            slow = true;
            onSlow();
          }
          if (!started) return;
        }
        onProgress(Math.min(Math.max(elapsed, 0), seconds));
        if (elapsed >= seconds) {
          clearInterval(poll);
          player.pauseVideo();
          onEnd();
        }
      }, POLL_MS);
    },
    /** Plays the song from the start without a limit. */
    async playFull(song, handleError) {
      await begin(song, handleError);
    },
    stop() {
      const mine = cancel();
      ready.then((player) => {
        if (mine === token) player.pauseVideo();
      }, () => {});
    },
  };
}
