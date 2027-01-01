// Keep the native spinbutton as the single tab stop, including its arrow keys.
customElements.define("notebook-number", class extends HTMLElement {
  connectedCallback() {
    const input = this.querySelector('input[type="number"]');
    if (!input || input.step === "any" || this.querySelector("button")) return;

    const label = input.labels[0];
    const name = label?.textContent.trim() || input.getAttribute("aria-label") || "";
    for (const [direction, action] of [["up", "增加"], ["down", "减少"]]) {
      const button = document.createElement("button");
      button.type = "button";
      button.tabIndex = -1;
      button.dataset.step = direction;
      // The buy/sell switch changes the labels of the trade fields.
      button.setAttribute("aria-label", label?.id ? action : action + name);
      if (label?.id) button.setAttribute("aria-describedby", label.id);

      function step() {
        if (input.disabled || input.readOnly) return;
        const previous = input.value;
        if (direction === "up") input.stepUp();
        else input.stepDown();
        if (input.value === previous) return;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      }

      let timer;
      let repeated = false;
      function repeat() {
        if (!button.isConnected || !button.matches(":active") || !document.hasFocus()) return;
        repeated = true;
        if (step()) timer = setTimeout(repeat, 100);
      }

      button.addEventListener("pointerdown", event => {
        if (!event.isPrimary || event.button !== 0) return;
        event.preventDefault();
        if (event.pointerType === "mouse") input.focus({ preventScroll: true });
        repeated = false;
        timer = setTimeout(repeat, 420);
      });
      for (const event of ["pointerup", "pointerleave", "pointercancel"]) {
        button.addEventListener(event, () => clearTimeout(timer));
      }
      button.addEventListener("click", event => {
        if (!repeated || event.detail === 0) step();
      });
      this.append(button);
    }
  }
});
