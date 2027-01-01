// Standalone FVTT module. Keep the existing form, event handlers and CSS scope
// while DialogV2 owns the window, focus, Escape handling and application registry.
const panels = new WeakMap();

function panelApp(existing, dismiss) {
  class Panel extends foundry.applications.api.DialogV2 {
    constructor() {
      super({
        modal: !existing, window: {frame: false, positioned: false},
        buttons: [{action: "dismissPanel", label: "COMMON.Close", type: "button"}]
      });
      this.panel = existing || document.createElement(this.options.tag);
      if (!existing) this.panel.addEventListener("close", () => this.close(), {once: true});
    }

    // These editors already contain their own forms and submission controls.
    async _renderFrame() { return this.panel; }
    async _renderHTML() { return this.panel; }
    _replaceHTML() {}
    async _insertElement() {
      if (!this.panel.id) this.panel.id = this.id;
      this.panel.dataset.lichsomaDialog = this.id;
    }
    async _onFirstRender(context, options) {
      if (!this.panel.isConnected) return;
      if (!existing) await super._onFirstRender(context, options);
    }
    _onKeyDown(event) {
      if (!event.defaultPrevented && !event.isComposing) super._onKeyDown(event);
    }
    async close(options = {}) {
      if (this.closing) return this.closing;
      if (existing && existing.isConnected) {
        dismiss();
        if (existing.isConnected) return this;
      } else if (this.panel.open && this.panel.isConnected) {
        // A form can veto cancellation, e.g. while awaiting an unsaved-edit prompt.
        if (!this.panel.dispatchEvent(new Event("cancel", {cancelable:true}))) return this;
        this.panel.close();
      }
      this.observer?.disconnect();
      panels.delete(this.panel);
      this.closing = super.close({...options, animate:false});
      return this.closing;
    }
  }
  const app = new Panel();
  panels.set(app.panel, app);
  return app.panel;
}

export function createPanel(template) {
  const panel = panelApp();
  if (template) {
    panel.className = template.className;
    panel.append(...template.cloneNode(true).childNodes);
  }
  return panel;
}

export function showPanel(panel) {
  const app = panels.get(panel);
  if (app.opening) return app.opening;
  app.opening = app.render({force:true}).then(() => {
    if (!panel.isConnected) return app.close();
    // A parent view may disappear without a close button (scene or phone change).
    app.observer = new MutationObserver(() => {
      if (!panel.isConnected) void app.close();
    });
    for (let node=panel.parentNode; node; node=node.parentNode || node.host)
      app.observer.observe(node, {childList:true});
  });
  return app.opening;
}
