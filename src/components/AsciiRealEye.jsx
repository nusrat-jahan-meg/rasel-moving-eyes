
import { useEffect, useRef, useState } from "react";

export default function AsciiRealEye({ source }) {
  const canvasRef = useRef(null);

  const mouseRef = useRef({
    x: -1000,
    y: -1000,
    active: false
  });

  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const img = new Image();
    let animationId;
    let cancelled = false;

    const font = 9;
    const charW = font * 0.62;

    const orbitDuration = 2200;
    const revealDuration = 6500;

    const chars = " .:-=+*#%@";
    const randomChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

    const clamp = (v, min, max) =>
      Math.max(min, Math.min(max, v));

    const randomChar = () =>
      randomChars[
        Math.floor(Math.random() * randomChars.length)
      ];

    img.onload = () => {
      if (cancelled) return;

      const cols = Math.floor(900 / charW);

      const rows = Math.max(
        1,
        Math.round(
          cols * img.height / img.width * charW / font
        )
      );

      canvas.width = Math.round(cols * charW);
      canvas.height = rows * font;

      const offscreen = document.createElement("canvas");
      offscreen.width = cols;
      offscreen.height = rows;

      const offCtx = offscreen.getContext("2d");

      offCtx.drawImage(img, 0, 0, cols, rows);

      const pixels = offCtx.getImageData(
        0, 0, cols, rows
      ).data;

      const cells = [];

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4;

          const r = pixels[i];
          const g = pixels[i + 1];
          const b = pixels[i + 2];

          const brightness = (r + g + b) / 3;

          const charIndex = Math.floor(
            brightness / 255 * (chars.length - 1)
          );

          const angle = cells.length * 2.39996;
          const radius = 35 + (cells.length % 7) * 27;

          cells.push({
            x: x * charW,
            y: y * font,

            r,
            g,
            b,

            char: chars[charIndex],
            order: Math.random(),

            orbitX:
              canvas.width / 2 +
              Math.cos(angle) * radius,

            orbitY:
              canvas.height / 2 +
              Math.sin(angle) * radius
          });
        }
      }

      let startTime = null;
      let lastProgress = -1;

      const draw = (timestamp) => {
        if (cancelled) return;

        if (startTime === null) {
          startTime = timestamp;
        }

        const elapsed = timestamp - startTime;

        const reveal = clamp(
          (elapsed - orbitDuration) / revealDuration,
          0,
          1
        );

        const smooth =
          reveal * reveal * (3 - 2 * reveal);

        ctx.fillStyle = "#050505";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.font = `${font}px monospace`;
        ctx.textBaseline = "top";

        cells.forEach((cell) => {
          let x;
          let y;
          let char;

          // ১. অক্ষরগুলো গোল হয়ে ঘুরবে
          if (elapsed < orbitDuration) {
            const rotation = elapsed * 0.0015;

            const dx = cell.orbitX - canvas.width / 2;
            const dy = cell.orbitY - canvas.height / 2;

            x =
              canvas.width / 2 +
              dx * Math.cos(rotation) -
              dy * Math.sin(rotation);

            y =
              canvas.height / 2 +
              dx * Math.sin(rotation) +
              dy * Math.cos(rotation);

            char = randomChar();
          } else {
            // ২. অক্ষরগুলো ছবির জায়গায় বসবে
            const local = clamp(
              (smooth - cell.order * 0.65) / 0.35,
              0,
              1
            );

            const ease =
              local * local * (3 - 2 * local);

            const wave = (1 - ease) * 25;
            const time = elapsed * 0.003;

            x =
              cell.orbitX +
              (cell.x - cell.orbitX) * ease +
              Math.sin(cell.y * 0.035 + time) * wave;

            y =
              cell.orbitY +
              (cell.y - cell.orbitY) * ease +
              Math.cos(cell.x * 0.025 + time) * wave;

            char = local >= 1 ? cell.char : randomChar();
          }

          // ৩. Mouse পানির ঢেউ
          if (
            mouseRef.current.active &&
            elapsed >= orbitDuration
          ) {
            const dx = x - mouseRef.current.x;
            const dy = y - mouseRef.current.y;

            const distance = Math.sqrt(dx * dx + dy * dy);

            const radius = 140;

            if (distance < radius && distance > 0) {
              const strength = 24 * (1 - distance / radius);

              const ripple = Math.sin(
                distance * 0.075 - timestamp * 0.012
              );

              x += (dx / distance) * strength * ripple;
              y += (dy / distance) * strength * ripple;
            }
          }

          ctx.fillStyle = `rgb(${cell.r},${cell.g},${cell.b})`;

          ctx.fillText(char, x, y);
        });

        // Progress শুধু পরিবর্তন হলে update
        const currentProgress = Math.round(reveal * 100);

        if (currentProgress !== lastProgress) {
          lastProgress = currentProgress;
          setProgress(currentProgress);
        }

        // গুরুত্বপূর্ণ: শেষ হওয়ার পরেও redraw চলবে
        animationId = requestAnimationFrame(draw);
      };

      animationId = requestAnimationFrame(draw);
    };

    img.onerror = () => {
      console.error("Image not found:", source);
    };

    img.src = source;

    return () => {
      cancelled = true;
      cancelAnimationFrame(animationId);
    };
  }, [source]);

  const updateMouse = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();

    mouseRef.current = {
      x: (clientX - rect.left) * canvas.width / rect.width,
      y: (clientY - rect.top) * canvas.height / rect.height,
      active: true
    };
  };

  return (
    <section className="ascii-container">

      <div className="heading">
     


      </div>

      <div
        className="canvas-wrapper"
        onMouseMove={(e) =>
          updateMouse(e.clientX, e.clientY)
        }
        onMouseLeave={() => {
          mouseRef.current.active = false;
        }}
        onTouchMove={(e) => {
          const touch = e.touches[0];
          updateMouse(touch.clientX, touch.clientY);
        }}
        onTouchEnd={() => {
          mouseRef.current.active = false;
        }}
      >
        <canvas ref={canvasRef} />
      </div>

      <div className="progress-section">
        <div className="progress-info">
       
         
        </div>

      
      </div>

    </section>
  );
}
