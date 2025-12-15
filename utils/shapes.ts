import { Point3D } from '../types';

export const generateSphere = (count: number, radius: number = 3): Point3D[] => {
  const points: Point3D[] = [];
  for (let i = 0; i < count; i++) {
    const phi = Math.acos(-1 + (2 * i) / count);
    const theta = Math.sqrt(count * Math.PI) * phi;
    points.push({
      x: radius * Math.cos(theta) * Math.sin(phi),
      y: radius * Math.sin(theta) * Math.sin(phi),
      z: radius * Math.cos(phi),
    });
  }
  return points;
};

export const generateHeart = (count: number, scale: number = 0.15): Point3D[] => {
  const points: Point3D[] = [];
  for (let i = 0; i < count; i++) {
    // Random distribution for volume, or parametric for shell
    // Let's use a parametric surface with some randomness
    const t = Math.random() * Math.PI * 2;
    const u = Math.random() * Math.PI;
    
    // Heart formula variant
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    const z = (Math.random() - 0.5) * 4; // Add some depth volume

    // Scale and center
    points.push({
      x: x * scale,
      y: y * scale,
      z: z, // Keep Z simpler
    });
  }
  return points;
};

export const generateSaturn = (count: number): Point3D[] => {
  const points: Point3D[] = [];
  const planetCount = Math.floor(count * 0.4);
  const ringCount = count - planetCount;

  // Planet (Sphere)
  const planetPoints = generateSphere(planetCount, 2);
  points.push(...planetPoints);

  // Rings
  for (let i = 0; i < ringCount; i++) {
    const angle = (i / ringCount) * Math.PI * 2;
    const distance = 3 + Math.random() * 2.5; // Ring radius 3 to 5.5
    points.push({
      x: Math.cos(angle) * distance,
      y: (Math.random() - 0.5) * 0.2, // Thin disk
      z: Math.sin(angle) * distance,
    });
  }
  
  // Rotate the whole system slightly for better view
  const tilt = 0.3;
  return points.map(p => ({
    x: p.x,
    y: p.y * Math.cos(tilt) - p.z * Math.sin(tilt),
    z: p.y * Math.sin(tilt) + p.z * Math.cos(tilt)
  }));
};

export const generateFlower = (count: number): Point3D[] => {
  const points: Point3D[] = [];
  for (let i = 0; i < count; i++) {
     const theta = Math.random() * Math.PI * 2;
     const phi = Math.random() * Math.PI;
     // Rose/Flower like polar equation
     const r = 3 + Math.sin(5 * theta) * Math.sin(5 * phi); 
     
     points.push({
       x: r * Math.sin(phi) * Math.cos(theta),
       y: r * Math.sin(phi) * Math.sin(theta),
       z: r * Math.cos(phi),
     });
  }
  return points;
};

export const generateSpiral = (count: number): Point3D[] => {
  const points: Point3D[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / count * 20; // 20 rotations
    const r = i / count * 5;
    points.push({
      x: r * Math.cos(t),
      y: (i / count * 8) - 4, // Height -4 to 4
      z: r * Math.sin(t)
    });
  }
  return points;
}
