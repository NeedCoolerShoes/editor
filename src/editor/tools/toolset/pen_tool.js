import BrushBaseTool from "../brush_tool.js";

class PenTool extends BrushBaseTool {
  constructor(config) {
    super(config, {
      id: "pen",
      icon: "brush",
      name: "Brush [B]",
      description: "Simple tool for drawing.\nUse the left mouse button to draw, and the right mouse button to erase.",
      providesColor: true, // Whether or not drawing with this tool adds to recent colors.
      desktopLayout: true,
      mobileLayout: true,
    });
  }

  down(toolData) {
    const texture = toolData.texture;
    const part = toolData.parts[0];
    const point = toolData.getCoords();

    const erase = (toolData.button !== 1);
    const color = erase ? this._transparentColor : this._getColor;

    this.cursor = point;
    this.draw(texture, part, point, color, toolData.variant, true, erase);

    return texture.toTexture();
  }

  move(toolData) {
    const texture = toolData.texture;
    const part = toolData.parts[0];
    const point = toolData.getCoords();
    
    const erase = (toolData.button !== 1);
    const color = erase ? this._transparentColor : this._getColor;

    this.draw(texture, part, point, color, toolData.variant, true, erase);

    return texture.toTexture();
  }
}

export default PenTool;
