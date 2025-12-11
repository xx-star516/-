export enum TreeState {
  CHAOS = 'CHAOS',
  FORMED = 'FORMED'
}

export interface HandData {
  state: 'OPEN' | 'CLOSED';
  x: number; // 0-1, normalized horizontal position
  y: number; // 0-1, normalized vertical position
}

export interface TreeConfig {
  foliageCount: number;
  ornamentCount: number;
  polaroidCount: number;
  height: number;
  radius: number;
}
