
import { useEffect, useRef, useState } from "react";
import "../App.css";

const CHAR_SETS = {
  realistic: "@%#*+=-:. ",
  detailed: "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. ",
  simple: "@#W$9876543210?!abc;:+=-,._ ",
  blocks: "█▓▒░ "
};

const COLORS = {
  gold: ["#fff1c2", "#ffd078", "#e5a64b", "#a66d29"],
  green: ["#baffc9", "#55ff88", "#20b85c", "#087a36"],
  white: ["#ffffff", "#dddddd", "#aaaaaa", "#777777"]
};

export default function AsciiRealEye({ source, type }) {
  const canvasRef = useRef(null);
  const mediaRef = useRef(null);
  const mouseRef = useRef({ x: -1000, y: -1000 });

  const [ready, setReady] = useState(false);
  const [brightness, setBrightness] = useState(1);
  const [contrast, setContrast] = useState(1.5);
  const [fontSize, setFontSize] = useState(9);
  const [speed, setSpeed] = useState(1);
  const [color, setColor] = useState("gold");
  const [charSet, setCharSet] = useState("detailed");
  const [animate, setAnimate] = useState(true);
  const [wave, setWave] = useState(true);
  const [error, setError] = useState("");

  // LOAD IMAGE OR VIDEO
  useEffect(() => {
    let cancelled = false;
    let media;

    setReady(false);
    setError("");

    if (type === "image") {
      media = new Image();

      media.onload = () => {
        if (cancelled) return;

        mediaRef.current = media;
        setReady(true);
      };

      media.onerror = () => {
        if (!cancelled) {
          setError("Image could not be loaded.");
        }
      };

      media.src = source;

    } else {
      media = document.createElement("video");

      media.muted = true;
      media.loop = true;
      media.playsInline = true;

      media.onloadeddata = () => {
        if (cancelled) return;

        mediaRef.current = media;
        setReady(true);

        media.play().catch(() => {});
      };

      media.onerror = () => {
        if (!cancelled) {
          setError("Video could not be loaded.");
        }
      };

      media.src = source;
      media.load();
    }

    return () => {
      cancelled = true;

      if (type === "video") {
        media.pause();
        media.removeAttribute("src");
        media.load();
      }

      media.onload = null;
      media.onerror = null;
      media.onloadeddata = null;
    };

  }, [source, type]);

  // ASCII RENDER ENGINE
  useEffect(() => {
    if (!ready || !mediaRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const media = mediaRef.current;

    const W = 900;
    const H = 900;

    canvas.width = W;
    canvas.height = H;

    const font = fontSize;
    const charW = font * 0.62;

    const cols = Math.floor(W / charW);
    const rows = Math.floor(H / font);

    const off = document.createElement("canvas");

    off.width = cols;
    off.height = rows;

    const octx = off.getContext("2d", {
      willReadFrequently: true
    });

    let time = 0;
    let raf;
    let last = 0;

    const chars = CHAR_SETS[charSet];
    const palette = COLORS[color];

    function render(timestamp) {
      if (timestamp - last < 1000 / 30) {
        raf = requestAnimationFrame(render);
        return;
      }

      last = timestamp;

      const mediaWidth =
        type === "video"
          ? media.videoWidth
          : media.naturalWidth;

      const mediaHeight =
        type === "video"
          ? media.videoHeight
          : media.naturalHeight;

      if (!mediaWidth || !mediaHeight) {
        raf = requestAnimationFrame(render);
        return;
      }

      // IMAGE CENTER CROP
      const scale = Math.max(
        cols / mediaWidth,
        rows / mediaHeight
      );

      const sw = cols / scale;
      const sh = rows / scale;

      const sx = (mediaWidth - sw) / 2;
      const sy = (mediaHeight - sh) / 2;

      octx.fillStyle = "#000";
      octx.fillRect(0, 0, cols, rows);

      octx.drawImage(
        media,
        sx, sy, sw, sh,
        0, 0, cols, rows
      );

      const pixels = octx.getImageData(
        0, 0, cols, rows
      ).data;

      ctx.fillStyle = "#050505";
      ctx.fillRect(0, 0, W, H);

      ctx.font = `bold ${font}px Consolas, monospace`;
      ctx.textBaseline = "top";

      // MOUSE POSITION
      const rect = canvas.getBoundingClientRect();

      const mouseX =
        ((mouseRef.current.x - rect.left) / rect.width) * W;

      const mouseY =
        ((mouseRef.current.y - rect.top) / rect.height) * H;

      // DRAW CHARACTERS
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {

          const i = (y * cols + x) * 4;

          const r = pixels[i];
          const g = pixels[i + 1];
          const b = pixels[i + 2];

          let lum =
            (0.299 * r + 0.587 * g + 0.114 * b) / 255;

          lum = (lum - 0.5) * contrast + 0.5;
          lum *= brightness;

          lum = Math.max(0, Math.min(1, lum));

          if (lum < 0.09) continue;

          const index = Math.min(
            chars.length - 1,
            Math.floor((1 - lum) * (chars.length - 1))
          );

          const ch = chars[index];

          if (ch === " ") continue;

          const px = x * charW;
          const py = y * font;

          // LIQUID MOUSE EFFECT
          const dx = px - mouseX;
          const dy = py - mouseY;

          const distance = Math.hypot(dx, dy);

          let liquidX = 0;
          let liquidY = 0;

          if (wave && distance < 170) {

            const force = 1 - distance / 170;

            const ripple = Math.sin(
              distance * 0.075 - time * 5
            );

            const push = force * 28 * ripple;

            liquidX =
              (dx / (distance || 1)) * push;

            liquidY =
              (dy / (distance || 1)) * push;
          }

          // ORIGINAL ANIMATION
          const animationOffset = animate
            ? Math.sin(
                time * 2 * speed +
                x * 0.12 +
                y * 0.08
              ) * 0.65
            : 0;

          let shade;

          if (lum > 0.78) shade = 0;
          else if (lum > 0.52) shade = 1;
          else if (lum > 0.28) shade = 2;
          else shade = 3;

          // GLOW EFFECT
          if (wave && distance < 110) {
            ctx.shadowColor = palette[1];
            ctx.shadowBlur = 10;
          } else {
            ctx.shadowBlur = 0;
          }

          ctx.fillStyle = palette[shade];

          ctx.fillText(
            ch,
            px + liquidX,
            py + liquidY + animationOffset
          );
        }
      }

      ctx.shadowBlur = 0;

      time += 0.016;

      raf = requestAnimationFrame(render);
    }

    raf = requestAnimationFrame(render);

    return () => cancelAnimationFrame(raf);

  }, [
    ready,
    type,
    brightness,
    contrast,
    fontSize,
    speed,
    color,
    charSet,
    animate,
    wave
  ]);

  // RESET
  const reset = () => {
    setBrightness(1);
    setContrast(1.5);
    setFontSize(9);
    setSpeed(1);
    setColor("gold");
    setCharSet("detailed");
    setAnimate(true);
    setWave(true);
  };

  // DOWNLOAD PNG
  const downloadImage = () => {
    if (!canvasRef.current) return;

    const link = document.createElement("a");

    link.download = `ascii-${type}.png`;
    link.href = canvasRef.current.toDataURL("image/png");

    link.click();
  };

  return (
    <main className="ascii-app">

      <header className="ascii-header">
        <h1><span>NJ</span></h1>

        <span className="live-status">
          ● {ready ? "ONLINE" : "LOADING"}
        </span>
      </header>

      {error && (
        <p className="ascii-error">{error}</p>
      )}

      {!ready && !error && (
        <p className="loading-text">
          Loading {type}...
        </p>
      )}

      <section className="ascii-workspace">

        <div
          className="ascii-preview"
          onMouseMove={(e) => {
            mouseRef.current = {
              x: e.clientX,
              y: e.clientY
            };
          }}
          onMouseLeave={() => {
            mouseRef.current = {
              x: -1000,
              y: -1000
            };
          }}
        >
          <canvas ref={canvasRef} />
        </div>

        <aside className="ascii-controls">

          <h2>CONTROL PANEL</h2>

          <label>
            BRIGHTNESS: {brightness.toFixed(1)}

            <input
              type="range"
              min="0.4"
              max="2"
              step="0.1"
              value={brightness}
              onChange={(e) =>
                setBrightness(+e.target.value)
              }
            />
          </label>

          <label>
            CONTRAST: {contrast.toFixed(1)}

            <input
              type="range"
              min="0.5"
              max="3"
              step="0.1"
              value={contrast}
              onChange={(e) =>
                setContrast(+e.target.value)
              }
            />
          </label>

          <label>
            FONT SIZE: {fontSize}

            <input
              type="range"
              min="5"
              max="16"
              value={fontSize}
              onChange={(e) =>
                setFontSize(+e.target.value)
              }
            />
          </label>

          <label>
            ANIMATION SPEED: {speed.toFixed(1)}

            <input
              type="range"
              min="0"
              max="3"
              step="0.1"
              value={speed}
              onChange={(e) =>
                setSpeed(+e.target.value)
              }
            />
          </label>

          <label>
            CHARACTER SET

            <select
              value={charSet}
              onChange={(e) =>
                setCharSet(e.target.value)
              }
            >
              <option value="detailed">Detailed ASCII</option>
              <option value="realistic">Realistic ASCII</option>
              <option value="simple">Simple ASCII</option>
              <option value="blocks">Block Style</option>
            </select>
          </label>

          <label>
            COLOR

            <select
              value={color}
              onChange={(e) =>
                setColor(e.target.value)
              }
            >
              <option value="gold">Golden</option>
              <option value="green">Matrix Green</option>
              <option value="white">White</option>
            </select>
          </label>

          <button onClick={() => setAnimate(!animate)}>
            {animate ? "PAUSE ANIMATION" : "PLAY ANIMATION"}
          </button>

          <button onClick={() => setWave(!wave)}>
            {wave
              ? "DISABLE MOUSE WAVE"
              : "ENABLE MOUSE WAVE"}
          </button>

          <button onClick={downloadImage}>
            DOWNLOAD PNG
          </button>

          <button
            className="reset-btn"
            onClick={reset}
          >
            RESET CONTROLS
          </button>

        </aside>
      </section>
    </main>
  );
}
