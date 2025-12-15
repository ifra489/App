export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export enum ShapeType {
  SPHERE = 'SPHERE',
  CUBE = 'CUBE',
  HEART = 'HEART',
  SATURN = 'SATURN',
  FLOWER = 'FLOWER',
  SPIRAL = 'SPIRAL',
  CUSTOM = 'CUSTOM' // For Gemini generated shapes
}

export interface HandData {
  x: number; // Normalized -1 to 1
  y: number; // Normalized -1 to 1
  z: number; // Approximate depth
  isPinching: boolean;
  isFist: boolean;
}
