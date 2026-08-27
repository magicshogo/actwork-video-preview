(() => {
  "use strict";

  const formatTime = seconds => {
    if (!Number.isFinite(seconds)) return "0:00";
    const total = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = String(total % 60).padStart(2, "0");
    return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${secs}` : `${minutes}:${secs}`;
  };

  document.querySelectorAll("[data-video-player]").forEach(player => {
    const video = player.querySelector("video");
    const progress = player.querySelector('[data-control="progress"]');
    const currentTime = player.querySelector('[data-control="current-time"]');
    const duration = player.querySelector('[data-control="duration"]');
    const speed = player.querySelector('[data-control="speed"]');
    const volume = player.querySelector('[data-control="volume"]');
    const captionButton = player.querySelector('[data-action="captions"]');
    const muteButton = player.querySelector('[data-action="mute"]');
    const chapterButtons = [...document.querySelectorAll("[data-video-chapter]")];
    if (!video || !progress) return;

    video.removeAttribute("controls");
    player.classList.add("is-ready");

    const storedRate = Number(window.localStorage?.getItem("act-work-video-rate"));
    if ([0.75, 1, 1.25, 1.5, 1.75, 2].includes(storedRate)) {
      video.playbackRate = storedRate;
      if (speed) speed.value = String(storedRate);
    }

    const updatePlayState = () => {
      const isPlaying = !video.paused && !video.ended;
      player.classList.toggle("is-playing", isPlaying);
      player.querySelectorAll('[data-action="toggle"]').forEach(button => {
        button.setAttribute("aria-label", isPlaying ? "一時停止" : "再生");
      });
    };

    const updateTime = () => {
      const max = Number.isFinite(video.duration) ? video.duration : 0;
      progress.max = String(max || 100);
      progress.value = String(video.currentTime || 0);
      progress.style.setProperty("--video-progress", `${max ? (video.currentTime / max) * 100 : 0}%`);
      if (currentTime) currentTime.textContent = formatTime(video.currentTime);
      if (duration && max) duration.textContent = formatTime(max);
      progress.setAttribute("aria-valuetext", `${formatTime(video.currentTime)} / ${formatTime(max)}`);

      if (chapterButtons.length) {
        const activeChapter = chapterButtons.reduce((active, button) => {
          return Number(button.dataset.videoSeek || 0) <= video.currentTime ? button : active;
        }, chapterButtons[0]);
        chapterButtons.forEach(button => {
          const isActive = button === activeChapter;
          button.classList.toggle("is-active", isActive);
          if (isActive) button.setAttribute("aria-current", "true");
          else button.removeAttribute("aria-current");
        });
      }
    };

    const togglePlay = () => {
      if (video.paused || video.ended) video.play().catch(() => {});
      else video.pause();
    };

    const toggleCaptions = () => {
      const track = video.textTracks && video.textTracks[0];
      if (!track) return;
      const show = track.mode !== "showing";
      track.mode = show ? "showing" : "disabled";
      captionButton?.setAttribute("aria-pressed", String(show));
    };

    const toggleFullscreen = () => {
      if (document.fullscreenElement) document.exitFullscreen?.();
      else player.requestFullscreen?.();
    };

    player.addEventListener("click", event => {
      const button = event.target.closest("[data-action]");
      if (!button) return;
      const action = button.dataset.action;
      if (action === "toggle") togglePlay();
      if (action === "skip") {
        const next = video.currentTime + Number(button.dataset.seconds || 0);
        video.currentTime = Math.max(0, Math.min(video.duration || next, next));
      }
      if (action === "captions") toggleCaptions();
      if (action === "mute") {
        video.muted = !video.muted;
        muteButton.textContent = video.muted ? "消音中" : "音声";
        muteButton.setAttribute("aria-label", video.muted ? "音声をオン" : "音声をミュート");
      }
      if (action === "fullscreen") toggleFullscreen();
    });

    progress.addEventListener("input", () => {
      video.currentTime = Number(progress.value);
      updateTime();
    });

    speed?.addEventListener("change", () => {
      const rate = Number(speed.value);
      video.playbackRate = rate;
      try { window.localStorage?.setItem("act-work-video-rate", String(rate)); } catch (error) {}
    });

    volume?.addEventListener("input", () => {
      video.volume = Number(volume.value);
      video.muted = video.volume === 0;
      if (muteButton) muteButton.textContent = video.muted ? "消音中" : "音声";
    });

    video.addEventListener("loadedmetadata", updateTime);
    video.addEventListener("durationchange", updateTime);
    video.addEventListener("timeupdate", updateTime);
    video.addEventListener("play", updatePlayState);
    video.addEventListener("pause", updatePlayState);
    video.addEventListener("ended", updatePlayState);
    video.addEventListener("click", togglePlay);

    player.addEventListener("keydown", event => {
      if (["INPUT", "SELECT", "BUTTON"].includes(event.target.tagName)) return;
      if (event.key === " " || event.key.toLowerCase() === "k") {
        event.preventDefault();
        togglePlay();
      }
      if (event.key === "ArrowLeft") video.currentTime = Math.max(0, video.currentTime - 10);
      if (event.key === "ArrowRight") video.currentTime = Math.min(video.duration || Infinity, video.currentTime + 10);
    });

    updatePlayState();
    updateTime();
  });

  document.querySelectorAll("[data-video-seek]").forEach(button => {
    button.addEventListener("click", () => {
      const player = document.querySelector("[data-video-player]");
      const video = player?.querySelector("video");
      if (!video) return;
      video.currentTime = Number(button.dataset.videoSeek || 0);
      video.play().catch(() => {});
      player.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });
})();
