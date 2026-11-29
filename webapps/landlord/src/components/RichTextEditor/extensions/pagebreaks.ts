export type PageBreakPoint = {
  pos: number;
  height: number;
  kind: 'gap' | 'manual' | 'collapsed' | 'tail';
  to?: number;
  extra: number;
};

export type MeasuredBlock = {
  pos: number;
  endPos: number;
  isPageBreak: boolean;
  top: number;
  bottom: number;
  marginTop: number;
};

export type PageGeometry = {
  contentHeight: number;
  gapHeight: number;
};

export function computeBreakPoints(
  blocks: MeasuredBlock[],
  docSize: number,
  { contentHeight, gapHeight }: PageGeometry
): PageBreakPoint[] {
  const breakPoints: PageBreakPoint[] = [];
  let pageStart = 0;
  let lastBottom = 0;

  blocks.forEach((block, index) => {
    const { pos, endPos, isPageBreak, top, bottom, marginTop } = block;

    if (isPageBreak) {
      if (index === 0) {
        breakPoints.push({
          pos,
          to: endPos,
          height: 0,
          kind: 'collapsed',
          extra: -gapHeight
        });
        return;
      }

      const fill = Math.max(0, pageStart + contentHeight - top);

      breakPoints.push({
        pos,
        to: endPos,
        height: fill + gapHeight,
        kind: 'manual',
        extra: fill
      });

      const naturalBottom = top + gapHeight;
      pageStart = naturalBottom;
      lastBottom = naturalBottom;
      return;
    }

    const marginBoxTop = top - marginTop;

    if (bottom - pageStart > contentHeight && marginBoxTop > pageStart) {
      const fill = Math.max(0, pageStart + contentHeight - marginBoxTop);
      breakPoints.push({
        pos,
        height: fill + gapHeight,
        kind: 'gap',
        extra: fill + gapHeight
      });
      pageStart = marginBoxTop;
    }

    lastBottom = bottom;
  });

  const tail = pageStart + contentHeight - lastBottom;
  if (breakPoints.length && tail > 0) {
    breakPoints.push({ pos: docSize, height: tail, kind: 'tail', extra: tail });
  }

  return breakPoints;
}

export function appliedBefore(applied: PageBreakPoint[], pos: number): number {
  return applied.reduce((total, breakPoint) => {
    const isNode =
      breakPoint.kind === 'manual' || breakPoint.kind === 'collapsed';
    const counts = isNode ? breakPoint.pos < pos : breakPoint.pos <= pos;
    return counts ? total + breakPoint.extra : total;
  }, 0);
}

export function signature(breakPoints: PageBreakPoint[]): string {
  return breakPoints
    .map(
      ({ pos, to, height, kind }) =>
        `${kind}:${pos}:${to ?? pos}:${Math.round(height)}`
    )
    .join('|');
}

export function scaleFromTransform(
  transform: string | null | undefined
): number {
  const match = /^matrix\(\s*([-\d.e]+)/.exec(transform ?? '');
  const scale = match ? Number.parseFloat(match[1]) : 1;
  return Number.isFinite(scale) && scale > 0 ? scale : 1;
}

export function layoutOffset(
  visual: number,
  originVisual: number,
  scale: number,
  paddingTop: number,
  shift: number
): number {
  return (visual - originVisual) / scale - paddingTop - shift;
}
