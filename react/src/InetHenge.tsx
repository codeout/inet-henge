"use client";

import "./polyfill-self";
import "./polyfill-cola";
import "./polyfill-d3";

import { Diagram } from "inet-henge";
import type { CSSProperties } from "react";
import { useEffect, useId, useRef } from "react";

export type NodeDataType = {
  name: string;
  group?: string | string[];
  icon?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  meta?: any;
  class?: string;
};

export type LinkDataType = {
  source: string;
  target: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  meta?: any;
  bundle?: string | number;
  class?: string;
};

export type InetHengeDataType = {
  nodes: NodeDataType[];
  links: LinkDataType[];
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type HrefFunction = (object: any, type?: "node" | "link") => string;

export type DiagramNode = {
  id: number;
  name: string;
  group: string[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  meta: Record<string, any>;
  x: number;
  y: number;
};

export type NodePosition = { x: number; y: number };

export type PositionHint = {
  nodeCallback?: (node: DiagramNode) => NodePosition | null | undefined;
};

export type PositionConstraint = {
  axis: "x" | "y";
  nodesCallback: (nodes: DiagramNode[]) => DiagramNode[][];
  ordered?: boolean;
  gap?: number;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DistanceOption = number | ((cola: any) => number);

// core: the options object new Diagram() takes
export type DiagramOptions = {
  size?: number | { x?: number; y?: number };
  nodeSize?: number | { x?: number; y?: number };
  nodeMargin?: number | { x?: number; y?: number };
  groupPadding?: number;
  initialTicks?: number;
  ticks?: number;
  positionCache?: boolean | string;
  positionHint?: PositionHint;
  positionConstraints?: PositionConstraint[];
  distance?: DistanceOption;
  bundle?: boolean;
  pop?: RegExp;
  tooltip?: string;
  href?: HrefFunction;
  fit?: boolean;

  // Kept for backward compatibility. Diagram ignores them when size or nodeSize is given.
  width?: number;
  height?: number;
  nodeWidth?: number;
  nodeHeight?: number;
};

// core: passed on its own, outside the options object
type DiagramProps = {
  data: string | InetHengeDataType; // new Diagram(_, urlOrData, _)
  meta?: string[]; // diagram.init(...meta)
  transform?: string; // diagram.attr("transform", "translate(100, 100) scale(0.5)")
  onRendered?: () => void; // diagram.on("rendered", ...)
};

// react only: never reaches the core
type ReactProps = {
  className?: string;
  style?: CSSProperties;
};

export type InetHengeProps = DiagramOptions & DiagramProps & ReactProps;

export function InetHenge({ data, meta, transform, onRendered, className, style, ...options }: InetHengeProps) {
  const container = useRef<HTMLDivElement>(null);

  // The id has to survive hydration. Diagram looks the container up by selector, and a selector that matches nothing
  // makes d3 draw nothing at all. useId() returns the same value on the server and on the client.
  //
  // - "_R_1_" with react 19
  // - ":R1:"  with react 18
  //
  // React 18 wraps the value in colons, which a CSS selector rejects. React 19 uses underscores instead. Keep the part
  // that is valid in an id, and both work.
  const id = `inet-henge-${useId().replace(/[^\w-]/g, "")}`;

  // a changed option has to rebuild it
  const optionsKey = JSON.stringify({ meta, transform, onRendered, ...options }, (_, value) =>
    typeof value === "function" || value instanceof RegExp ? String(value) : value,
  );

  useEffect(() => {
    // Diagram sizes the svg and the layout from size, or from width and height without size. Fall back to the
    // container, which fills its parent.
    const diagram = new Diagram(`#${id}`, data, {
      ...options,
      width: options.width ?? (container.current?.clientWidth || undefined),
      height: options.height ?? (container.current?.clientHeight || undefined),
    });
    if (onRendered) {
      diagram.on("rendered", onRendered);
    }
    diagram.init(...(meta ?? []));

    if (transform) {
      diagram.attr("transform", transform);
    }

    return () => {
      diagram.destroy();
    };
    // optionsKey covers options. react-hooks/exhaustive-deps cannot see that. data stays a reference.
    // Serializing every node and link on every render costs too much.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, id, optionsKey]);

  return <div ref={container} className={className} id={id} style={{ height: "100%", width: "100%", ...style }} />;
}
