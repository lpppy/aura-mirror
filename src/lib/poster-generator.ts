const POSTER_WIDTH = 1080;
const POSTER_HEIGHT = 1440;

interface CoverCrop {
  sourceX: number;
  sourceY: number;
  sourceWidth: number;
  sourceHeight: number;
}

function getCoverCrop(
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
): CoverCrop {
  const sourceRatio = sourceWidth / sourceHeight;
  const targetRatio = targetWidth / targetHeight;

  if (sourceRatio > targetRatio) {
    const width = sourceHeight * targetRatio;
    return {
      sourceX: (sourceWidth - width) / 2,
      sourceY: 0,
      sourceWidth: width,
      sourceHeight,
    };
  }

  const height = sourceWidth / targetRatio;
  return {
    sourceX: 0,
    sourceY: (sourceHeight - height) / 2,
    sourceWidth,
    sourceHeight: height,
  };
}

function drawMirroredVideo(
  context: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  width: number,
  height: number,
) {
  const crop = getCoverCrop(video.videoWidth, video.videoHeight, width, height);

  context.save();
  context.translate(width, 0);
  context.scale(-1, 1);
  context.drawImage(
    video,
    crop.sourceX,
    crop.sourceY,
    crop.sourceWidth,
    crop.sourceHeight,
    0,
    0,
    width,
    height,
  );
  context.restore();
}

function drawPosterImage(
  context: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
) {
  const crop = getCoverCrop(
    source.width,
    source.height,
    POSTER_WIDTH,
    POSTER_HEIGHT,
  );

  context.drawImage(
    source,
    crop.sourceX,
    crop.sourceY,
    crop.sourceWidth,
    crop.sourceHeight,
    0,
    0,
    POSTER_WIDTH,
    POSTER_HEIGHT,
  );
}

function randomMetric(minimum: number, maximum: number) {
  return Math.floor(minimum + Math.random() * (maximum - minimum + 1));
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Poster canvas could not be encoded"));
      },
      "image/jpeg",
      0.92,
    );
  });
}

export async function generateAuraPoster(
  video: HTMLVideoElement,
  effectCanvas: HTMLCanvasElement,
): Promise<Blob> {
  if (video.videoWidth === 0 || video.videoHeight === 0) {
    throw new Error("Camera frame is not ready");
  }

  const stageWidth = Math.max(Math.round(effectCanvas.clientWidth), 1);
  const stageHeight = Math.max(Math.round(effectCanvas.clientHeight), 1);
  const stage = document.createElement("canvas");
  stage.width = stageWidth;
  stage.height = stageHeight;
  const stageContext = stage.getContext("2d");

  if (!stageContext) throw new Error("Stage canvas is unavailable");

  drawMirroredVideo(stageContext, video, stageWidth, stageHeight);
  stageContext.drawImage(
    effectCanvas,
    0,
    0,
    effectCanvas.width,
    effectCanvas.height,
    0,
    0,
    stageWidth,
    stageHeight,
  );

  const poster = document.createElement("canvas");
  poster.width = POSTER_WIDTH;
  poster.height = POSTER_HEIGHT;
  const context = poster.getContext("2d");

  if (!context) throw new Error("Poster canvas is unavailable");

  drawPosterImage(context, stage);

  const grade = context.createLinearGradient(0, 0, 0, POSTER_HEIGHT);
  grade.addColorStop(0, "rgba(1, 10, 14, 0.38)");
  grade.addColorStop(0.5, "rgba(1, 10, 14, 0.04)");
  grade.addColorStop(1, "rgba(1, 10, 14, 0.9)");
  context.fillStyle = grade;
  context.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

  const glow = context.createRadialGradient(540, 620, 20, 540, 620, 520);
  glow.addColorStop(0, "rgba(111, 231, 213, 0.08)");
  glow.addColorStop(1, "rgba(1, 11, 15, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

  context.strokeStyle = "rgba(209, 255, 246, 0.35)";
  context.lineWidth = 2;
  context.beginPath();
  context.arc(540, 570, 330, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = "rgba(209, 255, 246, 0.14)";
  context.beginPath();
  context.arc(540, 570, 250, 0, Math.PI * 2);
  context.stroke();

  context.fillStyle = "#dffaf4";
  context.font = '400 84px "Iowan Old Style", "Songti SC", serif';
  context.fillText("DEEP OCEAN", 74, 1060);
  context.strokeStyle = "rgba(223, 250, 244, 0.7)";
  context.lineWidth = 1.5;
  context.font = '400 84px "Iowan Old Style", "Songti SC", serif';
  context.strokeText("CONSCIOUSNESS", 74, 1142);

  context.fillStyle = "rgba(223, 250, 244, 0.72)";
  context.font = '300 29px "Avenir Next", "PingFang SC", sans-serif';
  context.fillText("你的能量并未消失，只是进入了静默模式。", 78, 1208);

  const metrics = [
    ["ENERGY", randomMetric(68, 96)],
    ["CREATIVITY", randomMetric(72, 98)],
    ["CALMNESS", randomMetric(55, 91)],
  ] as const;

  metrics.forEach(([label, value], index) => {
    const x = 78 + index * 305;
    context.fillStyle = "rgba(223, 250, 244, 0.46)";
    context.font = '500 18px "Avenir Next", sans-serif';
    context.fillText(label, x, 1284);
    context.fillStyle = "#dffaf4";
    context.font = '400 36px "Iowan Old Style", serif';
    context.fillText(`${value}%`, x, 1330);
  });

  const date = new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  context.fillStyle = "rgba(223, 250, 244, 0.42)";
  context.font = '400 16px "Avenir Next", "PingFang SC", sans-serif';
  context.fillText(`AURA MIRROR  /  ${date}`, 78, 1383);
  context.textAlign = "right";
  context.fillText("本结果仅为互动娱乐内容", 1002, 1383);

  return canvasToBlob(poster);
}
