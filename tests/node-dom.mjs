// tests/node-dom.mjs
// The smallest DOM WidgetFactory can build a widget on, for Node tests.
// It is not a browser: no layout, no paint, no real events.
class MiniElement extends EventTarget {
  constructor(tag) {
    super();
    this.tagName = String(tag).toUpperCase();
    this.nodeType = 1;
    this.children = [];
    this.parentNode = null;
    // A CSSStyleDeclaration is not a plain object: widgets use the methods.
    this.style = {
      setProperty(name, value) { this[name] = String(value); },
      getPropertyValue(name) { return this[name] === undefined ? "" : String(this[name]); },
      removeProperty(name) { const previous = this[name]; delete this[name]; return previous ?? ""; },
      cssText: "",
    };
    this.attributes = {};
    this.dataset = {};
    this._text = "";
    this.id = "";
    this.className = "";
    this.classList = {
      add: (...names) => { const set = new Set(this.className.split(" ").filter(Boolean)); names.forEach((n) => set.add(n)); this.className = [...set].join(" "); },
      remove: (...names) => { const set = new Set(this.className.split(" ").filter(Boolean)); names.forEach((n) => set.delete(n)); this.className = [...set].join(" "); },
      contains: (name) => this.className.split(" ").includes(name),
      toggle: (name) => (this.classList.contains(name) ? (this.classList.remove(name), false) : (this.classList.add(name), true)),
    };
  }
  get textContent() { return this._text + this.children.map((child) => child.textContent).join(""); }
  set textContent(value) { this._text = String(value); this.children = []; }
  get innerHTML() { return this.textContent; }
  set innerHTML(value) { this.textContent = value; }
  setAttribute(name, value) { this.attributes[name] = String(value); if (name === "id") this.id = String(value); if (name === "class") this.className = String(value); }
  getAttribute(name) { return name in this.attributes ? this.attributes[name] : null; }
  removeAttribute(name) { delete this.attributes[name]; }
  hasAttribute(name) { return name in this.attributes; }
  appendChild(child) { if (child.parentNode) child.parentNode.removeChild(child); child.parentNode = this; this.children.push(child); return child; }
  insertBefore(child, reference) { if (child.parentNode) child.parentNode.removeChild(child); const at = reference ? this.children.indexOf(reference) : -1; if (at < 0) this.children.push(child); else this.children.splice(at, 0, child); child.parentNode = this; return child; }
  removeChild(child) { const at = this.children.indexOf(child); if (at >= 0) this.children.splice(at, 1); child.parentNode = null; return child; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  replaceChildren(...nodes) { [...this.children].forEach((child) => this.removeChild(child)); nodes.forEach((node) => this.appendChild(node)); }
  replaceWith(...nodes) {
    const parent = this.parentNode;
    if (!parent) return;
    const at = parent.children.indexOf(this);
    nodes.forEach((node) => {
      if (node.parentNode) node.parentNode.removeChild(node);
      node.parentNode = parent;
    });
    if (at >= 0) parent.children.splice(at, 1, ...nodes);
    this.parentNode = null;
  }
  prepend(...nodes) { [...nodes].reverse().forEach((node) => this.insertBefore(node, this.firstChild)); }
  append(...nodes) { nodes.forEach((node) => this.appendChild(node)); }
  get firstChild() { return this.children[0] ?? null; }
  get firstElementChild() { return this.children[0] ?? null; }
  get lastElementChild() { return this.children[this.children.length - 1] ?? null; }
  get childNodes() { return this.children; }
  get isConnected() { let node = this; while (node.parentNode) node = node.parentNode; return node === globalThis.document?.documentElement; }
  get offsetWidth() { return 0; }
  get offsetHeight() { return 0; }
  getBoundingClientRect() { return { x: 0, y: 0, width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0 }; }
  getClientRects() { return []; }
  focus() {}
  scrollIntoView() {}
  blur() {}
  // Scrolling methods: the offset is applied, nothing is painted.
  scrollTo(options) {
    if (options && typeof options === "object") {
      if (typeof options.top === "number") this.scrollTop = options.top;
      if (typeof options.left === "number") this.scrollLeft = options.left;
    }
  }
  scrollBy(options) {
    this.scrollTo({
      top: (this.scrollTop || 0) + (options && options.top) || 0,
      left: (this.scrollLeft || 0) + (options && options.left) || 0,
    });
  }
  // Media elements: the framework binds these, and a browser without a device
  // still resolves play().
  play() {
    return Promise.resolve();
  }
  pause() {}
  contains(node) {
    let current = node;
    while (current) {
      if (current === this) return true;
      current = current.parentNode;
    }
    return false;
  }
  // A canvas without its context is not a canvas the widgets can draw on. The
  // stub records nothing: the tests check structure, not pixels.
  getContext(type) {
    if (this.tagName !== "CANVAS" || type !== "2d") return null;
    if (!this._context) {
      const noop = () => {};
      this._context = {
        canvas: this,
        clearRect: noop,
        fillRect: noop,
        strokeRect: noop,
        beginPath: noop,
        closePath: noop,
        moveTo: noop,
        lineTo: noop,
        arc: noop,
        fill: noop,
        stroke: noop,
        save: noop,
        restore: noop,
        translate: noop,
        rotate: noop,
        scale: noop,
        setTransform: noop,
        fillText: noop,
        strokeText: noop,
        measureText: (text) => ({ width: String(text).length * 6 }),
        createLinearGradient: () => ({ addColorStop: noop }),
        createRadialGradient: () => ({ addColorStop: noop }),
      };
    }
    return this._context;
  }
  cloneNode(deep) {
    const copy = new MiniElement(this.tagName.toLowerCase());
    copy.id = this.id;
    copy.className = this.className;
    copy.nodeType = this.nodeType;
    copy._text = this._text;
    copy.style = { ...this.style };
    copy.attributes = { ...this.attributes };
    copy.dataset = { ...this.dataset };
    if (deep) for (const child of this.children) copy.appendChild(child.cloneNode(true));
    return copy;
  }
  click() {
    const handler = this.onclick;
    if (typeof handler === "function") handler({ type: "click", target: this });
  }
  // The engine binds the press as the `onclick` property, which a real
  // dispatchEvent invokes; the minimal one has to do the same. A native
  // <button> also turns Enter and Space into a click, which is the press a
  // keyboard user gets in a browser.
  dispatchEvent(event) {
    const handler = this["on" + event.type];
    if (typeof handler === "function") handler(event);
    if (
      event.type === "keydown" &&
      this.tagName === "BUTTON" &&
      (event.key === "Enter" || event.key === " " || event.key === "Spacebar")
    ) {
      this.click();
    }
    return super.dispatchEvent(event);
  }
  matches(selector) { return match(this, selector); }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  querySelectorAll(selector) {
    const found = [];
    const walk = (node) => { for (const child of node.children) { if (match(child, selector)) found.push(child); walk(child); } };
    walk(this);
    return found;
  }
}
const match = (node, selector) => {
  if (selector === "*") return true;
  if (selector.startsWith("#")) return node.id === selector.slice(1);
  if (selector.startsWith(".")) return node.classList.contains(selector.slice(1));
  const attr = /^\[([\w-]+)(?:=["']?([^"']*)["']?)?\]$/.exec(selector);
  if (attr) return attr[2] === undefined ? node.hasAttribute(attr[1]) : node.getAttribute(attr[1]) === attr[2];
  return node.tagName === selector.toUpperCase();
};
class MiniDocument extends EventTarget {
  constructor() {
    super();
    this.documentElement = new MiniElement("html");
    this.head = new MiniElement("head");
    this.body = new MiniElement("body");
    this.documentElement.appendChild(this.head);
    this.documentElement.appendChild(this.body);
    this.scrollingElement = this.documentElement;
    this.hidden = false;
    this.activeElement = this.body;
  }
  createElement(tag) { return new MiniElement(tag); }
  createTextNode(text) { const node = new MiniElement("#text"); node.nodeType = 3; node._text = String(text); return node; }
  createDocumentFragment() { return new MiniElement("#fragment"); }
  getElementById(id) { return this.documentElement.querySelector("#" + id); }
  querySelector(selector) { return this.documentElement.querySelector(selector); }
  querySelectorAll(selector) { return this.documentElement.querySelectorAll(selector); }
}
const memoryStorage = () => {
  const data = new Map();
  return {
    get length() { return data.size; },
    key: (index) => [...data.keys()][index] ?? null,
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => { data.set(String(key), String(value)); },
    removeItem: (key) => { data.delete(key); },
    clear: () => data.clear(),
  };
};
export const installNodeDom = () => {
  const document = new MiniDocument();
  const window = {
    document,
    innerWidth: 1024,
    innerHeight: 768,
    devicePixelRatio: 1,
    location: { pathname: "/", search: "", hash: "" },
    // The router writes addresses through history: a no-op would leave
    // location behind and the mode untestable.
    history: {
      state: null,
      pushState(_state, _title, url) {
        this.replaceState(_state, _title, url);
      },
      replaceState(_state, _title, url) {
        if (typeof url !== "string" || !url) return;
        this.state = _state;
        const [pathAndSearch, hash] = url.split("#");
        const [pathname, search] = pathAndSearch.split("?");
        if (pathname) window.location.pathname = pathname;
        window.location.search = search ? "?" + search : "";
        window.location.hash = hash ? "#" + hash : "";
      },
    },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    getComputedStyle: () => ({ getPropertyValue: () => "", transitionDuration: "0s", overflowY: "visible" }),
    addEventListener() {},
    removeEventListener() {},
  };
  // Node has Event and EventTarget but no UI event classes.
  globalThis.KeyboardEvent ??= class KeyboardEvent extends Event {
    constructor(type, init = {}) {
      super(type, init);
      this.key = init.key ?? "";
    }
  };
  Object.assign(globalThis, {
    window,
    document,
    // The widgets test their children with instanceof HTMLElement.
    HTMLElement: MiniElement,
    Element: MiniElement,
    Node: MiniElement,
    localStorage: memoryStorage(),
    sessionStorage: memoryStorage(),
    getComputedStyle: window.getComputedStyle,
    matchMedia: window.matchMedia,
    devicePixelRatio: 1,
    MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } },
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    IntersectionObserver: class { observe() {} disconnect() {} },
    requestAnimationFrame: (callback) => setTimeout(() => callback(Date.now()), 0),
    cancelAnimationFrame: (handle) => clearTimeout(handle),
  });
  return { document, window };
};
