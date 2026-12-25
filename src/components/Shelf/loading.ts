/**
 * How far along the shelf is, for the rev counter. Written by the scene, read
 * every frame by the loader. Free of three.js, so the page can show progress
 * before the scene's code has arrived.
 */
export const shelfLoad = {
  /** The scene's code is here. */
  chunk: false,
  /** Files fetched so far, 0 to 1. */
  done: 0,
  /** The car is on the shelf. */
  ready: false,
};

/** Fetch the scene's code, and with it the car. */
export const preloadShelf = () => import("./ShelfScene");
