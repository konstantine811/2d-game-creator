import { useEffect, useMemo, useRef } from "react";
import { useEditorStore } from "../store/editorStore";

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

export function MapCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const mapW = useEditorStore((s) => s.mapW);
  const mapH = useEditorStore((s) => s.mapH);
  const tileSize = useEditorStore((s) => s.tileSize);
  const camera = useEditorStore((s) => s.camera);
  const setCamera = useEditorStore((s) => s.setCamera);
  const isSpaceDown = useEditorStore((s) => s.isSpaceDown);

  const mapPxW = useMemo(() => mapW * tileSize, [mapW, tileSize]);
  const mapPxH = useMemo(() => mapH * tileSize, [mapH, tileSize]);

  // Resize canvas to container
  useEffect(() => {
    const canvas = canvasRef.current!;
    const parent = canvas.parentElement!;
    const ro = new ResizeObserver(() => {
      const dpr = window.devicePixelRatio || 1;
      const rect = parent.getBoundingClientRect();
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      draw();
    });
    ro.observe(parent);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapW, mapH, tileSize, camera.offsetX, camera.offsetY, camera.zoom]);

  // draw loop (redraw on deps change)
  useEffect(() => {
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapW, mapH, tileSize, camera.offsetX, camera.offsetY, camera.zoom]);

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;

    // clear in screen space
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // map transform: screen -> world
    ctx.setTransform(
      camera.zoom * dpr,
      0,
      0,
      camera.zoom * dpr,
      camera.offsetX * dpr,
      camera.offsetY * dpr
    );

    // background
    ctx.fillRect(-100000, -100000, 200000, 200000);

    // map area
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#0b0f14";
    ctx.fillRect(0, 0, mapPxW, mapPxH);

    // grid
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1 / (camera.zoom * dpr);

    // vertical lines
    for (let x = 0; x <= mapW; x++) {
      const px = x * tileSize;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, mapPxH);
      ctx.stroke();
    }
    // horizontal lines
    for (let y = 0; y <= mapH; y++) {
      const py = y * tileSize;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(mapPxW, py);
      ctx.stroke();
    }

    // border
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.beginPath();
    ctx.rect(0, 0, mapPxW, mapPxH);
    ctx.stroke();
    ctx.restore();
  };

  // input: pan + zoom
  useEffect(() => {
    const canvas = canvasRef.current!;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      // pan only when space is held OR middle mouse
      const isMiddle = e.button === 1;
      if (!isSpaceDown && !isMiddle) return;

      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      setCamera({ offsetX: camera.offsetX + dx, offsetY: camera.offsetY + dy });
    };

    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        console.error("Failed to release pointer capture");
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const zoomFactor = Math.exp(-e.deltaY * 0.0015);
      const nextZoom = clamp(camera.zoom * zoomFactor, 0.25, 6);

      // zoom around mouse position:
      // keep world point under cursor stable
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      const worldX = (mx - camera.offsetX) / camera.zoom;
      const worldY = (my - camera.offsetY) / camera.zoom;

      const nextOffsetX = mx - worldX * nextZoom;
      const nextOffsetY = my - worldY * nextZoom;

      setCamera({ zoom: nextZoom, offsetX: nextOffsetX, offsetY: nextOffsetY });
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, [camera, isSpaceDown, setCamera]);

  return (
    <div style={{ width: "100%", height: "100%", position: "relative" }}>
      <canvas ref={canvasRef} />
      <div
        style={{
          position: "absolute",
          left: 12,
          top: 12,
          fontSize: 12,
          opacity: 0.8,
        }}
      >
        <div>Pan: Space + Drag (або middle mouse)</div>
        <div>Zoom: Wheel</div>
      </div>
    </div>
  );
}
