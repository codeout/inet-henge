import md5 from "crypto-js/md5";
import type * as d3 from "d3";

import type { Group } from "./group";
import type { Link } from "./link";
import type { Node } from "./node";
import type { InetHengeDataType } from "./types/inet-henge";

export type GroupPosition = { x: number; y: number; width: number; height: number };
export type NodePosition = { x: number; y: number };
export type LinkPosition = { x1: number; y1: number; x2: number; y2: number };
type ExtendedInetHengeDataType = InetHengeDataType & { pop: string; layoutInputs?: Record<string, unknown> };
type CacheDataType = {
  md5: string;
  group: GroupPosition[];
  node: NodePosition[];
  link: LinkPosition[];
};

export class PositionCache {
  private readonly cachedMd5: string | undefined;
  public group!: GroupPosition[];
  public node!: NodePosition[];
  public link!: LinkPosition[];

  constructor(
    public data: InetHengeDataType,
    public pop?: RegExp,
    public layoutInputs?: Record<string, unknown>,
    md5?: string,
  ) {
    // properties below can be undefined
    this.cachedMd5 = md5;
  }

  private static getAll(): Record<string, CacheDataType> {
    const raw = localStorage.getItem("positionCache");
    return (raw && JSON.parse(raw)) || {};
  }

  private static key() {
    return `${location.pathname}${location.search}`;
  }

  private static get() {
    return this.getAll()[this.key()] || ({} as CacheDataType);
  }

  save(group: d3.Selection<Group>, node: d3.Selection<Node>, link: d3.Selection<Link>) {
    const cache = PositionCache.getAll();
    cache[PositionCache.key()] = {
      md5: this.md5(),
      group: this.groupPosition(group),
      node: this.nodePosition(node),
      link: this.linkPosition(link),
    };

    localStorage.setItem("positionCache", JSON.stringify(cache));
  }

  private md5(data?: ExtendedInetHengeDataType, pop?: RegExp) {
    data = structuredClone(data || this.data) as ExtendedInetHengeDataType;
    data.pop = String(pop || this.pop);
    if (data.pop === "undefined") {
      data.pop = "null"; // unify undefined with null
    }
    data.layoutInputs = this.layoutInputs;

    if (data.nodes) {
      for (const i of data.nodes) {
        const partial = i as Partial<typeof i>;
        delete partial.icon;
        delete partial.meta;
      }
    }
    if (data.links) {
      for (const i of data.links) {
        const partial = i as Partial<typeof i>;
        delete partial.meta;
      }
    }

    return md5(JSON.stringify(data)).toString();
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private groupPosition(group: d3.Selection<any>) {
    const position: GroupPosition[] = [];

    group.each((d) => {
      position.push({
        x: d.bounds.x,
        y: d.bounds.y,
        width: d.bounds.width(),
        height: d.bounds.height(),
      });
    });

    return position;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private nodePosition(node: d3.Selection<any>) {
    const position: NodePosition[] = [];

    node.each((d: Node) => {
      position.push({
        x: d.x,
        y: d.y,
      });
    });

    return position;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private linkPosition(link: d3.Selection<any>) {
    const position: LinkPosition[] = [];

    link.each((d) => {
      position.push({
        x1: d.source.x,
        y1: d.source.y,
        x2: d.target.x,
        y2: d.target.y,
      });
    });

    return position;
  }

  // True when the cache holds one position for every element in these selections
  fits(group: d3.Selection<Group>, node: d3.Selection<Node>, link: d3.Selection<Link>) {
    return (
      this.group?.length === group.size() && this.node?.length === node.size() && this.link?.length === link.size()
    );
  }

  private match(data: InetHengeDataType, pop: RegExp | undefined) {
    return this.cachedMd5 === this.md5(data as ExtendedInetHengeDataType, pop);
  }

  static load(data: InetHengeDataType, pop: RegExp | undefined, layoutInputs: Record<string, unknown>) {
    const cache = this.get();
    if (!cache) {
      return;
    }

    const position = new PositionCache(data, pop, layoutInputs, cache.md5);
    if (!position.match(data, pop)) {
      return;
    }

    // if data, pop and layout inputs match saved md5
    position.group = cache.group;
    position.node = cache.node;
    position.link = cache.link;

    return position;
  }
}
