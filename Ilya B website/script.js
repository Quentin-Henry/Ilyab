// Color palettes — richer, more saturated
const colorPalettes = [
  "#c94c4c",
  "#4a6fa5",
  "#6b5b95",
  "#45b7d1",
  "#d65076",
  "#88b04b",
  "#e8c547",
  "#5b9aa0",
  "#f7786b",
  "#92a8d1",
];

let currentColorIndex = Math.floor(Math.random() * colorPalettes.length);
let targetColorIndex = currentColorIndex;
let colorTransition = 1;

// Text settings
const fontSize = 28;
const letterSpacing = 1.2;
const textOffset = -13;
const text = "ILYA BRUCK";
let currentEdgeIndex = Math.floor(Math.random() * 4);
let targetEdgeIndex =
  (currentEdgeIndex + 1 + Math.floor(Math.random() * 3)) % 4;
let textPositionProgress = 1;

function getPositionOnEdge(perimeter, edgeIndex) {
  if (perimeter.length !== 4) return 0;
  let cumulativeLengths = [0];
  for (let i = 0; i < perimeter.length; i++) {
    cumulativeLengths.push(cumulativeLengths[i] + perimeter[i].length);
  }
  const totalLength = cumulativeLengths[cumulativeLengths.length - 1];
  const edgeStartDistance = cumulativeLengths[edgeIndex];
  const edgeLength = perimeter[edgeIndex].length;
  return (edgeStartDistance + edgeLength / 2) / totalLength;
}

// ========== POLYGON ==========
const canvas = document.getElementById("polygon-canvas");
const ctx = canvas.getContext("2d");
const textCanvas = document.getElementById("text-canvas");
const textCtx = textCanvas.getContext("2d");

let width, height, centerX, centerY;
let currentPoints = [];
let targetPoints = [];
let animationProgress = 0;
let mouseX = 0;
let mouseY = 0;
let mouseActive = false;

const PADDING = 0;

canvas.addEventListener("mousemove", (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = e.clientX - rect.left;
  mouseY = e.clientY - rect.top;
  mouseActive = true;
});

canvas.addEventListener("mouseleave", () => {
  mouseActive = false;
});

function resizeCanvas() {
  const oldWidth = width;
  const oldHeight = height;

  width = canvas.offsetWidth;
  height = canvas.offsetHeight;
  canvas.width = width;
  canvas.height = height;
  textCanvas.width = width;
  textCanvas.height = height;
  centerX = width / 2;
  centerY = height / 2;

  if (oldWidth && oldHeight && currentPoints.length > 0) {
    const scaleX = width / oldWidth;
    const scaleY = height / oldHeight;

    currentPoints.forEach((p) => {
      p.x *= scaleX;
      p.y *= scaleY;
      p.startX *= scaleX;
      p.startY *= scaleY;
      if (p.edge === "top" || p.edge === "bottom") {
        p.edgePosition *= scaleX;
      } else {
        p.edgePosition *= scaleY;
      }
    });

    targetPoints.forEach((p) => {
      p.x *= scaleX;
      p.y *= scaleY;
      if (p.edge === "top" || p.edge === "bottom") {
        p.edgePosition *= scaleX;
      } else {
        p.edgePosition *= scaleY;
      }
    });
  }
}

function generatePoints() {
  const points = [];
  const topPos = PADDING + (width - 2 * PADDING) * (0.2 + Math.random() * 0.6);
  points.push({
    x: topPos,
    y: PADDING,
    edge: "top",
    edgePosition: topPos,
  });
  const rightPos =
    PADDING + (height - 2 * PADDING) * (0.2 + Math.random() * 0.6);
  points.push({
    x: width - PADDING,
    y: rightPos,
    edge: "right",
    edgePosition: rightPos,
  });
  const bottomPos =
    PADDING + (width - 2 * PADDING) * (0.2 + Math.random() * 0.6);
  points.push({
    x: bottomPos,
    y: height - PADDING,
    edge: "bottom",
    edgePosition: bottomPos,
  });
  const leftPos =
    PADDING + (height - 2 * PADDING) * (0.2 + Math.random() * 0.6);
  points.push({
    x: PADDING,
    y: leftPos,
    edge: "left",
    edgePosition: leftPos,
  });
  return points;
}

function constrainPointToEdge(point, targetX, targetY) {
  switch (point.edge) {
    case "top":
      return {
        x: Math.max(PADDING, Math.min(width - PADDING, targetX)),
        y: PADDING,
      };
    case "right":
      return {
        x: width - PADDING,
        y: Math.max(PADDING, Math.min(height - PADDING, targetY)),
      };
    case "bottom":
      return {
        x: Math.max(PADDING, Math.min(width - PADDING, targetX)),
        y: height - PADDING,
      };
    case "left":
      return {
        x: PADDING,
        y: Math.max(PADDING, Math.min(height - PADDING, targetY)),
      };
  }
}

function lerp(start, end, t) {
  return start + (end - start) * t;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function getPolygonPerimeter(points) {
  let perimeter = [];
  for (let i = 0; i < points.length; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % points.length];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const length = Math.sqrt(dx * dx + dy * dy);
    perimeter.push({
      start: p1,
      end: p2,
      length: length,
      angle: Math.atan2(dy, dx),
    });
  }
  return perimeter;
}

function getTotalPerimeterLength(perimeter) {
  return perimeter.reduce((sum, edge) => sum + edge.length, 0);
}

function getPointOnPerimeter(perimeter, distance) {
  let accumulatedLength = 0;
  for (let edge of perimeter) {
    if (accumulatedLength + edge.length >= distance) {
      const t = (distance - accumulatedLength) / edge.length;
      return {
        x: lerp(edge.start.x, edge.end.x, t),
        y: lerp(edge.start.y, edge.end.y, t),
        angle: edge.angle,
      };
    }
    accumulatedLength += edge.length;
  }
  const lastEdge = perimeter[perimeter.length - 1];
  return {
    x: lastEdge.end.x,
    y: lastEdge.end.y,
    angle: lastEdge.angle,
  };
}

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

function rgbToHex(r, g, b) {
  return (
    "#" +
    [r, g, b]
      .map((x) => {
        const hex = Math.round(x).toString(16);
        return hex.length === 1 ? "0" + hex : hex;
      })
      .join("")
  );
}

function lerpColor(color1, color2, t) {
  const c1 = hexToRgb(color1);
  const c2 = hexToRgb(color2);
  return rgbToHex(
    lerp(c1.r, c2.r, t),
    lerp(c1.g, c2.g, t),
    lerp(c1.b, c2.b, t)
  );
}

function drawTextOnPath(points) {
  textCtx.clearRect(0, 0, width, height);

  const perimeter = getPolygonPerimeter(points);
  const totalLength = getTotalPerimeterLength(perimeter);

  textCtx.font = `500 ${fontSize}px "Helvetica Neue", Helvetica, sans-serif`;
  textCtx.textBaseline = "middle";
  textCtx.fillStyle = "#ffffff";
  textCtx.letterSpacing = "0.15em";

  let currentPos, targetPos;
  let textPosition;
  if (textPositionProgress < 1) {
    const t = easeInOutCubic(textPositionProgress);
    currentPos = getPositionOnEdge(perimeter, currentEdgeIndex);
    targetPos = getPositionOnEdge(perimeter, targetEdgeIndex);
    if (Math.abs(targetPos - currentPos) > 0.5) {
      if (targetPos < currentPos) {
        targetPos += 1;
      } else {
        currentPos += 1;
      }
    }
    textPosition = lerp(currentPos, targetPos, t) % 1;
  } else {
    textPosition = getPositionOnEdge(perimeter, targetEdgeIndex);
  }

  let startDistance = (totalLength * textPosition) % totalLength;

  const startPos = getPointOnPerimeter(perimeter, startDistance);
  let normalizedStartAngle = startPos.angle % (Math.PI * 2);
  if (normalizedStartAngle < 0) normalizedStartAngle += Math.PI * 2;
  const isUpsideDown =
    normalizedStartAngle > Math.PI / 2 &&
    normalizedStartAngle < (3 * Math.PI) / 2;

  const displayText = isUpsideDown ? text.split("").reverse().join("") : text;

  const charWidths = [];
  let totalTextWidth = 0;
  for (let i = 0; i < displayText.length; i++) {
    const w = textCtx.measureText(displayText[i]).width;
    charWidths.push(w);
    totalTextWidth += w;
    if (i < displayText.length - 1) {
      totalTextWidth += fontSize * letterSpacing * 0.1;
    }
  }

  let currentDistance = startDistance - totalTextWidth / 2;

  for (let i = 0; i < displayText.length; i++) {
    const char = displayText[i];
    const charWidth = charWidths[i];
    const centerDistance = currentDistance + charWidth / 2;
    const pos = getPointOnPerimeter(
      perimeter,
      ((centerDistance % totalLength) + totalLength) % totalLength
    );

    textCtx.save();
    textCtx.translate(pos.x, pos.y);

    let angle = pos.angle;
    let offsetMultiplier = 1;
    let normalizedAngle = angle % (Math.PI * 2);
    if (normalizedAngle < 0) normalizedAngle += Math.PI * 2;

    if (normalizedAngle > Math.PI / 2 && normalizedAngle < (3 * Math.PI) / 2) {
      angle += Math.PI;
      offsetMultiplier = -1;
    }

    textCtx.rotate(angle);
    const offsetDistance = textOffset * offsetMultiplier;
    textCtx.translate(0, offsetDistance);
    textCtx.fillText(char, -charWidth / 2, 0);
    textCtx.restore();

    currentDistance += charWidth + fontSize * letterSpacing * 0.1;
  }
}

function drawPolygon() {
  ctx.clearRect(0, 0, width, height);
  if (currentPoints.length === 0) return;

  let color;
  if (colorTransition < 1) {
    color = lerpColor(
      colorPalettes[currentColorIndex],
      colorPalettes[targetColorIndex],
      easeInOutCubic(colorTransition)
    );
    colorTransition += 0.008;
  } else {
    color = colorPalettes[targetColorIndex];
  }

  ctx.beginPath();

  const influencedPoints = currentPoints.map((p) => {
    if (!mouseActive) return { x: p.x, y: p.y, edge: p.edge };
    const dx = mouseX - p.x;
    const dy = mouseY - p.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const maxDistance = Math.sqrt(width * width + height * height) * 0.5;
    const influence = Math.max(0, 1 - distance / maxDistance);
    const pullStrength = influence * influence * 0.4;
    const tX = p.x + dx * pullStrength;
    const tY = p.y + dy * pullStrength;
    const constrained = constrainPointToEdge(p, tX, tY);
    return { ...constrained, edge: p.edge };
  });

  ctx.moveTo(influencedPoints[0].x, influencedPoints[0].y);
  for (let i = 1; i < influencedPoints.length; i++) {
    ctx.lineTo(influencedPoints[i].x, influencedPoints[i].y);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  // Expose polygon color to CSS for the CTA button
  const rgb = hexToRgb(color);
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  document.documentElement.style.setProperty("--polygon-color", color);
  document.documentElement.style.setProperty(
    "--polygon-text",
    luminance > 0.55 ? "#000" : "#fff"
  );

  drawTextOnPath(influencedPoints);
}

function animate() {
  if (animationProgress < 1) {
    animationProgress += 0.008;
    const t = easeInOutCubic(animationProgress);
    for (let i = 0; i < currentPoints.length; i++) {
      currentPoints[i].x = lerp(currentPoints[i].startX, targetPoints[i].x, t);
      currentPoints[i].y = lerp(currentPoints[i].startY, targetPoints[i].y, t);
      if (
        currentPoints[i].edge === "top" ||
        currentPoints[i].edge === "bottom"
      ) {
        currentPoints[i].edgePosition = currentPoints[i].x;
      } else {
        currentPoints[i].edgePosition = currentPoints[i].y;
      }
    }
  }

  if (textPositionProgress < 1) {
    textPositionProgress += 0.008;
  }

  drawPolygon();

  if (animationProgress >= 1) {
    if (!window.morphTimeout) {
      window.morphTimeout = setTimeout(() => {
        targetPoints = generatePoints();
        currentPoints.forEach((p, i) => {
          p.startX = p.x;
          p.startY = p.y;
          p.edge = targetPoints[i].edge;
          p.edgePosition = targetPoints[i].edgePosition;
        });
        animationProgress = 0;
        currentEdgeIndex = targetEdgeIndex;
        targetEdgeIndex =
          (currentEdgeIndex + 1 + Math.floor(Math.random() * 3)) % 4;
        textPositionProgress = 0;
        currentColorIndex = targetColorIndex;
        targetColorIndex = (targetColorIndex + 1) % colorPalettes.length;
        colorTransition = 0;
        window.morphTimeout = null;
      }, 3500);
    }
  }

  requestAnimationFrame(animate);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
currentPoints = generatePoints();
currentPoints.forEach((p) => {
  p.startX = p.x;
  p.startY = p.y;
});
targetPoints = generatePoints();
animate();

// ========== PANEL INTERACTIONS ==========
const panels = document.querySelectorAll(".panel");
const langPanels = document.querySelectorAll(".lang-panel");
const homePanel = document.querySelector(".panel.home");
const body = document.body;

homePanel.addEventListener("click", () => {
  // Clicking home closes any active lang panel
  body.classList.remove("lang-active");
  langPanels.forEach((p) => {
    p.classList.remove("active");
  });
});

langPanels.forEach((panel) => {
  panel.addEventListener("click", () => {
    if (panel.classList.contains("active")) return;
    body.classList.add("lang-active");
    langPanels.forEach((p) => {
      p.classList.remove("active");
    });
    panel.classList.add("active");
  });
});
