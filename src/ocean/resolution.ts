/** src/ocean/resolution.ts — adjust GPU workload without rescaling the controls or the scene. */

/** Lower resolution after sustained slow frames. Require longer headroom before stepping back up. */
export class Resolution {
  #level = 0;
  #elapsed = 0;
  #frames = 0;
  #fastWindows = 0;

  get scale() {
    return 1 - this.#level * 0.15;
  }

  /** Returns true when the drawing buffer needs resizing. Ignore gaps from idle tabs and pauses. */
  sample(seconds: number) {
    if (seconds <= 0 || seconds > 0.25) {
      this.#elapsed = this.#frames = this.#fastWindows = 0;
      return false;
    }
    this.#elapsed += seconds;
    this.#frames++;
    if (this.#elapsed < 2) return false;

    const fps = this.#frames / this.#elapsed;
    this.#elapsed = this.#frames = 0;
    this.#fastWindows = fps >= 55 ? this.#fastWindows + 1 : 0;
    if (fps < 40 && this.#level < 2) this.#level++;
    else if (this.#fastWindows >= 4 && this.#level > 0) this.#level--;
    else return false;
    this.#fastWindows = 0;
    return true;
  }
}
