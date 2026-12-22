// Plays speech while it is still being made.
export class Player {
  #next = 0; // When the last piece ends.
  #pushed = 0; // Seconds.
  #over = Promise.withResolvers();

  // Make it at once when a button is pressed: phones only allow sound then.
  constructor() {
    // So that an iPhone also plays it when its ringer is off.
    if (navigator.audioSession) navigator.audioSession.type = "playback";
    this.context = new AudioContext();
    this.context.resume().catch(() => {});
    // Silences that a listener hears, because a piece came too late.
    this.gaps = 0;
    this.gapSeconds = 0;
  }
  push(pcm, sampleRate) {
    const { context } = this;
    if (context.state === "closed") return;
    const buffer = context.createBuffer(1, pcm.length, sampleRate);
    buffer.copyToChannel(pcm, 0);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    const now = context.currentTime;
    if (!this.#next) this.#next = now + 0.1;
    else if (now > this.#next) {
      this.gaps++;
      this.gapSeconds += now - this.#next;
      this.#next = now + 0.1;
    }
    source.start(this.#next);
    this.#next += buffer.duration;
    this.#pushed += buffer.duration;
  }
  // Seconds of speech still to be heard, and heard so far.
  get left() {
    return Math.max(0, this.#next - this.context.currentTime);
  }
  get heard() {
    return Math.max(0, this.#pushed - this.left);
  }
  // Resolves when everything pushed so far has been heard, or at stop(). The
  // clock stands still while the browser holds the sound back, so it is asked
  // again and again.
  async finish() {
    let over = false;
    this.#over.promise.then(() => {
      over = true;
    });
    while (!over && this.left) {
      const { promise, resolve } = Promise.withResolvers();
      const timer = setTimeout(resolve, Math.max(20, this.left * 1000));
      await Promise.race([promise, this.#over.promise]);
      clearTimeout(timer);
    }
    this.stop();
  }
  stop() {
    this.#over.resolve();
    if (this.context.state !== "closed") this.context.close().catch(() => {});
  }
}
