"use client";

import { useRef, useCallback, useEffect, useLayoutEffect, useState } from "react";
import Map, {
  Layer,
  Source,
  Marker,
  type MapRef,
  type MapMouseEvent,
} from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import type { StyleSpecification } from "maplibre-gl";
import { bbox } from "@turf/turf";
import type { Boundary } from "@/lib/boundaries";
import boundaryIds from "@/data/boundary-ids.json";
import stateVisualBounds from "@/data/state-visual-bounds.json";
import type { Round } from "@/lib/types";
import OutlineMap from "./OutlineMap";

const HOME_CENTER: [number, number] = [-100, 38];
const HOME_ZOOM = 1.1;
function homeZoom(frame: HTMLDivElement | null) {
  if (!frame) return HOME_ZOOM;
  const side = Math.min(frame.clientWidth, frame.clientHeight);
  return side > 0 ? Math.max(0.25, Math.min(2.7, HOME_ZOOM + Math.log2(side / 393))) : HOME_ZOOM;
}
const GLOBE_STYLE: StyleSpecification = {
  version: 8,
  projection: { type: "globe" },
  sky: { "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 0.95, 4, 0.7, 7, 0] },
  sources: {
    earth: {
      type: "raster", tileSize: 256, maxzoom: 2,
      tiles: ["/blue-marble/{z}/{x}/{y}.jpg"],
      attribution: '<a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/" target="_blank" rel="noopener noreferrer">NASA Blue Marble imagery</a>',
    },
    detail: {
      type: "raster", tileSize: 256, minzoom: 3, maxzoom: 8,
      tiles: ["https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg"],
    },
    aerial: {
      type: "raster", tileSize: 256, minzoom: 10, maxzoom: 16,
      tiles: ["https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}?blankTile=false"],
      attribution: '<a href="https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer" target="_blank" rel="noopener noreferrer">USDA / USGS The National Map: Orthoimagery</a>',
    },
  },
  layers: [{ id: "earth-imagery", type: "raster", source: "earth", paint: {
    "raster-fade-duration": 150, "raster-contrast": 0.08, "raster-saturation": -0.12,
  } }, { id: "earth-detail", type: "raster", source: "detail", minzoom: 2.75, paint: {
    "raster-fade-duration": 150, "raster-contrast": 0.08, "raster-saturation": -0.12,
  } }, { id: "aerial-detail", type: "raster", source: "aerial", minzoom: 9,
    paint: {
      "raster-opacity": ["interpolate", ["linear"], ["zoom"], 9, 0, 10.5, 1],
      "raster-fade-duration": 200,
    },
  }],
};

interface GuessPin {
  lat: number;
  lng: number;
}

interface Props {
  round: Round | null;
  phase: "guessing" | "result" | "idle" | "complete";
  onGuess: (lat: number, lng: number) => void;
  guessPin: GuessPin | null;
  boundary: Boundary | null;
  boundaryTarget?: [number, number];
  showStateBorders?: boolean;
  quizView?: { zoom: number; still: string };
}

export default function Map3D({ round, phase, onGuess, guessPin, boundary, boundaryTarget, showStateBorders = false, quizView }: Props) {
  const stateId = round?.type === "state"
    ? boundaryIds[`state:${round.answer}` as keyof typeof boundaryIds]
    : undefined;
  const revealedStateId = phase === "result" ? stateId : undefined;
  const mapRef = useRef<MapRef>(null);
  const mapFrame = useRef<HTMLDivElement>(null);
  const satelliteReady = useRef(false);
  const [outline, setOutline] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [readyStill, setReadyStill] = useState<string>();
  useEffect(() => {
    if (outline) return;
    const timer = setTimeout(() => { if (!satelliteReady.current) setOutline(true); }, 16000);
    return () => clearTimeout(timer);
  }, [outline]);
  useEffect(() => {
    if (outline || !mapFrame.current || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => mapRef.current?.resize());
    observer.observe(mapFrame.current);
    return () => observer.disconnect();
  }, [outline]);

  const focusRound = useCallback(() => {
    if (!quizView || !round) return;
    mapRef.current?.jumpTo({ center: [round.lng, round.lat], zoom: quizView.zoom, pitch: 0, bearing: 0 });
  }, [quizView, round]);

  useLayoutEffect(focusRound, [focusRound]);

  const resetGlobe = useCallback(() => {
    mapRef.current?.flyTo({
      center: HOME_CENTER, zoom: homeZoom(mapFrame.current), pitch: 0, bearing: 0, duration: 650,
    });
  }, []);

  const handleClick = useCallback(
    (e: MapMouseEvent) => {
      if (quizView || phase !== "guessing" || !satelliteReady.current || !e.target.transform.isPointOnMapSurface(e.point)) return;
      const position = e.lngLat.wrap();
      onGuess(position.lat, position.lng);
    },
    [phase, onGuess, quizView]
  );

  // Fly to correct answer when result is shown
  useEffect(() => {
    if (quizView) return;
    if (phase === "result" && round && mapRef.current) {
      if (boundary) {
        const visualBounds = stateId && stateVisualBounds[stateId as keyof typeof stateVisualBounds];
        const [west, south, east, north] = visualBounds || bbox(boundary);
        // A boundary spanning the antimeridian has a wide conventional bounding box.
        if (east - west < 180) {
          mapRef.current.fitBounds([[west, south], [east, north]], {
            padding: 35, maxZoom: 9, pitch: 0, duration: 1200,
          });
          return;
        }
      }
      mapRef.current.flyTo({
        center: [round.lng, round.lat],
        zoom: boundary ? 3 : 5,
        pitch: 0,
        duration: 1200,
      });
    }
    if (phase === "guessing") resetGlobe();
  }, [phase, round, boundary, resetGlobe, stateId, quizView]);

  // Arc GeoJSON between guess and answer
  const target = boundary ? boundaryTarget : round && ([round.lng, round.lat] as const);
  const arcGeoJson =
    phase === "result" && guessPin && target
      ? buildArc(guessPin.lng, guessPin.lat, target[0], target[1])
      : null;

  if (outline && quizView) return <div className="relative h-full w-full bg-slate-900">
    {/* eslint-disable-next-line @next/next/no-img-element -- USGS export is a fixed-size aerial clue. */}
    <img src={quizView.still} alt="Unlabeled aerial view for this round" className="h-full w-full object-cover" />
    <a href="https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer" target="_blank" rel="noreferrer"
      className="absolute bottom-1 right-1 rounded bg-black/75 px-2 py-1 text-[10px] text-white">USGS imagery</a>
  </div>;
  if (outline) return <div className="relative h-full w-full">
    <OutlineMap round={round} phase={phase} onGuess={onGuess} guessPin={guessPin} boundary={boundary} boundaryTarget={boundaryTarget} showInsetLabels={!showStateBorders} />
    <button type="button" className="absolute bottom-2 right-10 z-10 min-h-10 rounded-lg bg-slate-950/90 px-3 text-xs text-white" onClick={() => {
      satelliteReady.current = false;
      setLoaded(false);
      setOutline(false);
    }}>Try globe</button>
  </div>;

  return (
    <div ref={mapFrame} className="relative h-full w-full bg-[#070c18]">
      <Map
        ref={mapRef}
        attributionControl={{ compact: true }}
        initialViewState={{
          longitude: quizView && round ? round.lng : HOME_CENTER[0],
          latitude: quizView && round ? round.lat : HOME_CENTER[1],
          zoom: quizView?.zoom ?? HOME_ZOOM,
          pitch: 0,
          bearing: 0,
        }}
        minZoom={-0.1}
        maxZoom={15}
        mapStyle={GLOBE_STYLE}
        interactive={!quizView}
        dragRotate={false}
        touchPitch={false}
        maxPitch={0}
        cursor={!quizView && phase === "guessing" ? "crosshair" : "default"}
        onLoad={(event) => {
          if (phase === "guessing" && !quizView) event.target.jumpTo({ center: HOME_CENTER, zoom: homeZoom(mapFrame.current) });
          satelliteReady.current = true;
          setLoaded(true);
          if (quizView) focusRound();
          event.target.touchZoomRotate?.disableRotation();
        }}
        onIdle={(event) => {
          if (!quizView || !round) return;
          const center = event.target.getCenter();
          if (Math.abs(center.lng - round.lng) < 1e-6 && Math.abs(center.lat - round.lat) < 1e-6
              && Math.abs(event.target.getZoom() - quizView.zoom) < 1e-6) setReadyStill(quizView.still);
        }}
        onError={(event) => {
          const message = event.error?.message ?? "";
          if (/webgl|gl context/i.test(message)) setOutline(true);
          if (quizView && ("sourceId" in event && event.sourceId === "aerial")) setOutline(true);
        }}
        onClick={handleClick}
        style={{ width: "100%", height: "100%" }}
      >
        {(showStateBorders || revealedStateId) && (
          <Source id="state-cartography" type="geojson" data="/states-outline.geojson"
            attribution="State outlines: U.S. Census Bureau">
            {showStateBorders && <Layer id="states-easy-border-halo" type="line" layout={{ "line-join": "round" }} paint={{
              "line-color": "#071321", "line-opacity": 0.8,
              "line-width": ["interpolate", ["linear"], ["zoom"], 0, 2.2, 4, 3.2, 9, 4.5],
            }} />}
            {showStateBorders && <Layer id="states-easy-border-line" type="line" layout={{ "line-join": "round" }} paint={{
              "line-color": "#f1f6ff", "line-opacity": 0.85,
              "line-width": ["interpolate", ["linear"], ["zoom"], 0, 0.85, 4, 1.3, 9, 2],
            }} />}
            {revealedStateId && <Layer id="state-answer-fill" type="fill"
              filter={["==", ["get", "fips"], revealedStateId]}
              paint={{ "fill-color": "#22c55e", "fill-opacity": 0.22 }} />}
            {revealedStateId && <Layer id="state-answer-outline" type="line"
              filter={["==", ["get", "fips"], revealedStateId]}
              layout={{ "line-join": "round" }}
              paint={{ "line-color": "#4ade80", "line-width": 2.6 }} />}
          </Source>
        )}
        {phase === "result" && boundary && !revealedStateId && (
          <Source id="answer-boundary" type="geojson" data={boundary}>
            <Layer id="answer-fill" type="fill" paint={{ "fill-color": "#22c55e", "fill-opacity": 0.2 }} />
            <Layer id="answer-outline" type="line" paint={{ "line-color": "#4ade80", "line-width": 3 }} />
          </Source>
        )}

        {/* Arc line between guess and correct answer */}
        {arcGeoJson && (
          <Source id="arc" type="geojson" data={arcGeoJson}>
            <Layer
              id="arc-line"
              type="line"
              paint={{
                "line-color": "#facc15",
                "line-width": 2,
                "line-opacity": 0.9,
                "line-dasharray": [2, 1],
              }}
            />
          </Source>
        )}

        {/* Guess pin */}
        {guessPin && (
          <Marker longitude={guessPin.lng} latitude={guessPin.lat}>
            <div className="flex flex-col items-center -translate-y-full">
              <div className="w-4 h-4 rounded-full bg-blue-400 border-2 border-white shadow-lg" />
              <div className="w-0.5 h-4 bg-blue-400" />
            </div>
          </Marker>
        )}

        {/* Correct answer marker (shown in result phase) */}
        {phase === "result" && round && !boundary && (
          <Marker longitude={round.lng} latitude={round.lat}>
            <div className="flex flex-col items-center -translate-y-full">
              <div className="px-2 py-0.5 rounded text-xs font-bold bg-green-500 text-white shadow mb-1 whitespace-nowrap">
                {round.answer}
              </div>
              <div className="w-4 h-4 rounded-full bg-green-400 border-2 border-white shadow-lg animate-pulse" />
              <div className="w-0.5 h-4 bg-green-400" />
            </div>
          </Marker>
        )}
      </Map>

      {quizView && readyStill !== quizView.still && (
        <div className="absolute inset-0 z-10 bg-[#070c18]">
          {/* eslint-disable-next-line @next/next/no-img-element -- Show the current clue while its satellite tiles resolve. */}
          <img key={quizView.still} src={quizView.still} alt="Unlabeled aerial view for this round" className="h-full w-full object-cover" />
          <a href="https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer" target="_blank" rel="noreferrer"
            className="absolute bottom-1 right-1 rounded bg-black/75 px-2 py-1 text-[10px] text-white">USGS imagery</a>
        </div>
      )}
      {!quizView && !loaded && <div className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-slate-200" role="status">Loading globe…</div>}
      {/* Crosshair hint */}
      {!quizView && phase === "guessing" && (
        <div className="absolute bottom-11 sm:bottom-4 left-1/2 -translate-x-1/2 bg-black/75 whitespace-nowrap text-white text-xs sm:text-sm px-3 py-1.5 rounded-full pointer-events-none">
          Drag to spin · Zoom in · Tap to guess
        </div>
      )}
    </div>
  );
}

/** Build a curved arc GeoJSON between two points */
function buildArc(
  lng1: number,
  lat1: number,
  lng2: number,
  lat2: number,
  steps = 50
): GeoJSON.Feature<GeoJSON.LineString> {
  const coords: [number, number][] = [];
  const longitudeChange = ((lng2 - lng1 + 180) % 360 + 360) % 360 - 180;
  const curvature = Math.min(3, Math.hypot(longitudeChange, lat2 - lat1) / 6);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lng = lng1 + longitudeChange * t;
    const lat = lat1 + (lat2 - lat1) * t;
    const arc = Math.sin(Math.PI * t) * curvature;
    coords.push([lng, lat + arc]);
  }
  return {
    type: "Feature",
    geometry: { type: "LineString", coordinates: coords },
    properties: {},
  };
}
