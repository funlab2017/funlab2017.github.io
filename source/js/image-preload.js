(() => {
  const scriptUrl = new URL(document.currentScript.src);
  const siteUrl = new URL('../../', scriptUrl);
  const storageKey = 'funlab:preloaded-images';

  function readProgress() {
    try {
      return new Set(JSON.parse(sessionStorage.getItem(storageKey) || '[]'));
    } catch {
      return new Set();
    }
  }

  function saveProgress(images) {
    try {
      const savedImages = readProgress();
      for (const url of images) {
        savedImages.add(url);
      }
      sessionStorage.setItem(storageKey, JSON.stringify([...savedImages]));
    } catch {
      // Image loading can continue when browser storage is unavailable.
    }
  }

  function loadImage(url) {
    return new Promise(resolve => {
      const image = new Image();
      image.fetchPriority = 'low';
      image.onload = () => resolve(true);
      image.onerror = () => resolve(false);
      image.src = url;
    });
  }

  async function preloadImages() {
    let manifest;
    try {
      const response = await fetch(new URL('site-images.json', scriptUrl));
      if (!response.ok) {
        return;
      }
      manifest = await response.json();
    } catch {
      return;
    }

    const completed = readProgress();
    for (const image of document.images) {
      if (image.complete && image.naturalWidth > 0) {
        completed.add(image.currentSrc);
      }
    }

    const paths = [...manifest.facultyAndTeam, ...manifest.otherPages, ...manifest.activities];
    const pending = paths.map(path => new URL(path, siteUrl).href)
      .filter(url => !completed.has(url));
    let nextIndex = 0;

    async function loadRemainingImages() {
      while (nextIndex < pending.length) {
        const url = pending[nextIndex];
        nextIndex += 1;
        if (await loadImage(url)) {
          completed.add(url);
        }
      }
    }

    const rememberProgress = () => saveProgress(completed);
    window.addEventListener('pagehide', rememberProgress, { once: true });
    await Promise.all([loadRemainingImages(), loadRemainingImages()]);
    window.removeEventListener('pagehide', rememberProgress);
    rememberProgress();
  }

  if (document.readyState === 'complete') {
    preloadImages();
  } else {
    window.addEventListener('load', preloadImages, { once: true });
  }
})();
