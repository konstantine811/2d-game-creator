import { useEffect } from "react";
import { MapCanvas } from "./components/MapCanvas";
import { LayersPanel } from "./components/LayersPanel";
import { TilesetPalette } from "./components/TilesetPalette";
import { useEditorStore } from "./store/editorStore";
import "./index.css";

export default function App() {
  const mapW = useEditorStore((s) => s.mapW);
  const mapH = useEditorStore((s) => s.mapH);
  const tileSize = useEditorStore((s) => s.tileSize);
  const setMapSize = useEditorStore((s) => s.setMapSize);
  const setTileSize = useEditorStore((s) => s.setTileSize);
  const setSpaceDown = useEditorStore((s) => s.setSpaceDown);

  // Space key handling for pan
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpaceDown(true);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpaceDown(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [setSpaceDown]);

  return (
    <div className="app">
      <div className="topbar">
        <div className="brand">Tile Editor (MVP)</div>

        <div className="controls">
          <div className="field">
            <div className="label">Map W</div>
            <input
              className="input"
              type="number"
              value={mapW}
              onChange={(e) => setMapSize(+e.target.value, mapH)}
            />
          </div>
          <div className="field">
            <div className="label">Map H</div>
            <input
              className="input"
              type="number"
              value={mapH}
              onChange={(e) => setMapSize(mapW, +e.target.value)}
            />
          </div>
          <div className="field">
            <div className="label">Tile px</div>
            <input
              className="input"
              type="number"
              value={tileSize}
              onChange={(e) => setTileSize(+e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="layout">
        <div className="main">
          <MapCanvas />
        </div>

        <div className="sidebar">
          <div style={{ flex: "0 0 auto" }}>
            <LayersPanel />
          </div>
          <div style={{ flex: 1, minHeight: 260 }}>
            <TilesetPalette />
          </div>
        </div>
      </div>
    </div>
  );
}
