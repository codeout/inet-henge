import "./hack_cola";

import * as d3 from "d3";
import * as cola from "webcola";

import { Bundle } from "./bundle";
import type { GroupOptions } from "./group";
import { Group } from "./group";
import type { LinkWidthFunction } from "./link";
import { Link } from "./link";
import { LinkTooltip } from "./link_tooltip";
import type { NodeOptions } from "./node";
import { Node } from "./node";
import { NodeTooltip } from "./node_tooltip";
import type { PluginClass } from "./plugin";
import type { NodePosition } from "./position_cache";
import { PositionCache } from "./position_cache";
import type { Color, HrefFunction, InetHengeDataType } from "./types/inet-henge";
import type { WebColaConstraint } from "./types/webcola";
import { xy } from "./util";

type PositionHint = {
  nodeCallback?: (node: Node) => NodePosition;
};

type PositionConstraint = {
  axis: "x" | "y";
  nodesCallback: (nodes: Node[]) => Node[][];
  ordered?: boolean;
  gap?: number;
};

type OrderedGroup = {
  axis: "x" | "y";
  gap: number;
  nodes: Node[];
};

type DiagramOptionType = {
  // options publicly available
  size?: number | { x?: number; y?: number };
  nodeSize?: number | { x?: number; y?: number };
  nodeMargin?: number | { x?: number; y?: number };
  groupPadding?: number;
  initialTicks?: number;
  ticks?: number;
  positionCache?: boolean | string;
  positionHint?: PositionHint;
  positionConstraints?: PositionConstraint[];
  bundle?: boolean;
  pop?: RegExp;
  distance?: LinkWidthFunction;
  tooltip?: string;
  href?: HrefFunction;
  color?: Color;
  fit?: boolean;
};

type DeprecatedDiagramOptionType = {
  // Options publicly available for backward compatibility. Diagram ignores them when size or nodeSize is given.
  width?: number;
  height?: number;
  nodeWidth?: number;
  nodeHeight?: number;
};

// public options with defaults applied
type InternalDiagramOptionType = Required<
  Pick<
    DiagramOptionType,
    "initialTicks" | "ticks" | "positionCache" | "positionHint" | "positionConstraints" | "bundle" | "color" | "fit"
  >
> & {
  size: { x: number; y: number };
  nodeSize: { x: number; y: number };
  nodeMargin: { x: number; y: number };

  // internal options
  selector: string;
  urlOrData: string | InetHengeDataType;
  groupPattern: RegExp | undefined;

  meta: string[];
};

class DiagramBase {
  public tickCallback!: () => void;

  private options: Omit<DiagramOptionType, keyof InternalDiagramOptionType> & InternalDiagramOptionType;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private readonly setDistance: (cola: any) => number;
  private getLinkWidth!: LinkWidthFunction;
  private zoom!: d3.behavior.Zoom<unknown>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private cola: any;
  private uniqueUrl!: string;
  private positionCache?: PositionCache;
  private indicator!: d3.Selection<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  private initialTranslate!: [number, number];
  private initialScale!: number;
  private svg!: d3.Selection<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  private svgRoot?: d3.Selection<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  private renderTimer?: ReturnType<typeof setTimeout>;
  private dataRequest?: d3.Xhr;

  constructor(
    container: string,
    urlOrData: string | InetHengeDataType,
    options: DiagramOptionType & DeprecatedDiagramOptionType,
  ) {
    options ||= {} as DiagramOptionType;
    const size = options.size === undefined ? { x: options.width, y: options.height } : xy(options.size);
    const nodeSize =
      options.nodeSize === undefined ? { x: options.nodeWidth, y: options.nodeHeight } : xy(options.nodeSize);
    const nodeMargin = xy(options.nodeMargin);

    this.options = {
      ...options,
      size: { x: size.x || 960, y: size.y || 600 },
      nodeSize: { x: nodeSize.x || 60, y: nodeSize.y || 40 },
      nodeMargin: { x: nodeMargin.x || 0, y: nodeMargin.y || 0 },
      initialTicks: options.initialTicks || 0,
      ticks: options.ticks || 1000,
      positionCache: options.positionCache ?? true,
      positionHint: options.positionHint || {},
      positionConstraints: options.positionConstraints || [],
      bundle: options.bundle ?? false,
      color: options.color || d3.scale.category20(),
      fit: options.fit ?? true,

      // internal options
      selector: container,
      urlOrData,
      groupPattern: options.pop,
      meta: [],
    };

    this.setDistance = this.linkDistance(options.distance || 150);
    NodeTooltip.setHref(options.href);
    LinkTooltip.setHref(options.href);
  }

  init(...meta: string[]) {
    this.options.meta = meta;
    this.cola = this.initCola();
    this.svg = this.initSvg();

    this.displayLoadMessage();

    if (typeof this.options.urlOrData === "object") {
      // Keep the handle. destroy() has to cancel a render that has not run yet.
      this.renderTimer = setTimeout(() => {
        // run asynchronously
        this.render(this.options.urlOrData as InetHengeDataType);
      }, 0);
    } else {
      // Keep the handle. destroy() has to abort a response that has not arrived yet.
      this.dataRequest = d3.json(this.url(), (error, data) => {
        if (error) {
          console.error(error);
          this.showMessage(`Failed to load "${this.url()}"`);
        }

        this.render(data);
      });
    }
  }

  initCola() {
    return cola
      .d3adaptor()
      .avoidOverlaps(true)
      .handleDisconnected(false)
      .size([this.options.size.x, this.options.size.y]);
  }

  initSvg() {
    this.zoom = d3.behavior.zoom();
    // keep the root. destroy() removes this element, and nothing else the container holds
    this.svgRoot = d3
      .select(this.options.selector)
      .append("svg")
      .attr("width", this.options.size.x)
      .attr("height", this.options.size.y);

    const zoomLayer = this.svgRoot.append("g");

    // The rect receives wheel and drag events on empty areas. It stays out of the container, which zoom and pan
    // transform, and covers the whole svg at any position and scale.
    zoomLayer.append("rect").attr("width", this.options.size.x).attr("height", this.options.size.y).style("opacity", 0);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const container: d3.Selection<any> = zoomLayer.append("g");
    zoomLayer.call(this.zoom.on("zoom", () => this.zoomCallback(container)));

    return container;
  }

  render(data: InetHengeDataType) {
    try {
      const nodes = data.nodes
        ? data.nodes.map(
            (n, i) =>
              new Node(n, i, {
                width: this.options.nodeSize.x,
                height: this.options.nodeSize.y,
                margin: this.options.nodeMargin,
                metaKeys: this.options.meta,
                color: this.options.color,
                tooltip: !!this.options.tooltip,
              } as NodeOptions),
          )
        : [];
      const links = data.links
        ? Bundle.sortByBundle(data.links).map(
            (l, i) =>
              new Link(l, i, {
                metaKeys: this.options.meta,
                linkWidth: this.getLinkWidth,
              }),
          )
        : [];
      const groups = Group.divide(nodes, this.options.groupPattern, {
        color: this.options.color,
        padding: this.options.groupPadding,
      } as GroupOptions);
      const nodeTooltips = nodes.map((n) => new NodeTooltip(n, this.options.tooltip));
      const linkTooltips = links.map((l) => new LinkTooltip(l, this.options.tooltip));
      const bundles = Bundle.divide(links);

      this.cola.nodes(nodes).links(links).groups(groups);
      const { orderedGroups } = this.applyConstraints(this.options.positionConstraints, nodes);
      this.setDistance(this.cola);

      // start to update Link.source and Link.target with Node object after initial layout iterations without any
      // constraints
      this.cola.start(this.options.initialTicks);

      const groupLayer = this.svg.append("g").attr("id", "groups");
      const linkLayer = this.svg.append("g").attr("id", "links");
      const nodeLayer = this.svg.append("g").attr("id", "nodes");
      const linkLabelLayer = this.svg.append("g").attr("id", "link-labels");
      const tooltipLayer = this.svg.append("g").attr("id", "tooltips");

      const [link, path, label] = Link.render(linkLayer, linkLabelLayer, links);
      const bundle = Bundle.render(linkLayer, bundles);

      const group = Group.render(groupLayer, groups).call(
        this.cola
          .drag()
          .on("dragstart", DiagramBase.dragstartCallback)
          .on("drag", () => {
            if (this.options.bundle) {
              Link.shiftBundle(link, path, label, bundle);
            }

            NodeTooltip.followObject(nodeTooltip);
            LinkTooltip.followObject(linkTooltip);
          }),
      );

      const node = Node.render(nodeLayer, nodes).call(
        this.cola
          .drag()
          .on("dragstart", DiagramBase.dragstartCallback)
          .on("drag", () => {
            if (this.options.bundle) {
              Link.shiftBundle(link, path, label, bundle);
            }

            NodeTooltip.followObject(nodeTooltip);
            LinkTooltip.followObject(linkTooltip);
          }),
      );

      // without path calculation
      this.configureTick(group, node, link);

      const nodeCallback = this.options.positionHint.nodeCallback;
      const positionHint = nodeCallback && node.data().map((d) => nodeCallback(d));
      const layoutInputs = this.layoutInputs(links, positionHint);

      this.positionCache = PositionCache.load(data, this.options.groupPattern, layoutInputs);
      if (this.options.positionCache && this.positionCache?.fits(group, node, link)) {
        // evaluate only when positionCache: true or 'fixed', and when the stored position cache matches a set of given
        // data, pop and layout inputs, and when it holds a position for every rendered element
        Group.setPosition(group, this.positionCache.group);
        Node.setPosition(node, this.positionCache.node);
        Link.setPosition(link, this.positionCache.link);
      } else {
        if (positionHint) {
          Node.setPosition(node, positionHint);
        }
        if (orderedGroups.length > 0) {
          this.preorderGroups(orderedGroups);
        }
        if (positionHint || orderedGroups.length > 0) {
          this.cola.start(); // update internal positions of objects before ticks forward
        }

        this.ticksForward();
        this.positionCache = new PositionCache(data, this.options.groupPattern, layoutInputs);
        this.savePosition(group, node, link);
      }

      this.hideLoadMessage();

      this.configureTick(group, node, link, path, label); // render path
      this.removeConstraints();

      this.cola.start();
      if (this.options.bundle) {
        Link.shiftBundle(link, path, label, bundle);
      }

      path.attr("d", (d) => d.d()); // make sure path calculation is done
      DiagramBase.freeze(node);

      const nodeTooltip = NodeTooltip.render<NodeTooltip>(tooltipLayer, nodeTooltips);
      const linkTooltip = LinkTooltip.render<LinkTooltip>(tooltipLayer, linkTooltips);

      // a transform given by attr() before the rendering wins over fit
      if (this.options.fit && !this.svg.attr("transform")) {
        this.fit();
      }

      // this is an experimental option
      if (this.options.positionCache === "fixed") {
        this.cola.on("end", () => {
          this.savePosition(group, node, link);
        });
      }
    } catch (error) {
      this.showMessage(error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  linkWidth(func: LinkWidthFunction) {
    this.getLinkWidth = func;
  }

  attr(name: string, value: string) {
    if (!this.initialTranslate) {
      this.saveInitialTranslate();
    }

    this.svg.attr(name, value);

    const transform = d3.transform(this.svg.attr("transform")); // FIXME: this is valid only for d3.js v3
    this.zoom.scale(transform.scale[0]); // assuming ky = kx
    this.zoom.translate(transform.translate);
  }

  destroy() {
    // A render scheduled by init() still runs after the elements it draws into are gone. It then reads properties of
    // nodes that no longer exist. Drop it.
    clearTimeout(this.renderTimer);
    this.dataRequest?.abort();

    this.svgRoot?.remove();
    Node.reset();
    Link.reset();
    Bundle.reset();
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private static freeze(container: d3.Selection<any>) {
    container.each((d) => (d.fixed = true));
  }

  private static dragstartCallback() {
    (d3.event as d3.ZoomEvent).sourceEvent?.stopPropagation();
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private linkDistance(distance: number | ((cola: any) => number)) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return typeof distance === "function" ? distance : (cola: any) => cola.linkDistance(distance);
  }

  private url() {
    if (this.uniqueUrl) {
      return this.uniqueUrl;
    }

    this.uniqueUrl = `${this.options.urlOrData}?${Date.now()}`;
    return this.uniqueUrl;
  }

  private configureTick(
    group: d3.Selection<Group>,
    node: d3.Selection<Node>,
    link: d3.Selection<Link>,
    path?: d3.Selection<Link>,
    label?: d3.Selection<any>, // eslint-disable-line @typescript-eslint/no-explicit-any
  ) {
    // this.cola.on() overrides existing listener, not additionally register it. May need to call it manually.
    this.tickCallback = () => {
      Node.tick(node);
      Link.tick(link, path, label);
      Group.tick(group);
    };

    this.cola.on("tick", this.tickCallback);
  }

  private ticksForward(count = this.options.ticks) {
    for (let i = 0; i < count; i++) {
      this.cola.tick();
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private zoomCallback(container: d3.Selection<any>) {
    if (!this.initialTranslate) {
      this.saveInitialTranslate();
    }

    const event = d3.event as d3.ZoomEvent;

    event.scale *= this.initialScale;
    event.translate[0] += this.initialTranslate[0];
    event.translate[1] += this.initialTranslate[1];

    Link.zoom(event.scale);
    container.attr("transform", `translate(${event.translate}) scale(${event.scale})`);
  }

  private displayLoadMessage() {
    this.indicator = this.svg
      .append("text")
      .attr("x", this.options.size.x / 2)
      .attr("y", this.options.size.y / 2)
      .attr("dy", ".35em")
      .style("text-anchor", "middle")
      .text("Simulating. Just a moment ...");
  }

  private hideLoadMessage() {
    if (this.indicator) {
      this.indicator.remove();
    }
  }

  private showMessage(message: string) {
    if (this.indicator) {
      this.indicator.text(message);
    }
  }

  private saveInitialTranslate() {
    const transform = d3.transform(this.svg.attr("transform")); // FIXME: this is valid only for d3.js v3
    this.initialScale = transform.scale[0]; // assuming ky = kx
    this.initialTranslate = transform.translate;
  }

  // Center the diagram, and scale it down to show the whole diagram in the svg. A small diagram keeps its size.
  private fit() {
    const { x: width, y: height } = this.options.size;
    const boxes = ["#groups", "#nodes"]
      .map((selector) => (this.svg.select(selector).node() as SVGGElement).getBBox())
      .filter((box) => box.width > 0 && box.height > 0);
    if (boxes.length === 0) {
      return;
    }

    const left = Math.min(...boxes.map((box) => box.x));
    const top = Math.min(...boxes.map((box) => box.y));
    const right = Math.max(...boxes.map((box) => box.x + box.width));
    const bottom = Math.max(...boxes.map((box) => box.y + box.height));

    // never enlarge the diagram
    const padding = 20;
    const scale = Math.min(1, (width - 2 * padding) / (right - left), (height - 2 * padding) / (bottom - top));
    const x = width / 2 - (scale * (left + right)) / 2;
    const y = height / 2 - (scale * (top + bottom)) / 2;
    this.attr("transform", `translate(${x}, ${y}) scale(${scale})`);
  }

  private savePosition(group: d3.Selection<Group>, node: d3.Selection<Node>, link: d3.Selection<Link>) {
    this.positionCache?.save(group, node, link);
  }

  // Options and their results that change the calculated positions. The position cache misses when one of them changes.
  private layoutInputs(links: Link[], positionHint: NodePosition[] | undefined) {
    return {
      size: this.options.size,
      nodeSize: this.options.nodeSize,
      nodeMargin: this.options.nodeMargin,
      groupPadding: this.options.groupPadding,
      initialTicks: this.options.initialTicks,
      ticks: this.options.ticks,
      positionHint,
      positionConstraints: this.cola.constraints(),
      distance: links.map((l) => this.cola.getLinkLength(l)),
    };
  }

  // Give the constraints to WebCola. orderedGroups holds the groups of constraints with ordered: true in their order.
  private applyConstraints(constraints: PositionConstraint[], nodes: Node[]) {
    const colaConstraints: WebColaConstraint[] = [];
    const orderedGroups: OrderedGroup[] = [];
    // the last ordered group on each axis
    const last: { x?: OrderedGroup; y?: OrderedGroup } = {};

    for (const constraint of constraints) {
      const { axis } = constraint;

      for (const ns of constraint.nodesCallback(nodes)) {
        // webcola throws on an alignment without nodes
        if (ns.length === 0) {
          continue;
        }

        colaConstraints.push({
          type: "alignment",
          axis,
          offsets: ns.map((n) => ({ node: n.id, offset: 0 })),
        });

        if (!constraint.ordered) {
          continue;
        }

        // Place this group after the previous ordered group on the same axis by a WebCola separation between the first
        // nodes of the two groups. The WebCola alignment above keeps the other nodes of this group with the first node.
        const gap =
          (constraint.gap ?? 0) +
          // node width or height
          (this.options.nodeSize[axis] + 2 * this.options.nodeMargin[axis]);
        const previous = last[axis];

        if (previous) {
          colaConstraints.push({
            type: "separation",
            axis,
            left: previous.nodes[0].id,
            right: ns[0].id,
            gap,
          });
        }

        last[axis] = { axis, gap, nodes: ns };
        orderedGroups.push(last[axis]);
      }
    }

    this.cola.constraints(colaConstraints);
    return { orderedGroups };
  }

  // Move each ordered group to start after the previous group on the same axis. WebCola keeps the order of overlapping
  // nodes from their start positions, and does not satisfy a separation against that order.
  private preorderGroups(groups: OrderedGroup[]) {
    const end: { x?: number; y?: number } = {};

    for (const { axis, gap, nodes } of groups) {
      // topmost node of a group on axis "y", or leftmost node of a group on axis "x"
      const start = Math.min(...nodes.map((n) => n[axis]));
      const shift = Math.max(0, (end[axis] ?? -Infinity) + gap - start);

      for (const n of nodes) {
        n[axis] += shift;
      }

      end[axis] = Math.max(...nodes.map((n) => n[axis]));
    }
  }

  private removeConstraints() {
    this.cola.constraints([]);
  }
}

const Pluggable = (Base: typeof DiagramBase) => {
  class Diagram extends Base {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    static plugin(cls: PluginClass, options: Record<string, any> = {}) {
      cls.load(Group, Node, Link, options);
    }
  }

  return Diagram;
};

const Eventable = (Base: typeof DiagramBase) => {
  class Diagram extends Base {
    private dispatch: d3.Dispatch;

    constructor(container: string, urlOrData: string | InetHengeDataType, options: DiagramOptionType) {
      super(container, urlOrData, options);

      this.dispatch = d3.dispatch("rendered");
    }

    render(arg: InetHengeDataType) {
      super.render(arg);
      this.dispatch.rendered();
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    on(name: string, callback: () => any) {
      this.dispatch.on(name, callback);
    }
  }

  return Diagram;
};

class PluggableDiagram extends Pluggable(DiagramBase) {}

export class Diagram extends Eventable(PluggableDiagram) {}
