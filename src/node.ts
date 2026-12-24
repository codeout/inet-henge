import * as d3 from "d3";

import type { MetadataType } from "./metadata";
import { Metadata } from "./metadata";
import type { NodePosition } from "./position_cache";
import type { Color, NodeDataType } from "./types/inet-henge";
import { classify } from "./util";

export type NodeMargin = number | { x: number; y: number };

export type NodeOptions = {
  width: number;
  height: number;
  margin: NodeMargin;
  metaKeys: string[];
  color: Color;
  tooltip: boolean;
};

export type Constructor = (data: NodeDataType, id: number, options: NodeOptions) => void;

class NodeBase {
  private static all: Record<string, number> | null;

  public name: string;
  public group: string[];
  public metaList: MetadataType[];
  public meta: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  public x!: number;
  public y!: number;

  private icon: string;
  private extraClass: string;
  private width: number;
  private height: number;
  private margin: { x: number; y: number };
  private padding: number;
  private tspanOffset: string;

  constructor(
    data: NodeDataType,
    public id: number,
    private options: NodeOptions,
  ) {
    this.name = data.name;
    this.group = typeof data.group === "string" ? [data.group] : data.group || [];
    this.icon = data.icon;
    this.metaList = new Metadata(data.meta).get(options.metaKeys);
    this.meta = data.meta;
    this.extraClass = data.class || "";

    // the margin enlarges the box for the layout, and keeps the drawn rect at the same size
    const margin = options.margin;
    this.margin = typeof margin === "number" ? { x: margin, y: margin } : { x: margin?.x || 0, y: margin?.y || 0 };
    this.width = (options.width || 60) + 2 * this.margin.x;
    this.height = (options.height || 40) + 2 * this.margin.y;
    this.padding = 3;
    this.tspanOffset = "1.1em";

    this.register(id);
  }

  private register(id: number) {
    Node.all ||= {};
    Node.all[this.name] = id;
  }

  transform() {
    const x = this.x - this.width / 2 + this.padding + this.margin.x;
    const y = this.y - this.height / 2 + this.padding + this.margin.y;
    return `translate(${x}, ${y})`;
  }

  private nodeWidth() {
    return this.width - 2 * (this.padding + this.margin.x);
  }

  private nodeHeight() {
    return this.height - 2 * (this.padding + this.margin.y);
  }

  private xForText() {
    return this.nodeWidth() / 2;
  }

  private yForText() {
    // put the baseline 3px below the center of the rect
    return this.nodeHeight() / 2 + 3;
  }

  static idByName(name: string) {
    if (!Node.all || Node.all[name] === undefined) {
      throw `Unknown node "${name}"`;
    }
    return Node.all[name];
  }

  public nodeId() {
    return classify(this.name);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  static render(layer: d3.Selection<any>, nodes: Node[]) {
    const node: d3.Selection<Node> = layer
      .selectAll(".node")
      .data(nodes)
      .enter()
      .append("g")
      .attr("id", (d) => d.nodeId())
      .attr("name", (d) => d.name)
      .attr("transform", (d) => d.transform());

    node.each(function (this: SVGGElement, d) {
      if (d.icon) {
        Node.appendImage(this);
      } else {
        Node.appendRect(this);
      }

      Node.appendText(this);
    });

    return node;
  }

  private static appendText(container: SVGGElement) {
    const text = (d3.select(container) as d3.Selection<Node>)
      .append("text")
      .attr("text-anchor", "middle")
      .attr("x", (d) => d.xForText())
      .attr("y", (d) => d.yForText());
    text
      .append("tspan")
      .text((d) => d.name)
      .attr("x", (d) => d.xForText());

    text.each((d) => {
      // show meta only when "tooltip" option is not configured
      if (!d.options.tooltip) {
        Node.appendMetaText(text, d.metaList);
      }
    });
  }

  private static appendMetaText(container: d3.Selection<Node>, meta: MetadataType[]) {
    for (const m of meta) {
      container
        .append("tspan")
        .attr("x", (d) => d.xForText())
        .attr("dy", (d) => d.tspanOffset)
        .attr("class", m.class)
        .text(m.value);
    }
  }

  private static appendImage(container: SVGGElement) {
    (d3.select(container) as d3.Selection<Node>)
      .attr("class", (d) => `node image ${classify(d.name)} ${d.extraClass}`)
      .append("image")
      .attr("xlink:href", (d) => d.icon)
      .attr("width", (d) => d.nodeWidth())
      .attr("height", (d) => d.nodeHeight());
  }

  private static appendRect(container: SVGGElement) {
    (d3.select(container) as d3.Selection<Node>)
      .attr("class", (d) => `node rect ${classify(d.name)} ${d.extraClass}`)
      .append("rect")
      .attr("width", (d) => d.nodeWidth())
      .attr("height", (d) => d.nodeHeight())
      .attr("rx", 5)
      .attr("ry", 5)
      // every node passes the same key, which gives every node the same color
      .attr("fill", (d) => d.options.color("node"));
  }

  static tick(node: d3.Selection<Node>) {
    node.attr("transform", (d) => d.transform());
  }

  static setPosition(node: d3.Selection<Node>, position: NodePosition[]) {
    node.attr("transform", (d, i) => {
      if (
        position[i]?.x !== null &&
        position[i]?.x !== undefined &&
        position[i]?.y !== null &&
        position[i]?.y !== undefined
      ) {
        d.x = position[i].x;
        d.y = position[i].y;
      }
      return d.transform();
    });
  }

  static reset() {
    Node.all = null;
  }
}

const Eventable = (Base: typeof NodeBase) => {
  class EventableNode extends Base {
    private dispatch: d3.Dispatch;

    constructor(data: NodeDataType, id: number, options: NodeOptions) {
      super(data, id, options);

      this.dispatch = d3.dispatch("rendered");
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    static render(layer: d3.Selection<any>, nodes: Node[]) {
      const node = super.render(layer, nodes);

      (node as unknown as d3.Selection<EventableNode>).each(function (this: SVGGElement, d) {
        d.dispatch.rendered(this);
      });

      return node;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    on(name: string, callback: (element: SVGGElement) => any) {
      this.dispatch.on(name, callback);
    }
  }

  return EventableNode;
};

class EventableNode extends Eventable(NodeBase) {}

const Pluggable = (Base: typeof EventableNode) => {
  class Node extends Base {
    private static pluginConstructors: Constructor[] = [];

    constructor(data: NodeDataType, id: number, options: NodeOptions) {
      super(data, id, options);

      for (const constructor of Node.pluginConstructors) {
        // call Pluggable at last as constructor may call methods defined in other classes
        constructor.bind(this)(data, id, options);
      }
    }

    static registerConstructor(func: Constructor) {
      this.pluginConstructors.push(func);
    }
  }

  return Node;
};

// Call Pluggable at last as constructor may call methods defined in other classes
class Node extends Pluggable(EventableNode) {}

export { Node };
