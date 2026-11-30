/** Clockwise rotation in degrees that is applied when displaying a photo */
export type Rotation = 0 | 90 | 180 | 270

export const rotationOf = (rotate?: number): Rotation => {
  const r = (((rotate ?? 0) % 360) + 360) % 360
  return r === 90 || r === 180 || r === 270 ? r : 0
}

/** Rotates by a quarter turn, clockwise (1) or counterclockwise (-1) */
export const rotateBy = (rotate: number | undefined, direction: 1 | -1): Rotation =>
  rotationOf(rotationOf(rotate) + direction * 90)

export const isQuarterTurn = (rotate?: number): boolean => {
  const r = rotationOf(rotate)
  return r === 90 || r === 270
}
