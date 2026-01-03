import { useEditorStore } from "../store/editorStore";

export function LayersPanel() {
  const layers = useEditorStore((s) => s.layers);
  const activeLayerId = useEditorStore((s) => s.activeLayerId);
  const addLayer = useEditorStore((s) => s.addLayer);
  const removeLayer = useEditorStore((s) => s.removeLayer);
  const renameLayer = useEditorStore((s) => s.renameLayer);
  const toggleLayer = useEditorStore((s) => s.toggleLayer);
  const setActiveLayer = useEditorStore((s) => s.setActiveLayer);

  return (
    <div className="panel">
      <div className="panelHeader">
        <div className="panelTitle">Layers</div>
        <button className="btn" onClick={addLayer}>
          + Add
        </button>
      </div>

      <div className="layerList">
        {layers.map((l) => (
          <div
            key={l.id}
            className={`layerRow ${l.id === activeLayerId ? "active" : ""}`}
            onClick={() => setActiveLayer(l.id)}
          >
            <button
              className="iconBtn"
              onClick={(e) => {
                e.stopPropagation();
                toggleLayer(l.id);
              }}
              title={l.visible ? "Hide layer" : "Show layer"}
            >
              {l.visible ? "👁️" : "🚫"}
            </button>

            <input
              className="layerName"
              value={l.name}
              onChange={(e) => renameLayer(l.id, e.target.value)}
              onClick={(e) => e.stopPropagation()}
            />

            <button
              className="iconBtn"
              onClick={(e) => {
                e.stopPropagation();
                removeLayer(l.id);
              }}
              title="Remove layer"
            >
              🗑️
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
