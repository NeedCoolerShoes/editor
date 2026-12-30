import Color from "color";
import { BaseTool } from "./base_tool.js";
import { getMirroredCoords, getUVFromCoords } from "../layers/texture_utils.js";
import { clamp } from "../../helpers.js";
import BRUSHES from "./brushes.js";
import { Vector2 } from "three";
import CanvasHelper from "./canvas_helper.js";

const TRANSPARENT_COLOR = new Color("#000000").alpha(0);
const BLACK_COLOR = new Color("#000000");

class BrushBaseTool extends BaseTool {
  constructor(config, properties) {
    super(config, properties);
  }

  cursor = { x: 0, y: 0 };
  lastDrawnAt = new Vector2(-1, -1);

  lastPart;
  lastFace;
  visitMask = new CanvasHelper();
  reset = false;

  _getColor = () => { return this.config.getColor(); }
  _transparentColor = () => { return TRANSPARENT_COLOR; }

  hasVisited(point) {
    return this.visitMask.getPixel(point).alpha() > 0;
  }

  up() {
    this.reset = true;
    this.visitMask.clear();
    this.lastDrawnAt = new Vector2(-1, -1);
  }

  draw(texture, part, drawPoint, color, variant, line = true, replace = false) {
    const point = new Vector2(drawPoint.x, drawPoint.y);

    if (this.lastDrawnAt.equals(point)) {
      return;
    }

    this.lastDrawnAt = point;

    if (this.reset || part.object.id != this.lastPart || !part.normal.equals(this.lastFace)) {
      this.cursor = point;
      this.reset = false;
    }

    this.lastPart = part.object.id;
    this.lastFace = part.normal;

    const shape = this.config.get("shape", "square");
    const size = this.config.get("size", 1);

    const uv = getUVFromCoords(variant, point);
    const offsets = BRUSHES[shape][size];

    offsets.forEach(offset => {
      const maxX = uv.x + Math.abs(uv.width) - 1;
      const maxY = uv.y + Math.abs(uv.height) - 1;

      let startX = clamp(this.cursor.x + offset[0], uv.x, maxX);
      let startY = clamp(this.cursor.y + offset[1], uv.y, maxY);

      const endX = clamp(point.x + offset[0], uv.x, maxX);
      const endY = clamp(point.y + offset[1], uv.y, maxY);

      if (!line) {
        startX = endX;
        startY = endY;
      }

      if (typeof color === "function") {
        this.drawLine(
          texture,
          color({x: endX, y: endY, offsetX: offset[0], offsetY: offset[1]}),
          variant, {x: startX, y: startY}, {x: endX, y: endY},
          replace
        );
      } else {
        this.drawLine(texture, color, variant, {x: startX, y: startY}, {x: endX, y: endY}, replace);
      }
    })

    this.cursor = point;
  }

  drawLine(texture, color, variant, startPoint, endPoint, replace = false) {
    const blendAlpha = this.config.get("blendAlpha", true) && !replace;

    texture.putLine(color, blendAlpha, startPoint.x, startPoint.y, endPoint.x, endPoint.y, this.visitMask);
    this.visitMask.putLine(BLACK_COLOR, false, startPoint.x, startPoint.y, endPoint.x, endPoint.y);

    if (this.config.get("mirror", false) && !this.properties.disableMirror) {
      const mirroredStart = getMirroredCoords(variant, startPoint);
      const mirroredEnd = getMirroredCoords(variant, endPoint);

      texture.putLine(color, blendAlpha, mirroredStart.x, mirroredStart.y, mirroredEnd.x, mirroredEnd.y, this.visitMask);
      this.visitMask.putLine(BLACK_COLOR, false, mirroredStart.x, mirroredStart.y, mirroredEnd.x, mirroredEnd.y);
    }
  }
}

export default BrushBaseTool;
