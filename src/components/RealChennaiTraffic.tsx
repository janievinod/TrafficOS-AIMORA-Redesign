import React, { useEffect, useMemo, useRef, useState } from "react";
import chennaiData from "../data/chennai.json";

type TrajectoryPoint = {
  t: number;
  id: number | string;
  type: string;
  x: number;
  y: number;
};

type Trajectory = {
  id: number | string;
  type: string;
  points: TrajectoryPoint[];
};

type VehicleSpritePosition = {
  type: string;
  x: number;
  y: number;
  heading: number;
  color: string;
};

type VehicleDimensions = {
  length: number;
  width: number;
};

const FALLBACK_COLORS = [
  "#38bdf8",
  "#f59e0b",
  "#34d399",
  "#f43f5e",
  "#a78bfa",
  "#fb7185",
  "#22d3ee",
  "#eab308",
];

const TYPE_COLORS: Record<string, string> = {
  car: "#38bdf8",
  bike: "#34d399",
  bus: "#f59e0b",
  truck: "#f43f5e",
  auto: "#a78bfa",
  lcv: "#22d3ee",
};

const VEHICLE_DIMENSIONS: Record<string, VehicleDimensions> = {
  bike: { length: 23, width: 9 },
  motorcycle: { length: 23, width: 9 },
  motorbike: { length: 23, width: 9 },
  car: { length: 30, width: 14 },
  auto: { length: 25, width: 15 },
  "auto-rickshaw": { length: 25, width: 15 },
  bus: { length: 48, width: 16 },
  truck: { length: 44, width: 17 },
  lcv: { length: 37, width: 15 },
};

const VEHICLE_SPRITE_CACHE = new Map<string, HTMLCanvasElement>();

function normalizedType(type: string): string {
  return type.toLowerCase().replace(/[\s_-]/g, "");
}

function vehicleDimensions(type: string): VehicleDimensions {
  return VEHICLE_DIMENSIONS[normalizedType(type)] ?? { length: 30, width: 14 };
}

function isTrajectoryActive(points: TrajectoryPoint[], time: number): boolean {
  if (points.length < 2) return false;
  const first = points[0].t;
  const last = points[points.length - 1].t;
  return time >= first && time < last;
}

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.quadraticCurveTo(x + width, y, x + width, y + r);
  context.lineTo(x + width, y + height - r);
  context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  context.lineTo(x + r, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - r);
  context.lineTo(x, y + r);
  context.quadraticCurveTo(x, y, x + r, y);
  context.closePath();
}

function drawVehicleSprite(
  context: CanvasRenderingContext2D,
  vehicle: VehicleSpritePosition,
): void {
  const sprite = getVehicleSprite(vehicle.type, vehicle.color);
  context.save();
  context.translate(vehicle.x, vehicle.y);
  context.rotate(vehicle.heading);
  if (sprite) {
    context.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
  } else {
    drawVehicleArtwork(context, vehicle.type, vehicle.color);
  }
  context.restore();
}

function getVehicleSprite(type: string, color: string): HTMLCanvasElement | null {
  const key = `${normalizedType(type)}:${color}`;
  const cached = VEHICLE_SPRITE_CACHE.get(key);
  if (cached) return cached;

  const { length, width } = vehicleDimensions(type);
  const padding = 8;
  const sprite = document.createElement("canvas");
  sprite.width = Math.ceil(length + padding * 2);
  sprite.height = Math.ceil(width + padding * 2);
  const context = sprite.getContext("2d");
  if (!context) return null;
  context.translate(sprite.width / 2, sprite.height / 2);
  drawVehicleArtwork(context, type, color);
  VEHICLE_SPRITE_CACHE.set(key, sprite);
  return sprite;
}

function drawVehicleArtwork(context: CanvasRenderingContext2D, type: string, color: string): void {
  const { length, width } = vehicleDimensions(type);
  const halfLength = length / 2;
  const halfWidth = width / 2;
  const shape = normalizedType(type);

  if (shape === "bike" || shape === "motorcycle" || shape === "motorbike") {
    context.fillStyle = "#080d16";
    context.beginPath();
    context.ellipse(-halfLength * 0.66, 0, 3.7, 2.6, 0, 0, Math.PI * 2);
    context.ellipse(halfLength * 0.66, 0, 3.7, 2.6, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#cbd5e1";
    context.lineWidth = 1.2;
    context.beginPath();
    context.moveTo(-halfLength * 0.66, 0);
    context.lineTo(-1, 0);
    context.lineTo(halfLength * 0.66, 0);
    context.stroke();
    context.fillStyle = color;
    roundedRect(context, -3.5, -halfWidth * 0.56, 8, halfWidth * 1.12, 2.5);
    context.fill();
    context.fillStyle = "#e2e8f0";
    context.beginPath();
    context.arc(1.7, 0, 2.3, 0, Math.PI * 2);
    context.fill();
    return;
  }

  context.fillStyle = "#070b12";
  roundedRect(context, -halfLength * 0.46, -halfWidth - 1.2, length * 0.83, 3.2, 1.4);
  context.fill();
  roundedRect(context, -halfLength * 0.46, halfWidth - 1.8, length * 0.83, 3.2, 1.4);
  context.fill();

  context.fillStyle = "#020617";
  roundedRect(context, -halfLength, -halfWidth, length, width, Math.min(5, width * 0.32));
  context.fill();

  context.fillStyle = color;
  if (shape === "auto" || shape === "autorickshaw") {
    context.beginPath();
    context.moveTo(-halfLength * 0.92, -halfWidth * 0.68);
    context.lineTo(halfLength * 0.38, -halfWidth * 0.7);
    context.lineTo(halfLength, 0);
    context.lineTo(halfLength * 0.38, halfWidth * 0.7);
    context.lineTo(-halfLength * 0.92, halfWidth * 0.68);
    context.closePath();
    context.fill();
    context.fillStyle = "#123342";
    roundedRect(context, -halfLength * 0.6, -halfWidth * 0.52, length * 0.51, width * 1.04, 3);
    context.fill();
    context.strokeStyle = "#d1fae5";
    context.lineWidth = 0.8;
    context.beginPath();
    context.moveTo(-halfLength * 0.03, -halfWidth * 0.48);
    context.lineTo(-halfLength * 0.03, halfWidth * 0.48);
    context.stroke();
    context.fillStyle = "#111827";
    context.beginPath();
    context.arc(-halfLength * 0.62, halfWidth * 0.83, 2.1, 0, Math.PI * 2);
    context.arc(halfLength * 0.62, 0, 2.1, 0, Math.PI * 2);
    context.fill();
  } else if (shape === "bus") {
    roundedRect(context, -halfLength, -halfWidth, length, width, 3.5);
    context.fill();
    context.fillStyle = "#10283b";
    for (let index = 0; index < 5; index += 1) {
      roundedRect(context, -halfLength * 0.78 + index * length * 0.155, -halfWidth * 0.66, length * 0.105, width * 1.32, 1.2);
      context.fill();
    }
    context.fillStyle = "#dbeafe";
    roundedRect(context, halfLength * 0.69, -halfWidth * 0.58, length * 0.15, width * 1.16, 1.2);
    context.fill();
  } else if (shape === "truck") {
    context.fillStyle = color;
    roundedRect(context, -halfLength, -halfWidth, length * 0.58, width, 2);
    context.fill();
    roundedRect(context, length * 0.08, -halfWidth * 0.82, length * 0.34, width * 1.64, 3);
    context.fill();
    context.fillStyle = "#123044";
    roundedRect(context, length * 0.12, -halfWidth * 0.58, length * 0.23, width * 1.16, 2);
    context.fill();
  } else if (shape === "lcv") {
    roundedRect(context, -halfLength, -halfWidth, length * 0.58, width, 2.5);
    context.fill();
    roundedRect(context, length * 0.08, -halfWidth * 0.82, length * 0.34, width * 1.64, 3);
    context.fill();
    context.fillStyle = "#153248";
    roundedRect(context, length * 0.12, -halfWidth * 0.57, length * 0.22, width * 1.14, 2);
    context.fill();
  } else {
    roundedRect(context, -halfLength, -halfWidth, length, width, 4.5);
    context.fill();
    context.fillStyle = "#10283b";
    context.beginPath();
    context.moveTo(-halfLength * 0.44, -halfWidth * 0.8);
    context.lineTo(halfLength * 0.36, -halfWidth * 0.8);
    context.lineTo(halfLength * 0.7, -halfWidth * 0.38);
    context.lineTo(halfLength * 0.7, halfWidth * 0.38);
    context.lineTo(halfLength * 0.36, halfWidth * 0.8);
    context.lineTo(-halfLength * 0.44, halfWidth * 0.8);
    context.closePath();
    context.fill();
    context.fillStyle = "#dbeafe";
    roundedRect(context, halfLength * 0.46, -halfWidth * 0.43, length * 0.2, width * 0.86, 2);
    context.fill();
  }

  context.fillStyle = "#f8fafc";
  roundedRect(context, halfLength - 2.4, -halfWidth * 0.73, 1.6, Math.max(2, width * 0.25), 0.7);
  context.fill();
  roundedRect(context, halfLength - 2.4, halfWidth * 0.48, 1.6, Math.max(2, width * 0.25), 0.7);
  context.fill();
  context.fillStyle = "#fb7185";
  roundedRect(context, -halfLength + 1, -halfWidth * 0.72, 1.5, Math.max(2, width * 0.24), 0.6);
  context.fill();
  roundedRect(context, -halfLength + 1, halfWidth * 0.48, 1.5, Math.max(2, width * 0.24), 0.6);
  context.fill();
}

function VehicleTypeIcon({ type, color }: { type: string; color: string }): React.JSX.Element {
  const shape = normalizedType(type);
  return (
    <svg className="chennai-vehicle-icon" viewBox="0 0 56 24" aria-hidden="true">
      {shape === "bike" || shape === "motorcycle" || shape === "motorbike" ? (
        <>
          <circle cx="12" cy="17" r="3" fill="#080d16" stroke="#94a3b8" />
          <circle cx="43" cy="17" r="3" fill="#080d16" stroke="#94a3b8" />
          <path d="M12 17h12l8-6 11 6" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="27" cy="9" r="3" fill={color} />
        </>
      ) : shape === "auto" || shape === "autorickshaw" ? (
        <>
          <circle cx="14" cy="19" r="3" fill="#080d16" /><circle cx="43" cy="19" r="3" fill="#080d16" />
          <path d="M8 16V9h24l12 6v2H9z" fill={color} stroke="#dbeafe" strokeWidth=".8" />
          <path d="M18 10h11v6H18zM31 10h4l7 5H31z" fill="#123342" />
        </>
      ) : shape === "bus" ? (
        <>
          <rect x="4" y="5" width="48" height="14" rx="3" fill={color} stroke="#dbeafe" strokeWidth=".8" />
          {[10, 18, 26, 34, 42].map((x) => <rect key={x} x={x} y="7" width="5" height="10" rx="1" fill="#10283b" />)}
        </>
      ) : shape === "truck" ? (
        <>
          <rect x="4" y="5" width="31" height="14" rx="2" fill={color} stroke="#dbeafe" strokeWidth=".8" />
          <path d="M37 8h8l6 6v5H37z" fill={color} stroke="#dbeafe" strokeWidth=".8" />
          <path d="M40 9h4l5 5h-9z" fill="#123044" />
          <path d="M8 8h22M8 11h22M8 14h22" stroke="#f8fafc55" strokeWidth=".7" />
          <circle cx="15" cy="19" r="2.5" fill="#080d16" /><circle cx="44" cy="19" r="2.5" fill="#080d16" />
        </>
      ) : shape === "lcv" ? (
        <>
          <path d="M5 8a3 3 0 0 1 3-3h21v14H5z" fill={color} stroke="#dbeafe" strokeWidth=".8" />
          <path d="M31 8h12l8 6v5H31z" fill={color} stroke="#dbeafe" strokeWidth=".8" />
          <path d="M35 9h7l5 5H35z" fill="#123044" />
          <circle cx="15" cy="19" r="2.5" fill="#080d16" /><circle cx="44" cy="19" r="2.5" fill="#080d16" />
        </>
      ) : (
        <>
          <rect x="5" y="5" width="46" height="14" rx="5" fill={color} stroke="#dbeafe" strokeWidth=".8" />
          <path d="M19 7h17l6 5v5H15v-5z" fill="#10283b" />
          <path d="M36 8v4h5" fill="none" stroke="#7dd3fc" strokeWidth="1" />
          <circle cx="16" cy="19" r="2.5" fill="#080d16" /><circle cx="41" cy="19" r="2.5" fill="#080d16" />
        </>
      )}
    </svg>
  );
}

function formatTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const minutes = Math.floor(safe / 60);
  const remainder = safe - minutes * 60;
  return `${minutes}:${remainder.toFixed(1).padStart(4, "0")}`;
}

function titleCase(value: string): string {
  return value
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function vehicleTypeName(value: string): string {
  const type = normalizedType(value);
  if (type === "auto" || type === "autorickshaw") return "Auto-rickshaw";
  if (type === "lcv") return "LCV";
  return titleCase(value);
}

export default function RealChennaiTraffic(): React.JSX.Element {
  const data = chennaiData as TrajectoryPoint[];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const currentTimeRef = useRef(0);
  const speedRef = useRef(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [resizeVersion, setResizeVersion] = useState(0);

  const trajectories = useMemo(() => {
    const grouped = new Map<number | string, TrajectoryPoint[]>();
    data.forEach((point) => {
      const points = grouped.get(point.id);
      if (points) points.push(point);
      else grouped.set(point.id, [point]);
    });
    return Array.from(grouped.entries()).map(([id, points]) => ({
      id,
      type: points[0]?.type ?? "unknown",
      points: points.slice().sort((a, b) => a.t - b.t),
    })) as Trajectory[];
  }, [data]);

  const duration = useMemo(
    () => data.reduce((maximum, point) => Math.max(maximum, point.t), 0),
    [data],
  );

  const coordinateBounds = useMemo(() => data.reduce(
    (bounds, point) => ({
      minX: Math.min(bounds.minX, point.x),
      maxX: Math.max(bounds.maxX, point.x),
      minY: Math.min(bounds.minY, point.y),
      maxY: Math.max(bounds.maxY, point.y),
    }),
    {
      minX: Number.POSITIVE_INFINITY,
      maxX: Number.NEGATIVE_INFINITY,
      minY: Number.POSITIVE_INFINITY,
      maxY: Number.NEGATIVE_INFINITY,
    },
  ), [data]);

  const types = useMemo(() => {
    const names = Array.from(new Set(data.map((point) => point.type)));
    return names.map((type, index) => ({
      type,
      color: TYPE_COLORS[type] ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length],
    }));
  }, [data]);

  const colorByType = useMemo(
    () => new Map(types.map((entry) => [entry.type, entry.color])),
    [types],
  );

  const counts = useMemo(() => {
    const result: Record<string, number> = {};
    types.forEach(({ type }) => {
      result[type] = 0;
    });
    trajectories.forEach((vehicle) => {
      if (isTrajectoryActive(vehicle.points, currentTime)) {
        result[vehicle.type] = (result[vehicle.type] ?? 0) + 1;
      }
    });
    return result;
  }, [currentTime, trajectories, types]);

  const activeCount = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const recordedCount = trajectories.length;

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let previous = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - previous) / 1000;
      previous = now;
      if (elapsed > 1) {
        frame = window.requestAnimationFrame(tick);
        return;
      }
      const next = Math.min(duration, currentTimeRef.current + elapsed * speedRef.current);
      currentTimeRef.current = next;
      setCurrentTime(next);
      if (next >= duration) {
        setPlaying(false);
        return;
      }
      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [playing, duration]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const bounds = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(1, bounds.width);
    const height = Math.max(1, bounds.height);
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    const context = canvas.getContext("2d");
    if (!context) return;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);

    const roadLeft = Math.max(18, width * 0.035);
    const roadWidth = width - roadLeft * 2;
    const roadHeight = Math.min(height * 0.58, width * 0.39);
    const roadTop = (height - roadHeight) / 2;
    const shoulderWidth = Math.max(9, Math.min(15, roadHeight * 0.07));
    const travelTop = roadTop + shoulderWidth;
    const travelHeight = roadHeight - shoulderWidth * 2;
    const travelLeft = roadLeft + 5;
    const travelWidth = roadWidth - 10;

    context.fillStyle = "#0b111c";
    context.fillRect(0, 0, width, height);
    const roadside = context.createLinearGradient(0, 0, 0, height);
    roadside.addColorStop(0, "#111b29");
    roadside.addColorStop(0.5, "#101926");
    roadside.addColorStop(1, "#0c1522");
    context.fillStyle = roadside;
    context.fillRect(0, 0, width, height);

    context.fillStyle = "#253142";
    context.fillRect(roadLeft - 4, roadTop + 1, roadWidth + 8, roadHeight - 2);
    context.fillStyle = "#8895a4";
    context.fillRect(roadLeft - 1, roadTop + 3, roadWidth + 2, 2);
    context.fillRect(roadLeft - 1, roadTop + roadHeight - 5, roadWidth + 2, 2);
    context.fillStyle = "#384454";
    context.fillRect(roadLeft, roadTop + 5, roadWidth, shoulderWidth - 5);
    context.fillRect(roadLeft, roadTop + roadHeight - shoulderWidth, roadWidth, shoulderWidth - 5);

    const asphalt = context.createLinearGradient(0, travelTop, 0, travelTop + travelHeight);
    asphalt.addColorStop(0, "#202b39");
    asphalt.addColorStop(0.48, "#182230");
    asphalt.addColorStop(1, "#202b39");
    context.fillStyle = asphalt;
    context.fillRect(roadLeft, travelTop, roadWidth, travelHeight);

    context.save();
    context.beginPath();
    context.rect(roadLeft, travelTop, roadWidth, travelHeight);
    context.clip();
    context.strokeStyle = "#dbe4ef0a";
    context.lineWidth = 1;
    for (let mark = 0; mark < 150; mark += 1) {
      const markX = roadLeft + ((mark * 67 + 13) % Math.max(1, roadWidth));
      const markY = travelTop + ((mark * 37 + 19) % Math.max(1, travelHeight));
      context.beginPath();
      context.moveTo(markX, markY);
      context.lineTo(markX + (mark % 4) + 2, markY);
      context.stroke();
    }
    context.restore();

    context.strokeStyle = "#f8fafc";
    context.lineWidth = 1.5;
    context.setLineDash([]);
    context.beginPath();
    context.moveTo(roadLeft + 1, travelTop + 1);
    context.lineTo(roadLeft + roadWidth - 1, travelTop + 1);
    context.moveTo(roadLeft + 1, travelTop + travelHeight - 1);
    context.lineTo(roadLeft + roadWidth - 1, travelTop + travelHeight - 1);
    context.stroke();

    context.strokeStyle = "#cbd5e1b5";
    context.lineWidth = 1;
    context.setLineDash([Math.max(9, width * 0.018), Math.max(8, width * 0.016)]);
    for (let lane = 1; lane < 4; lane += 1) {
      const laneY = travelTop + (travelHeight * lane) / 4;
      context.beginPath();
      context.moveTo(roadLeft + 3, laneY);
      context.lineTo(roadLeft + roadWidth - 3, laneY);
      context.stroke();
    }
    context.setLineDash([]);
    context.fillStyle = "#f8fafc";
    const edgeDash = Math.max(12, Math.round(width * 0.025));
    for (let x = roadLeft + 14; x < roadLeft + roadWidth - 8; x += edgeDash * 2) {
      context.fillRect(x, roadTop + 5, edgeDash, 2);
      context.fillRect(x, roadTop + roadHeight - 7, edgeDash, 2);
    }

    const xSpan = Math.max(1, coordinateBounds.maxX - coordinateBounds.minX);
    const ySpan = Math.max(1, coordinateBounds.maxY - coordinateBounds.minY);
    const renderedVehicles: VehicleSpritePosition[] = [];
    trajectories.forEach((vehicle) => {
      const points = vehicle.points;
      if (!isTrajectoryActive(points, currentTime)) return;

      let low = 0;
      let high = points.length - 1;
      while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if (points[middle].t <= currentTime) low = middle;
        else high = middle - 1;
      }

      const left = points[low];
      const right = points[Math.min(low + 1, points.length - 1)];
      const timeSpan = right.t - left.t;
      const ratio = timeSpan > 0 && currentTime < right.t
        ? Math.max(0, Math.min(1, (currentTime - left.t) / timeSpan))
        : 0;
      const x = left.x + (right.x - left.x) * ratio;
      const y = left.y + (right.y - left.y) * ratio;

      let directionLeft = left;
      let directionRight = right;
      if (directionLeft === directionRight || (directionLeft.x === directionRight.x && directionLeft.y === directionRight.y)) {
        directionLeft = points[Math.max(0, low - 1)];
        directionRight = points[Math.min(points.length - 1, low + 1)];
      }
      const projectedDeltaX = ((directionRight.x - directionLeft.x) / xSpan) * travelWidth;
      const projectedDeltaY = ((directionRight.y - directionLeft.y) / ySpan) * travelHeight;
      const heading = Math.hypot(projectedDeltaX, projectedDeltaY) > 0.001
        ? Math.atan2(projectedDeltaY, projectedDeltaX)
        : 0;
      const dimensions = vehicleDimensions(vehicle.type);
      const canvasX = travelLeft + ((x - coordinateBounds.minX) / xSpan) * travelWidth;
      const canvasY = travelTop + ((y - coordinateBounds.minY) / ySpan) * travelHeight;
      const extentX = Math.abs(Math.cos(heading)) * dimensions.length / 2
        + Math.abs(Math.sin(heading)) * dimensions.width / 2;
      const extentY = Math.abs(Math.sin(heading)) * dimensions.length / 2
        + Math.abs(Math.cos(heading)) * dimensions.width / 2;
      if (
        canvasX + extentX < travelLeft
        || canvasX - extentX > travelLeft + travelWidth
        || canvasY + extentY < travelTop
        || canvasY - extentY > travelTop + travelHeight
      ) return;
      renderedVehicles.push({
        type: vehicle.type,
        x: canvasX,
        y: canvasY,
        heading,
        color: colorByType.get(vehicle.type) ?? "#94a3b8",
      });
    });

    context.save();
    context.beginPath();
    context.rect(roadLeft, travelTop, roadWidth, travelHeight);
    context.clip();
    renderedVehicles.sort((a, b) => a.y - b.y);
    renderedVehicles.forEach((vehicle) => drawVehicleSprite(context, vehicle));
    context.restore();
  }, [currentTime, trajectories, data, colorByType, resizeVersion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const redraw = () => setResizeVersion((value) => value + 1);
    const observer = new ResizeObserver(redraw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const setPlaybackTime = (value: number) => {
    const next = Math.max(0, Math.min(duration, value));
    currentTimeRef.current = next;
    setCurrentTime(next);
  };

  const play = () => {
    if (duration <= 0) return;
    if (currentTimeRef.current >= duration) setPlaybackTime(0);
    setPlaying(true);
  };

  const pause = () => setPlaying(false);
  const restart = () => {
    setPlaybackTime(0);
    setPlaying(true);
  };

  return (
    <div className="chennai-replay-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">RECORDED TRAJECTORY DATA · SAIDAPET</p>
          <h1>Real Chennai Traffic</h1>
          <p>Mid-block vehicle movement replay reconstructed from timestamped coordinates.</p>
        </div>
      </div>

      <div className="chennai-layout">
        <section className="panel chennai-canvas-panel">
          <div className="panel-heading chennai-panel-heading">
            <div>
              <p className="eyebrow">TRAJECTORY VIEW</p>
              <h2>Saidapet mid-block road</h2>
            </div>
            <span className="chennai-recording-badge"><i /> Recorded data</span>
          </div>
          <canvas
            ref={canvasRef}
            className="chennai-canvas"
            role="img"
            aria-label="Animated recorded traffic trajectories from Saidapet, Chennai"
          />
          <div className="chennai-timeline" aria-label="Playback timeline">
            <div className="chennai-time-row">
              <span><b>Current</b> {formatTime(currentTime)}</span>
              <span><b>Duration</b> {formatTime(duration)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={duration}
              step={0.1}
              value={currentTime}
              onChange={(event) => setPlaybackTime(Number(event.target.value))}
              aria-label="Traffic replay timeline"
            />
          </div>
          <div className="chennai-controls">
            <button className="chennai-control primary" onClick={play} disabled={playing}>▶ <span>Play</span></button>
            <button className="chennai-control" onClick={pause} disabled={!playing}>Ⅱ <span>Pause</span></button>
            <button className="chennai-control" onClick={play} disabled={playing}>▶ <span>Resume</span></button>
            <button className="chennai-control" onClick={restart}>↻ <span>Restart</span></button>
            <div className="chennai-speed" aria-label="Playback speed">
              {[0.5, 1, 2, 4].map((option) => (
                <button
                  key={option}
                  className={speed === option ? "active" : ""}
                  onClick={() => setSpeed(option)}
                  aria-pressed={speed === option}
                >
                  {option}x
                </button>
              ))}
            </div>
          </div>
        </section>

        <aside className="chennai-side">
          <section className="panel chennai-count-panel">
            <div className="panel-heading">
              <div><p className="eyebrow">CURRENT VEHICLES</p><h2>Live replay counts</h2></div>
              <span className="chennai-total">{activeCount}</span>
            </div>
            <div className="chennai-count-grid">
              {types.map(({ type, color }) => (
                <div className="chennai-count-card" key={type}>
                  <span className="chennai-type-dot" style={{ backgroundColor: color }} />
                  <div><small>{vehicleTypeName(type)}</small><strong>{counts[type] ?? 0}</strong></div>
                </div>
              ))}
            </div>
            <div className="chennai-count-summary">
              <span>Active vehicles</span><b>{activeCount}</b>
              <span>Unique IDs recorded</span><b>{recordedCount}</b>
            </div>
          </section>

          <section className="panel chennai-legend-panel">
            <div className="panel-heading">
              <div><p className="eyebrow">VEHICLE TYPES</p><h2>Colour legend</h2></div>
            </div>
            <div className="chennai-legend">
              {types.map(({ type, color }) => (
                <div key={type}>
                  <VehicleTypeIcon type={type} color={color} />
                  <b>{vehicleTypeName(type)}</b>
                </div>
              ))}
            </div>
          </section>

          <div className="chennai-disclaimer">
            Recorded mid-block traffic, Saidapet, Chennai (not live)
          </div>
        </aside>
      </div>
    </div>
  );
}
