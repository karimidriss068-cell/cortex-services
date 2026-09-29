// Layout helpers for 3D scenes that sit over normally-scrolling (unpinned)
// sections. They read layout offsets, not rects: offsets ignore CSS
// transforms (the sections' own fade-ins start translated) and scroll, so
// they're measured once on mount/resize, never per frame.

/** An element's position in the document, following the offsetParent chain. */
export function docOffset(el: HTMLElement) {
  let top = 0;
  let left = 0;
  for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) {
    top += node.offsetTop;
    left += node.offsetLeft;
  }
  return { top, left };
}

/**
 * Where a section's top is on screen (CSS px from the viewport top), given
 * the progress of a ScrollTrigger on it that runs from the section's top at
 * `startPx` down the viewport to its bottom at `endPx`. Progress is linear
 * in scroll between those two points, so this is exact — no scroll read.
 */
export function sectionTopOnScreen(progress: number, sectionHeight: number, startPx: number, endPx: number) {
  return startPx - progress * (sectionHeight + startPx - endPx);
}
