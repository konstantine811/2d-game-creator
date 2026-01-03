import { create } from "zustand";

export type Layer = {
  id: string;
  name: string;
  visible: boolean;
};

export type Camera = {
  offsetX: number; // screen space translate
  offsetY: number;
  zoom: number; // scale
};

export type Tileset = {
  imageUrl: string | null;
  tileW: number;
  tileH: number;
  cols: number; // computed when image loaded
  rows: number; // computed when image loaded
  imgW: number;
  imgH: number;
};

export type TileSelection = {
  x: number; // tile coords in tileset
  y: number;
  w: number; // in tiles
  h: number;
};

type EditorState = {
  // map params
  mapW: number; // in tiles
  mapH: number; // in tiles
  tileSize: number; // in px for map grid

  // camera
  camera: Camera;
  isSpaceDown: boolean;

  // layers
  layers: Layer[];
  activeLayerId: string;

  // tileset
  tileset: Tileset;
  selection: TileSelection;

  // actions
  setMapSize: (w: number, h: number) => void;
  setTileSize: (size: number) => void;

  setCamera: (patch: Partial<Camera>) => void;
  setSpaceDown: (v: boolean) => void;

  addLayer: () => void;
  removeLayer: (id: string) => void;
  renameLayer: (id: string, name: string) => void;
  toggleLayer: (id: string) => void;
  setActiveLayer: (id: string) => void;

  setTilesetImage: (url: string | null) => void;
  setTilesetMeta: (meta: Partial<Tileset>) => void;
  setTilesetTileSize: (w: number, h: number) => void;
  setSelection: (sel: TileSelection) => void;
};

const uid = () => Math.random().toString(16).slice(2);

export const useEditorStore = create<EditorState>((set, get) => ({
  mapW: 40,
  mapH: 30,
  tileSize: 32,

  camera: { offsetX: 40, offsetY: 40, zoom: 1 },
  isSpaceDown: false,

  layers: [
    { id: "layer-1", name: "Island", visible: true },
    { id: "layer-2", name: "Water", visible: true },
  ],
  activeLayerId: "layer-1",

  tileset: {
    imageUrl: null,
    tileW: 16,
    tileH: 16,
    cols: 0,
    rows: 0,
    imgW: 0,
    imgH: 0,
  },

  selection: { x: 0, y: 0, w: 1, h: 1 },

  setMapSize: (w, h) => set({ mapW: Math.max(1, w), mapH: Math.max(1, h) }),
  setTileSize: (size) => set({ tileSize: Math.max(4, size) }),

  setCamera: (patch) => set({ camera: { ...get().camera, ...patch } }),
  setSpaceDown: (v) => set({ isSpaceDown: v }),

  addLayer: () =>
    set((s) => {
      const id = `layer-${uid()}`;
      return {
        layers: [
          { id, name: `Layer ${s.layers.length + 1}`, visible: true },
          ...s.layers,
        ],
        activeLayerId: id,
      };
    }),

  removeLayer: (id) =>
    set((s) => {
      const next = s.layers.filter((l) => l.id !== id);
      const active =
        s.activeLayerId === id ? next[0]?.id ?? "" : s.activeLayerId;
      return { layers: next, activeLayerId: active };
    }),

  renameLayer: (id, name) =>
    set((s) => ({
      layers: s.layers.map((l) => (l.id === id ? { ...l, name } : l)),
    })),

  toggleLayer: (id) =>
    set((s) => ({
      layers: s.layers.map((l) =>
        l.id === id ? { ...l, visible: !l.visible } : l
      ),
    })),

  setActiveLayer: (id) => set({ activeLayerId: id }),

  setTilesetImage: (url) =>
    set((s) => ({
      tileset: {
        ...s.tileset,
        imageUrl: url,
        cols: 0,
        rows: 0,
        imgW: 0,
        imgH: 0,
      },
    })),

  setTilesetMeta: (meta) =>
    set((s) => ({ tileset: { ...s.tileset, ...meta } })),

  setTilesetTileSize: (w, h) =>
    set((s) => ({
      tileset: { ...s.tileset, tileW: Math.max(1, w), tileH: Math.max(1, h) },
    })),

  setSelection: (sel) => set({ selection: sel }),
}));
