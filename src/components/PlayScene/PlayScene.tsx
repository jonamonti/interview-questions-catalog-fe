import { useEffect, useRef } from "react";
import type { Body, Engine } from "matter-js";
import { getTopicIcon } from "../TopicIcon/topic-icons";
import easyHead from "../../assets/difficulty/difficulty-easy-head.svg";
import mediumHead from "../../assets/difficulty/difficulty-medium-head.svg";
import hardHead from "../../assets/difficulty/difficulty-hard-head.svg";
import styles from "./PlayScene.module.css";

// A small physics scene for the empty answer panel (INT-47): rounded tiles with
// the difficulty emotes and the topic icons fall into the panel and pile up
// under gravity. They can be grabbed and thrown with the mouse. Matter.js is
// loaded on demand, so it is not part of the main bundle. The canvas is only
// decoration: the hint text sits on top as real text.

const TILE_SIZE = 64;
const TILE_RADIUS = 14;
const SPAWN_EVERY_MS = 90;
// The whole set of tiles is repeated this many times
const REPEATS = 3;
const ICON_SLUGS = [
  "javascript",
  "react",
  "sql",
  "node",
  "prisma",
  "security",
  "api",
  "networking",
  "docker",
  "mongodb",
  "npm",
  "jwt",
  "linter",
  "oop",
  "architecture",
  "javascript",
];

type Content =
  | { kind: "emote"; image: HTMLImageElement }
  | { kind: "icon"; slug: string; accent: boolean };

const loadImage = (src: string) => {
  const image = new Image();
  image.src = src;
  return image;
};

const cssVar = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const PlayScene = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const emotes = [easyHead, mediumHead, hardHead].map(loadImage);
    const oneSet: Content[] = [
      ...emotes.map((image): Content => ({ kind: "emote", image })),
      ...emotes.map((image): Content => ({ kind: "emote", image })),
      ...emotes.map((image): Content => ({ kind: "emote", image })),
      ...ICON_SLUGS.map((slug, index): Content => ({
        kind: "icon",
        slug,
        accent: index % 4 === 3,
      })),
    ];
    // Shuffled once, so the repeats do not fall in a visible order
    const contents: Content[] = Array.from({ length: REPEATS }, () => oneSet)
      .flat()
      .sort(() => Math.random() - 0.5);

    let disposed = false;
    let frame = 0;
    let spawnTimer = 0;
    let observer: ResizeObserver | undefined;
    let teardown: (() => void) | undefined;

    import("matter-js").then((module) => {
      if (disposed) return;
      const Matter = module.default;
      const { Engine, Bodies, Composite, Mouse, MouseConstraint, Body, Query } =
        Matter;

      const engine: Engine = Matter.Engine.create({ gravity: { y: 1 } });
      const tiles = new Map<Body, Content>();
      let walls: Body[] = [];
      let width = 0;
      let height = 0;
      let ratio = 1;

      const buildWalls = () => {
        Composite.remove(engine.world, walls);
        const thick = 200;
        const options = { isStatic: true, friction: 0.6 };
        walls = [
          Bodies.rectangle(
            width / 2,
            height + thick / 2,
            width * 2,
            thick,
            options,
          ),
          Bodies.rectangle(
            -thick / 2,
            height / 2 - 1500,
            thick,
            height + 3000,
            options,
          ),
          Bodies.rectangle(
            width + thick / 2,
            height / 2 - 1500,
            thick,
            height + 3000,
            options,
          ),
        ];
        Composite.add(engine.world, walls);
      };

      const addTile = (content: Content, startY: number) => {
        const x =
          TILE_SIZE + Math.random() * Math.max(width - TILE_SIZE * 2, 1);
        const body = Bodies.rectangle(x, startY, TILE_SIZE, TILE_SIZE, {
          chamfer: { radius: TILE_RADIUS },
          restitution: 0.25,
          friction: 0.5,
          angle: (Math.random() - 0.5) * 1.2,
        });
        Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.1);
        tiles.set(body, content);
        Composite.add(engine.world, body);
      };

      const draw = () => {
        const tileBackground = cssVar("--tilebg");
        const accent = cssVar("--acc");
        const onAccent = cssVar("--on-acc");
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, width, height);
        const half = TILE_SIZE / 2;

        tiles.forEach((content, body) => {
          context.save();
          context.translate(body.position.x, body.position.y);
          context.rotate(body.angle);
          context.beginPath();
          context.roundRect(-half, -half, TILE_SIZE, TILE_SIZE, TILE_RADIUS);
          const isAccent = content.kind === "icon" && content.accent;
          context.fillStyle = isAccent ? accent : tileBackground;
          context.fill();

          if (content.kind === "emote") {
            context.clip();
            context.imageSmoothingEnabled = false;
            if (content.image.complete) {
              context.drawImage(
                content.image,
                -half,
                -half,
                TILE_SIZE,
                TILE_SIZE,
              );
            }
          } else {
            const icon = getTopicIcon([
              { id: 0, name: content.slug, slug: content.slug },
            ]);
            const scale = (TILE_SIZE * 0.5) / 24;
            context.scale(scale, scale);
            context.translate(-12, -12);
            const path = new Path2D(icon.path);
            const color = isAccent ? onAccent : accent;
            if (icon.kind === "brand") {
              context.fillStyle = color;
              context.fill(path);
            } else {
              context.strokeStyle = color;
              context.lineWidth = 1.7;
              context.lineCap = "round";
              context.lineJoin = "round";
              context.stroke(path);
            }
          }
          context.restore();
        });
      };

      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        width = rect.width;
        height = rect.height;
        ratio = window.devicePixelRatio || 1;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        buildWalls();
        // Tiles that ended up outside after a smaller size come back in
        tiles.forEach((_content, body) => {
          if (body.position.x > width || body.position.y > height) {
            Body.setPosition(body, {
              x: Math.min(body.position.x, width - TILE_SIZE),
              y: Math.min(body.position.y, height - TILE_SIZE),
            });
          }
        });
        if (reduceMotion) draw();
      };

      resize();
      observer = new ResizeObserver(resize);
      observer.observe(canvas);

      if (reduceMotion) {
        // No animation: settle the pile at once and show it still
        contents.forEach((content, index) =>
          addTile(content, height * 0.3 - index * 20),
        );
        for (let step = 0; step < 900; step += 1) Engine.update(engine, 16);
        draw();
        teardown = () => Composite.clear(engine.world, false);
        return;
      }

      const mouse = Mouse.create(canvas);
      mouse.pixelRatio = ratio;
      // Let the mouse wheel scroll the page instead of being captured
      canvas.removeEventListener(
        "mousewheel",
        (mouse as never as { mousewheel: EventListener }).mousewheel,
      );
      canvas.removeEventListener(
        "DOMMouseScroll",
        (mouse as never as { mousewheel: EventListener }).mousewheel,
      );
      const grab = MouseConstraint.create(engine, {
        mouse,
        constraint: { stiffness: 0.2, render: { visible: false } },
      });
      Composite.add(engine.world, grab);

      let next = 0;
      spawnTimer = window.setInterval(() => {
        if (next >= contents.length) {
          window.clearInterval(spawnTimer);
          return;
        }
        addTile(contents[next], -TILE_SIZE);
        next += 1;
      }, SPAWN_EVERY_MS);

      let last = performance.now();
      const tick = (now: number) => {
        // A long pause (hidden tab) must not make the tiles jump
        const delta = Math.min(now - last, 1000 / 60);
        last = now;
        Engine.update(engine, delta);
        draw();
        // An open hand over a tile and a closed one while dragging, so it is
        // clear the tiles are toys to move and not buttons
        const overTile =
          Query.point(Array.from(tiles.keys()), mouse.position).length > 0;
        canvas.style.cursor = grab.body ? "grabbing" : overTile ? "grab" : "";
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);

      teardown = () => {
        Composite.clear(engine.world, false);
        Engine.clear(engine);
        Mouse.clearSourceEvents(mouse);
      };
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.clearInterval(spawnTimer);
      observer?.disconnect();
      teardown?.();
    };
  }, []);

  return (
    <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
  );
};

export default PlayScene;
