import type { ColorRepresentation } from 'three';

/** Key light with a soft shadow sized to one prop, so its parts ground each other. */
export function KeyLight({
  position,
  intensity,
  color,
}: {
  position: [number, number, number];
  intensity: number;
  color: ColorRepresentation;
}) {
  return (
    <directionalLight
      position={position}
      intensity={intensity}
      color={color}
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-radius={5}
      shadow-bias={-0.0004}
      shadow-normalBias={0.012}
      shadow-camera-left={-2.2}
      shadow-camera-right={2.2}
      shadow-camera-top={2.2}
      shadow-camera-bottom={-2.2}
      shadow-camera-near={1}
      shadow-camera-far={16}
    />
  );
}
