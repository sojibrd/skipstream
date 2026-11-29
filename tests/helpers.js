// Builds a fake YouTube page in jsdom and loads the extension's own files
// into it, exactly as the browser loads them.
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

// The extension root: the folder Chrome loads, holding manifest.json.
const EXTENSION = path.join(__dirname, '..', 'extension');
const source = (file) => fs.readFileSync(path.join(EXTENSION, file), 'utf8');

// options:
//   wrapper        element around the player ('ytd-player' on YouTube,
//                  'ytmusic-player-page' on YouTube Music)
//   wrapperStyle   style on that element (YouTube Music hides it when the
//                  player page is closed)
//   adShowing      whether the player has the ad-showing class
//   buttonStyle    style on the Skip button
//   moduleStyle    style on the ad module around the button
//   withButton     whether a Skip button exists at all
//   currentTime    where the ad video is
//   duration       how long the ad video is
function makePage({
  wrapper = 'ytd-player',
  wrapperStyle = '',
  adShowing = true,
  buttonStyle = '',
  moduleStyle = '',
  withButton = true,
  currentTime = 6,
  duration = 30,
} = {}) {
  const button = withButton
    ? `<button class="ytp-skip-ad-button" style="${buttonStyle}">Skip</button>`
    : '';
  const dom = new JSDOM(
    `<!doctype html><body>
      <${wrapper} style="${wrapperStyle}">
        <div id="movie_player" class="html5-video-player${adShowing ? ' ad-showing' : ''}">
          <video></video>
          <div class="video-ads ytp-ad-module" style="${moduleStyle}">${button}</div>
        </div>
      </${wrapper}>
    </body>`,
    { url: 'https://www.youtube.com/watch?v=test', runScripts: 'outside-only' },
  );
  const window = dom.window;
  const video = window.document.querySelector('video');

  // jsdom has no media playback; give the video the fields the Skipper reads.
  const media = { currentTime, duration, src: 'https://example.test/ad-1.mp4', seeks: [] };
  Object.defineProperty(video, 'duration', { get: () => media.duration });
  Object.defineProperty(video, 'currentSrc', { get: () => media.src });
  Object.defineProperty(video, 'currentTime', {
    get: () => media.currentTime,
    set: (value) => { media.seeks.push(value); media.currentTime = value; },
  });

  window.eval(source('skipper.js'));
  return { window, document: window.document, video, media, button: window.document.querySelector('.ytp-skip-ad-button') };
}

// A clock the test moves by hand.
function makeClock(start = 100000) {
  let time = start;
  return { now: () => time, advance: (ms) => { time += ms; } };
}

module.exports = { makePage, makeClock, source };
