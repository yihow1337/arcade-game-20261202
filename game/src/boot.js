// Start-up: wire the canvas, the input and the synth, then run the loop — or, when the page is
// asked for a screenshot scene, stage that scene deterministically and draw one frame.

// The imports run the game outwards from its rules: tuning, the run, one step of the world, the
// frame that draws it, then the hands that play it and the machinery around them.
import { VIEW } from './config.js';
import { createGame, startRun } from './state.js';
import { stepGame } from './simulate.js';
import { renderFrame } from './render.js';
import { createPilot } from './autopilot.js';
import { createInput, endFrame, readIntent } from './input.js';
import { runLoop } from './loop.js';
import { createAudio, toggleMute, unlockAudio } from './audio.js';
import { playEvent, pulseMusic } from './sfx.js';
import { parseShot, stageShot } from './shots.js';
import { readHighScore, writeHighScore } from './storage.js';
import { seedFromQuery } from './rng.js';

const canvas = document.getElementById('stage');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');

const shot = parseShot(location.search);
const game = createGame(shot ? shot.seed : seedFromQuery(location.search, (Date.now() % 100000) | 0));

if (shot) {
  stageShot(game, shot.scene);
  renderFrame(ctx, game);
  // The title carries the board the scene landed on, so the capture can be checked without eyes.
  document.title = `VOLTWHIP ${shot.scene} seed ${shot.seed} wave ${game.wave} score ${game.score} kills ${game.kills} chain ${game.chain} foes ${game.enemies.length}`;
  document.body.dataset.shot = 'ready';
} else {
  const input = createInput(canvas);
  const audio = createAudio();
  const pilot = createPilot();
  // Only a played run touches storage: a screenshot scene stays a pure function of its seed.
  game.best = readHighScore();
  const music = { next: 0, step: 0, dt: 0 };
  let lastWave = game.wave;
  let lastPhase = game.phase;

  const begin = () => {
    unlockAudio(audio);
    startRun(game);
    playEvent(audio, { type: 'start' });
    lastWave = game.wave;
  };

  runLoop({
    step: (dt) => {
      const player = readIntent(input);
      if (input.edges.has('KeyM')) toggleMute(unlockAudio(audio));
      if (input.edges.has('KeyP') && game.phase === 'play') game.paused = !game.paused;
      if (player.confirm && (game.phase === 'title' || (game.phase === 'over' && game.overTime > 0.5))) begin();
      if (game.paused) {
        endFrame(input);
        return;
      }

      const intent = game.attract ? pilot(game, dt) : player;
      for (const event of stepGame(game, intent, dt)) playEvent(audio, event);

      if (game.wave !== lastWave) {
        lastWave = game.wave;
        if (!game.attract) playEvent(audio, { type: 'wave' });
      }
      if (game.phase !== lastPhase) {
        if (game.phase === 'over') {
          playEvent(audio, { type: 'over' });
          game.best = writeHighScore(game.score);
        }
        lastPhase = game.phase;
      }
      music.dt = dt;
      if (!game.attract) pulseMusic(audio, game, music);
      endFrame(input);
    },
    draw: () => renderFrame(ctx, game),
  });
}
