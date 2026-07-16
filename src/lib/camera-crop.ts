interface CoverPointOptions {
  normalizedX: number;
  normalizedY: number;
  videoWidth: number;
  videoHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  mirrored?: boolean;
}

export function mapVideoPointToCover({
  normalizedX,
  normalizedY,
  videoWidth,
  videoHeight,
  viewportWidth,
  viewportHeight,
  mirrored = true,
}: CoverPointOptions) {
  const scale = Math.max(
    viewportWidth / videoWidth,
    viewportHeight / videoHeight,
  );
  const renderedWidth = videoWidth * scale;
  const renderedHeight = videoHeight * scale;
  const offsetX = (viewportWidth - renderedWidth) / 2;
  const offsetY = (viewportHeight - renderedHeight) / 2;

  return {
    x: offsetX + (mirrored ? 1 - normalizedX : normalizedX) * renderedWidth,
    y: offsetY + normalizedY * renderedHeight,
  };
}
