import { get, update } from "idb-keyval";
import Window from "../../../misc/window.js";
import { genUUID } from "../../../../helpers.js";

class StickyNote extends EventTarget {
  static deserialize(editor, data) {
    return new Promise((resolve, _) => {
      resolve(new StickyNote(editor, data.text, data.x, data.y, data.width, data.height, data.id));
    });
  }

  constructor(editor, text = "", x, y, width, height, uuid = genUUID()) {
    super();

    this.editor = editor;
    this.uuid = uuid;
    this.text = text;
    
    this.window = this._createWindow(x, y, width, height);
    this.input = this._createInput();

    this.window.appendChild(this.input);

    this._updateSize();
    this._setupEvents();
  }

  serialize() {
    return {
      id: this.uuid,
      x: this.xPos,
      y: this.yPos,
      width: this.width,
      height: this.height,
      text: this.text,
    }
  }

  _createWindow(x, y, width, height) {
    const win = new Window();

    win.style.width = `${width}px`;
    win.style.height = `${height}px`;
    win.style.minWidth = "150px";
    win.style.minHeight = "150px";
  
    win.name = "Sticky Note";
    win.setPosition(x, y);

    this.xPos = x;
    this.yPos = y;
    this.width = width;
    this.height = height;

    return win;
  }

  _createInput() {
    const textarea = document.createElement("textarea");
    textarea.value = this.text;
    textarea.placeholder = "Write a note here..."

    textarea.addEventListener("input", event => {
      this.text = event.target.value;

      this._sendUpdateEvent();
    });

    return textarea;
  }

  _sendUpdateEvent() {
    this.dispatchEvent(new CustomEvent("update"));
  }

  _updateSize() {
    this.input.style.setProperty("width", `${this.width}px`);
    this.input.style.setProperty("height", `${this.height}px`);
  }

  _setupEvents() {
    const wd = this.window;

    wd.addEventListener("size-change", event => {
      this.width = event.detail.width;
      this.height = event.detail.height;

      this._updateSize()
    });

    wd.addEventListener("resize", () => {
      this._sendUpdateEvent();
    })

    wd.addEventListener("position-change", event => {
      this.xPos = event.detail.x;
      this.yPos = event.detail.y;
    });

    wd.addEventListener("drag-end", () => {
      this._sendUpdateEvent();
    })
  }
}

class StickyNoteManager {
  constructor(editor) {
    this.editor = editor;

    this._loadStickyNotes();
  }

  addNew() {
    const stickyNote = new StickyNote(this.editor, "", 20, 20, 320, 220);

    return this.add(stickyNote);
  }

  add(stickyNote) {
    if (document.getElementById(stickyNote.uuid)) {
      return;
    }

    stickyNote.addEventListener("update", () => {
      this._update(stickyNote);
    });

    stickyNote.window.addEventListener("close", () => {
      this._delete(stickyNote);
    });

    stickyNote.window.id = stickyNote.uuid;

    document.body.appendChild(stickyNote.window);

    return stickyNote;
  }

  _update(stickyNote) {
    const uuid = stickyNote.uuid;

    update("ncrs:sticky-notes", val => {
      const data = (val || {});
      data[uuid] = stickyNote.serialize();

      return data;
    });
  }

  _delete(stickyNote) {
    const uuid = stickyNote.uuid;

    update("ncrs:sticky-notes", val => {
      const data = (val || {});
      delete data[uuid];

      return data;
    });
  }

  _loadStickyNotes() {
    get("ncrs:sticky-notes").then(stickyNotes => {
      Object.values(stickyNotes || {}).forEach(data => {
        StickyNote.deserialize(this.editor, data).then(stickyNote => {
          this.add(stickyNote);
        });
      });
    });
  }
}

export default StickyNoteManager;