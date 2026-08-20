"use client";

import { useEffect, useRef } from "react";

const WIDTH = 400;
const HEIGHT = 600;
const GRAVITY = 0.4;
const FLAP_STRENGTH = -7;
const PIPE_SPEED = 2.5;
const PIPE_GAP = 150;
const PIPE_SPACING = 200;
const BIRD_X = 80;
const BIRD_SIZE = 24;
const PIPE_WIDTH = 52;

type Pipe = { x: number; gapY: number; passed: boolean };
type Status = "ready" | "playing" | "gameover";

export default function FlappyBirdPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const context = ctx;

    const state = {
      birdY: HEIGHT / 2,
      velocity: 0,
      pipes: [] as Pipe[],
      score: 0,
      status: "ready" as Status,
    };

    function rectsOverlap(
      ax: number, ay: number, aw: number, ah: number,
      bx: number, by: number, bw: number, bh: number
    ) {
      return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    }

    function checkCollisions() {
      if (state.birdY - BIRD_SIZE / 2 < 0 || state.birdY + BIRD_SIZE / 2 > HEIGHT) {
        state.status = "gameover";
        return;
      }
      for (const pipe of state.pipes) {
        const topHeight = pipe.gapY - PIPE_GAP / 2;
        const bottomY = pipe.gapY + PIPE_GAP / 2;
        const hitTop = rectsOverlap(
          BIRD_X - BIRD_SIZE / 2, state.birdY - BIRD_SIZE / 2, BIRD_SIZE, BIRD_SIZE,
          pipe.x, 0, PIPE_WIDTH, topHeight
        );
        const hitBottom = rectsOverlap(
          BIRD_X - BIRD_SIZE / 2, state.birdY - BIRD_SIZE / 2, BIRD_SIZE, BIRD_SIZE,
          pipe.x, bottomY, PIPE_WIDTH, HEIGHT - bottomY
        );
        if (hitTop || hitBottom) {
          state.status = "gameover";
          return;
        }
      }
    }

    function update() {
      if (state.status !== "playing") return;
      state.velocity += GRAVITY;
      state.birdY += state.velocity;

      const lastPipe = state.pipes[state.pipes.length - 1];
      if (!lastPipe || lastPipe.x < WIDTH - PIPE_SPACING) {
        state.pipes.push({
          x: WIDTH,
          gapY: 100 + Math.random() * (HEIGHT - 200),
          passed: false,
        });
      }

      for (const pipe of state.pipes) {
        pipe.x -= PIPE_SPEED;
        if (!pipe.passed && pipe.x + PIPE_WIDTH < BIRD_X) {
          state.score += 1;
          pipe.passed = true;
        }
      }
      state.pipes = state.pipes.filter((p) => p.x > -PIPE_WIDTH);

      checkCollisions();
    }

    function draw() {
      context.clearRect(0, 0, WIDTH, HEIGHT);

      context.fillStyle = "#4ade80";
      for (const pipe of state.pipes) {
        const topHeight = pipe.gapY - PIPE_GAP / 2;
        const bottomY = pipe.gapY + PIPE_GAP / 2;
        context.fillRect(pipe.x, 0, PIPE_WIDTH, topHeight);
        context.fillRect(pipe.x, bottomY, PIPE_WIDTH, HEIGHT - bottomY);
      }

      context.fillStyle = "#facc15";
      context.beginPath();
      context.arc(BIRD_X, state.birdY, BIRD_SIZE / 2, 0, Math.PI * 2);
      context.fill();

      context.fillStyle = "#000";
      context.font = "bold 28px sans-serif";
      context.textAlign = "center";
      context.fillText(String(state.score), WIDTH / 2, 60);

      if (state.status === "ready") {
        context.font = "20px sans-serif";
        context.fillText("Click or press space to start", WIDTH / 2, HEIGHT / 2);
      }
      if (state.status === "gameover") {
        context.font = "20px sans-serif";
        context.fillText("Game Over — click to restart", WIDTH / 2, HEIGHT / 2);
      }
    }

    function flap() {
      if (state.status === "ready") state.status = "playing";
      else if (state.status === "gameover") {
        state.birdY = HEIGHT / 2;
        state.velocity = 0;
        state.pipes = [];
        state.score = 0;
        state.status = "playing";
        return;
      }
      state.velocity = FLAP_STRENGTH;
    }

    function handleKey(e: KeyboardEvent) {
      if (e.code === "Space") flap();
    }

    canvas.addEventListener("click", flap);
    window.addEventListener("keydown", handleKey);

    let frameId: number;
    function loop() {
      update();
      draw();
      frameId = requestAnimationFrame(loop);
    }
    frameId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frameId);
      canvas.removeEventListener("click", flap);
      window.removeEventListener("keydown", handleKey);
    };
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-sky-200">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="border-4 border-black bg-sky-300"
      />
    </div>
  );
}