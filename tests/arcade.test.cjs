const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { join } = require('node:path');

const window = {};
runInNewContext(readFileSync(join(__dirname, '../arcade.js'), 'utf8'), { window });

test('waiting at the cabinet costs no lives and cannot start a second game', () => {
  const a = window.JohokuArcade.create();
  const b = window.JohokuArcade.create();
  for (let frame = 0; frame < 600; frame++) a.step(1 / 30, 0, null, false);
  assert.equal(a.status, 'ready');
  assert.equal(a.score, 0);
  a.step(1 / 60, 0, null, true);
  assert.equal(a.status, 'playing');
  assert.equal(b.status, 'ready');
});

test('moving away loses three balls without requiring another launch', () => {
  const game = window.JohokuArcade.create();
  game.step(1 / 60, 0, null, true);
  for (let frame = 0; frame < 30 * 60; frame++) {
    game.step(1 / 60, 0, -200, false);
  }
  assert.equal(game.status, 'lost');
  const score = game.score;
  game.step(1, 0, 999, true);
  assert.equal(game.status, 'lost');
  assert.equal(game.score, score);
});

// Observe the ball in the frame the player actually sees, without adding game cheats.
function playWithVisibleBall(keyboard) {
  const game = window.JohokuArcade.create();
  let ballX = 240, paddleX = 240;
  const context = new Proxy({
    arc(x, y, radius) { if (radius === 6) ballX = x; },
    fillRect(x, y, width, height) {
      if (width === 144 && height === 14) paddleX = x + width / 2;
    },
    createLinearGradient() { return { addColorStop() {} }; }
  }, { get: (target, key) => target[key] || (() => {}) });
  const dt = 1 / 30;
  for (let frame = 0; frame < 60 / dt; frame++) {
    game.draw(context);
    const move = keyboard && Math.abs(ballX - paddleX) > 10 ? Math.sign(ballX - paddleX) : 0;
    game.step(dt, move, keyboard ? null : ballX, frame === 0);
    if (game.status === 'won' || game.status === 'lost') {
      assert.equal(game.status, 'won');
      assert.ok(frame * dt >= 25, 'a full stage lasts more than a few lucky bounces');
      assert.ok(game.score >= 1500, 'fifteen cleared rules earn at least 1500 points');
      const score = game.score;
      game.step(1, 1, 0, true);
      assert.equal(game.status, 'won');
      assert.equal(game.score, score);
      return;
    }
  }
  assert.fail('following the ball should clear the stage in a single short session');
}

test('dragging the paddle can clear all required blocks', () => playWithVisibleBall(false));
test('arrow keys can clear the same stage', () => playWithVisibleBall(true));
