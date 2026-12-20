// core/makeParentable.js
import { reregister } from "./lifecycle.js";

/**
 * Extends a widget with parent–child relationship tracking.
 *
 * After this call the widget gains:
 * - `_children` – live array of direct child nodes (both widget and non-widget).
 * - `_isWidget` – branding flag used by other modules to identify flet-box widgets.
 * - `parent` – a managed accessor backed by a private variable. Readable from
 *   anywhere; written automatically by the overridden `appendChild` and
 *   `removeChild`.
 * - `appendChild(child)` – overrides the native method to track `_children`,
 *   set `child.parent`, and re-register orphaned child widgets with the
 *   lifecycle system.
 * - `removeChild(child)` – overrides the native method to splice `_children`
 *   and clear `child.parent`.
 * - `getChildren()` – returns a shallow copy of `_children`.
 *
 * @param {HTMLElement} widget - The DOM element to extend with parent tracking.
 * @returns {HTMLElement} The same widget (for chaining).
 */
export const makeParentable = (widget) => {
  let _parent = null;
  widget._children = [];
  widget._isWidget = true; // Branding flag to identify flet-box widgets

  Object.defineProperty(widget, "parent", {
    get: () => _parent,
    set: (p) => { _parent = p; },
    enumerable: true,
    configurable: true,
  });

  const originalAppend = widget.appendChild;

  /**
   * Records a node as a direct child: sets `parent` and re-registers an
   * orphaned widget, then keeps one entry in `_children`.
   *
   * @param {HTMLElement} parent - The widget receiving the node.
   * @param {Node} child - The node being attached.
   * @returns {void}
   */
  const track = (parent, child) => {
    if (child && child._isWidget === true) {
      child.parent = parent;
      reregister(child);
    }
    if (!parent._children.includes(child)) {
      parent._children.push(child);
    }
  };

  /**
   * Forgets a direct child: splices it out of `_children` and clears `parent`.
   *
   * @param {HTMLElement} parent - The widget losing the node.
   * @param {Node} child - The node being detached.
   * @returns {void}
   */
  const untrack = (parent, child) => {
    const index = parent._children.indexOf(child);
    if (index === -1) return;
    parent._children.splice(index, 1);
    if (child && child._isWidget === true) {
      child.parent = null;
    }
  };

  /**
   * Overrides the native `appendChild` to:
   * 1. Set `child.parent` when the child is a widget.
   * 2. Re-register the child with the lifecycle observer if it was previously
   *    pruned as an orphan (built before being attached to the DOM).
   * 3. Track the child in `_children` (avoids duplicates).
   *
   * @param {Node} child - The node to append.
   * @returns {Node} The appended child (mirrors native behaviour).
   */
  widget.appendChild = function(child) {
    track(this, child);
    return originalAppend.call(this, child);
  };

  // The rest of the ParentNode/ChildNode surface reaches the DOM without
  // passing through appendChild/removeChild, so it used to leave `_children`
  // (what navigation and the Inspector read) and `parent` stale.
  const originalAppendMany = widget.append;
  widget.append = function(...nodes) {
    nodes.forEach((node) => track(this, node));
    return originalAppendMany.apply(this, nodes);
  };

  const originalInsertBefore = widget.insertBefore;
  widget.insertBefore = function(newNode, referenceNode) {
    // Keep the recorded position, not just the membership: navigation's
    // next/previous walk `_children` by index.
    const existing = this._children.indexOf(newNode);
    if (existing !== -1) this._children.splice(existing, 1);
    if (newNode && newNode._isWidget === true) {
      newNode.parent = this;
      reregister(newNode);
    }
    const at = this._children.indexOf(referenceNode);
    if (at === -1) this._children.push(newNode);
    else this._children.splice(at, 0, newNode);
    return originalInsertBefore.call(this, newNode, referenceNode);
  };

  const originalReplaceChild = widget.replaceChild;
  widget.replaceChild = function(newChild, oldChild) {
    const at = this._children.indexOf(oldChild);
    untrack(this, oldChild);
    if (newChild && newChild._isWidget === true) {
      newChild.parent = this;
      reregister(newChild);
    }
    const existing = this._children.indexOf(newChild);
    if (existing !== -1) this._children.splice(existing, 1);
    if (at === -1) this._children.push(newChild);
    else this._children.splice(at, 0, newChild);
    return originalReplaceChild.call(this, newChild, oldChild);
  };

  /**
   * Returns a shallow copy of the widget's direct children array.
   *
   * @returns {Array<Node>} Snapshot of `_children`.
   */
  widget.getChildren = () => [...widget._children];

  const originalRemoveChild = widget.removeChild;

  /**
   * Overrides the native `removeChild` to:
   * 1. Splice the child out of `_children`.
   * 2. Clear `child.parent` when the child is a widget.
   *
   * @param {Node} child - The node to remove.
   * @returns {Node} The removed child (mirrors native behaviour).
   */
  widget.removeChild = function(child) {
    untrack(this, child);
    return originalRemoveChild.call(this, child);
  };

  // `child.remove()` is removeChild called from the child's side.
  const originalRemove = widget.remove;
  widget.remove = function() {
    if (this.parent) untrack(this.parent, this);
    return originalRemove.call(this);
  };

  return widget;
};

export default makeParentable;
