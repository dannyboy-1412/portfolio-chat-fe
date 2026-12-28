import type { DirectionalLight, SpotLight } from "three"

export function aimLight(light: DirectionalLight | SpotLight, x: number, y: number, z: number): void {
  light.target.position.set(x, y, z)
  light.target.updateMatrixWorld()
}
