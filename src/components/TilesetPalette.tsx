import { useEffect, useRef, useState } from "react";
import { useEditorStore } from "../store/editorStore";

function clampInt(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v | 0));
}

export function TilesetPalette() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const tileset = useEditorStore((s) => s.tileset);
  const setTilesetImage = useEditorStore((s) => s.setTilesetImage);
  const setTilesetMeta = useEditorStore((s) => s.setTilesetMeta);
  const setTilesetTileSize = useEditorStore((s) => s.setTilesetTileSize);
  const selection = useEditorStore((s) => s.selection);
  const setSelection = useEditorStore((s) => s.setSelection);

  const [localTileW, setLocalTileW] = useState(tileset.tileW);
  const [localTileH, setLocalTileH] = useState(tileset.tileH);

  useEffect(() => {
    setLocalTileW(tileset.tileW);
    setLocalTileH(tileset.tileH);
  }, [tileset.tileW, tileset.tileH]);

  // load image
  useEffect(() => {
    if (!tileset.imageUrl) return;
    const img = new Image();
    img.src = tileset.imageUrl;
    img.onload = () => {
      imgRef.current = img;

      const cols = Math.floor(img.width / tileset.tileW);
      const rows = Math.floor(img.height / tileset.tileH);

      setTilesetMeta({ imgW: img.width, imgH: img.height, cols, rows });

      draw();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tileset.imageUrl, tileset.tileW, tileset.tileH]);

  // resize canvas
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
  }, [
    tileset.imageUrl,
    tileset.tileW,
    tileset.tileH,
    selection.x,
    selection.y,
    selection.w,
    selection.h,
  ]);

  useEffect(() => {
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    tileset.imageUrl,
    tileset.tileW,
    tileset.tileH,
    tileset.cols,
    tileset.rows,
    selection,
  ]);

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "rgba(255,255,255,0.04)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const img = imgRef.current;
    if (!img) {
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.font = `${12 * dpr}px system-ui`;
      ctx.fillText("Load tileset image…", 12 * dpr, 22 * dpr);
      return;
    }

    // Fit image into canvas (simple contain)
    const cw = canvas.width;
    const ch = canvas.height;
    const scale = Math.min(cw / img.width, ch / img.height);

    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const ox = (cw - drawW) / 2;
    const oy = (ch - drawH) / 2;

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, ox, oy, drawW, drawH);

    // grid overlay
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1;

    const tw = tileset.tileW * scale;
    const th = tileset.tileH * scale;

    for (let x = 0; x <= tileset.cols; x++) {
      const px = ox + x * tw;
      ctx.beginPath();
      ctx.moveTo(px, oy);
      ctx.lineTo(px, oy + drawH);
      ctx.stroke();
    }
    for (let y = 0; y <= tileset.rows; y++) {
      const py = oy + y * th;
      ctx.beginPath();
      ctx.moveTo(ox, py);
      ctx.lineTo(ox + drawW, py);
      ctx.stroke();
    }

    // selection rect
    ctx.strokeStyle = "rgba(0,200,255,0.95)";
    ctx.lineWidth = 2;

    const sx = ox + selection.x * tw;
    const sy = oy + selection.y * th;
    const sw = selection.w * tw;
    const sh = selection.h * th;

    ctx.strokeRect(sx, sy, sw, sh);
  };

  // selection interaction (drag select)
  useEffect(() => {
    const canvas = canvasRef.current!;
    let dragging = false;
    let startTx = 0;
    let startTy = 0;

    const getTileUnderMouse = (e: PointerEvent) => {
      const img = imgRef.current;
      if (!img) return null;

      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const mx = (e.clientX - rect.left) * dpr;
      const my = (e.clientY - rect.top) * dpr;

      const scale = Math.min(
        canvas.width / img.width,
        canvas.height / img.height
      );
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const ox = (canvas.width - drawW) / 2;
      const oy = (canvas.height - drawH) / 2;

      const localX = mx - ox;
      const localY = my - oy;
      if (localX < 0 || localY < 0 || localX >= drawW || localY >= drawH)
        return null;

      const tx = Math.floor(localX / (tileset.tileW * scale));
      const ty = Math.floor(localY / (tileset.tileH * scale));

      return {
        tx: clampInt(tx, 0, Math.max(0, tileset.cols - 1)),
        ty: clampInt(ty, 0, Math.max(0, tileset.rows - 1)),
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const hit = getTileUnderMouse(e);
      if (!hit) return;
      dragging = true;
      startTx = hit.tx;
      startTy = hit.ty;
      setSelection({ x: hit.tx, y: hit.ty, w: 1, h: 1 });
      canvas.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const hit = getTileUnderMouse(e);
      if (!hit) return;

      const x0 = Math.min(startTx, hit.tx);
      const y0 = Math.min(startTy, hit.ty);
      const x1 = Math.max(startTx, hit.tx);
      const y1 = Math.max(startTy, hit.ty);

      setSelection({ x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
    };

    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        console.error("Failed to release pointer capture");
      }
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);

    return () => {
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
    };
  }, [tileset.tileW, tileset.tileH, tileset.cols, tileset.rows, setSelection]);

  const onPickFile = (file: File | null) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setTilesetImage(url);
  };

  const applyTileSize = () => {
    setTilesetTileSize(localTileW, localTileH);
    // після зміни — cols/rows перерахуються onload (або draw)
    const img = imgRef.current;
    if (img) {
      const cols = Math.floor(img.width / localTileW);
      const rows = Math.floor(img.height / localTileH);
      setTilesetMeta({ cols, rows });
      setSelection({ x: 0, y: 0, w: 1, h: 1 });
    }
  };

  return (
    <div
      className="panel"
      style={{ height: "100%", display: "flex", flexDirection: "column" }}
    >
      <div className="panelHeader">
        <div className="panelTitle">Tileset</div>
        <label className="btn">
          Load
          <input
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      <div className="row" style={{ gap: 8, padding: 10 }}>
        <div className="field">
          <div className="label">Tile W</div>
          <input
            className="input"
            type="number"
            value={localTileW}
            onChange={(e) => setLocalTileW(+e.target.value)}
          />
        </div>
        <div className="field">
          <div className="label">Tile H</div>
          <input
            className="input"
            type="number"
            value={localTileH}
            onChange={(e) => setLocalTileH(+e.target.value)}
          />
        </div>
        <button className="btn" onClick={applyTileSize}>
          Apply
        </button>
      </div>

      <div style={{ padding: "0 10px 10px", fontSize: 12, opacity: 0.8 }}>
        {tileset.imageUrl
          ? `Image: ${tileset.imgW}×${tileset.imgH} | Grid: ${tileset.cols}×${tileset.rows} | Selection: (${selection.x},${selection.y}) ${selection.w}×${selection.h}`
          : "No tileset loaded"}
      </div>

      <div style={{ flex: 1, minHeight: 140, padding: 10 }}>
        <div className="canvasFrame">
          <canvas ref={canvasRef} />
        </div>
      </div>
    </div>
  );
}
