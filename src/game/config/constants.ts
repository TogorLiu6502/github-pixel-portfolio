/**
 * The internal game canvas stays small so pixel art remains crisp. The display
 * scale is handled by Phaser/the host page rather than by gameplay code.
 */
export const LOGICAL_WIDTH = 320;
export const LOGICAL_HEIGHT = 180;

export const LOGICAL_RESOLUTION = {
  width: LOGICAL_WIDTH,
  height: LOGICAL_HEIGHT,
} as const;

export type Point = Readonly<{
  x: number;
  y: number;
}>;

export const PLAYER_CONFIG = {
  spawn: { x: 48, y: 132 },
  speed: 64,
  sprintSpeed: 92,
  minSpeed: 18,
  maxSpeed: 88,
  maxFallSpeed: 240,
  acceleration: 420,
  deceleration: 8,
  deadZone: 5,
  distanceSpeedScale: 2.2,
  coyoteTime: 110,
  jumpBuffer: 110,
  jumpVelocity: 164,
  bounceVelocity: -138,
  collisionRadius: 4,
  interactionRadius: 12,
} as const;

export const CRT_CONFIG = {
  enabled: true,
  scanlineStrength: 0.14,
  vignetteStrength: 0.28,
  noiseStrength: 0.03,
  flickerStrength: 0.02,
} as const;

export const CARD_CONFIG = {
  width: 72,
  height: 40,
  gap: 8,
  columns: 3,
  top: 16,
  interactionRadius: 14,
} as const;

export const LIGHT_CONFIG = {
  ambientColor: 0x101426,
  ambientIntensity: 0.58,
  keyColor: 0xffd27d,
  keyRadius: 64,
  keyIntensity: 0.86,
  playerRadius: 48,
  flickerAmount: 0.04,
  flickerIntervalMs: 120,
} as const;

export const WATER_CONFIG = {
  color: 0x4aa6c8,
  highlightColor: 0x9ce8ed,
  opacity: 0.68,
  flowSpeed: 18,
  tileSize: 8,
  spreadDuration: 4200,
  maxSpread: 132,
} as const;

export const HYDRANT_CONFIG = {
  position: { x: 272, y: 132 },
  interactionRadius: 14,
  sprayDurationMs: 1_600,
  cooldownMs: 900,
  sprayRadius: 24,
} as const;

export const CAMERA_CONFIG = {
  zoom: 3,
  followLerp: 0.12,
  deadzoneWidth: 96,
  deadzoneHeight: 54,
} as const;

export const WORLD_CONFIG = {
  width: LOGICAL_WIDTH,
  height: LOGICAL_HEIGHT,
  surfaceWidth: 1680,
  caveWidth: 1420,
  tileSize: 8,
  backgroundColor: 0x080b16,
  boundsPadding: 8,
} as const;
