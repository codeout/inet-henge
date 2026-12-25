# inet-henge.js

inet-henge.js generates d3.js based Auto Layout Network Diagram from JSON data.  
inet-henge helps you draw it by calculating coordinates automatically, placing nodes and links in SVG format.

Each object is draggable and zoomable.

![stone-henge](https://c3.staticflickr.com/6/5480/11307043746_b3b36ccf34_h.jpg)

All you have to do are:

1. Define nodes identified by name
2. Define links by specifying both end nodes
3. Show in a browser. That's it.

JSON example:

```json
{
  "nodes": [
    { "name": "A" },
    { "name": "B" }
  ],

  "links": [
    { "source": "A", "target": "B" }
  ]
}
```

## Getting Started

```zsh
npm install inet-henge

# or

git clone https://github.com/codeout/inet-henge.git
```

Then host the root directory in your favorite web server.

```
ruby -run -e httpd . -p 8000
```

Now you can see `http://localhost:8000/example`.

```
python -m SimpleHTTPServer  # python2
python -m http.server       # python3

or

php -S 127.0.0.1:8000
```

are also available to start a web server.

## Demo

- [Shownet 2017 Network](https://codeout.github.io/inet-henge/shownet2017.html)
- [Shownet 2016 Network](https://codeout.github.io/inet-henge/shownet2016.html)

## Usage

In example [here](https://github.com/codeout/inet-henge/blob/main/example/shownet.html), load related assets at first:

- d3.js v3
- cola.js
  - :warning: **It doesn't support d3.js v4** :warning:
- inet-henge.js

```html
<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />

    <!-- You can customize a style of network diagram by CSS -->
    <link href="style.css" rel="stylesheet" />

    <script src="https://cdnjs.cloudflare.com/ajax/libs/d3/3.5.17/d3.js"></script>
    <script src="../vendor/cola.min.js"></script>
    <script src="../inet-henge.js"></script>
  </head>
```

define a blank container:

```html
<body>
  <div id="diagram"></div>
</body>
```

and render your network diagram:

```html
  <script>
   new Diagram("#diagram", "shownet.json").init("interface");
  </script>
</html>
```

Object is also acceptable:

```html
  <script>
    const data = {
      "nodes": [{ "name": "A" }, { "name": "B" }],
      "links": [{ "source": "A", "target": "B" }]
    };
   new Diagram("#diagram", data).init("interface");
  </script>
</html>
```

inet-henge.js renders your network diagram as SVG within `<div id="diagram"></div>`. In the example above the diagram also displays metadata labelled `"interface"` which defined in JSON data.

![Shownet2016 example](https://raw.githubusercontent.com/codeout/inet-henge/main/example/images/shownet.png)

### JSON Data

Minimal json looks like:

```json
{
  "nodes": [
    { "name": "A" },
    { "name": "B" }
  ],

  "links": [
    { "source": "A", "target": "B" }
  ]
}
```

You can specify node icon by URL:

```json
  "nodes": [
    { "name": "dceast-ne40e", "icon": "./images/router.png" }
  ]
```

Metadata to display on network diagrams:

```js
new Diagram("#diagram", "index.json").init("interface");
```

```json
  "links": [
    {
      "source": "noc-asr9904", "target": "noc-ax8616r",
      "meta": {
        "interface": { "source": "0-0-0-2", "target": "1-1" }
      }
    }
  ]
```

:point_up: This will render metadata on both ends of links.

### Node Group

Nodes get rendered in groups when you specify which node belongs to which group by regular expression.

When the first three characters describe POP name, you can group nodes by doing this:

```javascript
const diagram = new Diagram("#diagram", "data.json", { pop: /^.{3}/ });
```

### Labels

When `init()` API is called with arguments, inet-henge finds corresponding metadata and show them as labels.

To place a loopback address on nodes:

```js
new Diagram("#diagram", "index.json").init("loopback");
```

```json
{
  "nodes": [
    { "name": "Node 1", "meta": { "loopback": "10.0.0.1" } },
    ...
  ],
  ...
}
```

![Label on node](https://raw.githubusercontent.com/codeout/inet-henge/main/example/images/node_label.png)

To place link and interface names:

```js
new Diagram("#diagram", "index.json").init("bandwidth", "intf-name");
```

```js
{
  ...
  "links": [
    {
      "source": "Node 1", "target": "Node 2",
      "meta": {
        "bandwidth": "10G",
        "intf-name": { "source": "interface A", "target": "interface B" }
      }
    },
    ...
  ]
```

![Label on link](https://raw.githubusercontent.com/codeout/inet-henge/main/example/images/link_label.png)

### Node Size

You can change node width and height:

```js
const diagram = new Diagram("#diagram", "data.json", { nodeSize: { x: 120, y: 30 } });
```

![Node Size](https://raw.githubusercontent.com/codeout/inet-henge/main/example/images/node_size.png)

Width `60` and height `40` (px) by default. A number such as `nodeSize: 50` sets both. An axis left out of the object, such as `y` in `nodeSize: { x: 120 }`, takes the default.

### Node Margin

You can add space around each node without changing the node size:

```js
const diagram = new Diagram("#diagram", "data.json", { nodeMargin: 15 });
// or set each axis
const diagram = new Diagram("#diagram", "data.json", { nodeMargin: { x: 15 } });
```

The layout keeps nodes at least `2 * x` (px) apart horizontally and `2 * y` (px) vertically, which helps long node names not to overlap. A number sets both. An axis left out of the object takes the default `0`.

### Link Width

You can use `linkWidth()` API to customize link widths. The argument should be a function which calculates metadata and returns value for `stroke-width` of SVG.

```js
const diagram = new Diagram("#diagram", "index.json");
diagram.linkWidth(function (link) {
  if (!link)
    return 1;  // px
  else if (link.bandwidth === "100G")
    return 10; // px
  else if (link.bandwidth === "10G")
    return 3;  // px
  else if (link.bandwidth === "1G")
    return 1;  // px
});
diagram.init("bandwidth");
```

```json
  "links": [
    { "source": "Node 1", "target": "Node 2", "meta": { "bandwidth": "1G" }},
    { "source": "Node 1", "target": "Node 3", "meta": { "bandwidth": "10G" }},
    { "source": "Node 2", "target": "Node 3", "meta": { "bandwidth": "100G" }}
  ]
```

![Link width](https://raw.githubusercontent.com/codeout/inet-henge/main/example/images/link_width.png)

:warning: Make sure no stylesheet overrides customized link widths. :warning:

### Group Size

You can specify padding to increase the size of groups (default: 1):

```js
const diagram = new Diagram("#diagram", "data.json", { groupPadding: 30 });
```

![Group Size](https://raw.githubusercontent.com/codeout/inet-henge/main/example/images/group_size.png)

:bulb: Position calculation sometimes gets stuck when increasing `groupPadding`. [initialTicks](#ticks) may help in such cases.

### Ticks

You can specify the number of steps (called as ticks) to calculate with [d3-force](https://github.com/d3/d3-force/blob/master/README.md) layout. Bigger ticks typically converge on a better layout, but it will take much longer until settlement. The default value is 1000.

```javascript
const diagram = new Diagram("#diagram", "data.json", { ticks: 3000 });
```

For large scale network diagrams, you can also specify the number of initial unconstrained ticks.

```javascript
const diagram = new Diagram("#diagram", "data.json", { initialTicks: 100, ticks: 100 });
```

inet-henge calculates the layout in two iteration phases:

1. Initial iteration with no constraints. ( default: 0 tick )
2. The main iteration with constraints that apply groups as bounding boxes, prevent nodes and groups from overlapping with each other, and so on. ( default: 1000 ticks )

If you increase `initialTicks`, inet-henge calculates faster in exchange for network diagram precision so that you can decrease `ticks` which is the number of main iteration steps.

20 ~ 100 `initialTicks` and 70 ~ 100 `ticks` should be good start for 800 nodes with 950 links for example. It takes 20 ~ 30 seconds to render in the benchmark environment.

### Position Cache

inet-henge caches a calculated position of nodes, groups, and links for the next rendering. If you load the same JSON data with the same layout options, inet-henge places the elements at the cached positions and skips the calculation. The layout options are `size`, `nodeSize`, `nodeMargin`, `groupPadding`, `initialTicks`, `ticks`, `distance`, `positionHint` and `positionConstraints`. For the callbacks and a `distance` function, inet-henge compares what they return for the data. When one of them changes, inet-henge calculates the layout again and replaces the cache. You can disable this behavior with `positionCache` option.

```javascript
const diagram = new Diagram("#diagram", "data.json", { positionCache: false });
```

With `positionCache: true`, inet-henge saves only the calculated layout. To save positions after dragging, see [Save positions after dragging nodes](#save-positions-after-dragging-nodes).

### SVG viewport size

You can change svg's viewport size:

```js
const diagram = new Diagram("#diagram", "data.json", { size: { x: 1200, y: 600 } });
```

This will generate:

```html
<svg width="1200" height="600">
```

Width `960` and height `600` (px) by default. A number such as `size: 800` sets both. An axis left out of the object takes the default.

### Style

inet-henge generates an SVG image, so you can customize the style by using CSS.

### Display bundles

You can display multiple links between nodes by setting `bundle: true` in the constructor like:

```html
<script>
  const diagram = new Diagram("#diagram", "index.json", { pop: /^([^\s-]+)-/, bundle: true });
  diagram.init("loopback", "interface");
</script>
```

![Bundle example](https://raw.githubusercontent.com/codeout/inet-henge/main/example/images/bundle01.png)

Nodes are connected to each other with a single link by default.

### Save positions after dragging nodes

You can save positions of all nodes in browser even after dragging them by setting `positionCache: "fixed"` in the constructor like:

```html
<script>
  const diagram = new Diagram("#diagram", "index.json", { pop: /^([^\s-]+)-/, positionCache: "fixed" });
  diagram.init("loopback", "interface");
</script>
```

### Position hinting

You can provide the coordinates of nodes as position hints to place them where you want. inet-henge calculates the layout by considering them. It refers to position cache over hint when there is a cache for the same hints.

:bulb: They are "hints". Nodes won't be strictly placed there.

```js
const diagram = new Diagram("#diagram", "index.json", {
  pop: /^([^\s-]+)-/,
  bundle: true,
  positionHint: {
    nodeCallback: (node) => {
      const [_, pop] = node.name.match(/^([^\s-]+)-/);

      // specify the position of nodes in POP01
      if (pop === "POP01") {
        return { x: 600, y: 330 };
      }

      // unspecified
      return null;
    },
  },
});

diagram.init("loopback", "interface", "description", "type");
```

- Use `nodeCallback` option to specify per node.
  - The `Node` object is passed as an argument.
  - Return value should be an object like `{x: 600, y: 330}`.
  - If the callback returns `null`, this means that the node position is unspecified.

![Position hinting](https://raw.githubusercontent.com/codeout/inet-henge/main/example/images/position_hints.png)

#### :bulb: How position hinting works

The position hints are initial positions technically.

1. inet-henge places nodes according to the hints.
   - When no hint is specified, the node will be placed in the center of the diagram.
2. Then, it starts [the ticks calculation](#Ticks).

### Metadata tooltip

You can display node metadata in the tooltip, instead of always showing as node text, by setting `tooltip: "click"` in the constructor like:

```html
<script>
  const diagram = new Diagram("#diagram", "index.json", { pop: /^([^\s-]+)-/, tooltip: "click" });
  diagram.init("description", "type");
</script>
```

In the example above, `description` and `type` will be displayed.

```json
  "nodes": [
    { "name": "POP01-bb01", "meta": {"description": "This is a router", "type": "Backbone"}, "icon": "./images/router.png" },
    { "name": "POP01-bb02", "meta": {"description": "This is a router", "type": "Backbone"}, "icon": "./images/router.png" },
    { "name": "POP01-ag01", "meta": {"description": "This is a router", "type": "Aggregation"}, "icon": "./images/switch.png" },
    { "name": "POP01-ag02", "meta": {"description": "This is a router", "type": "Aggregation"}, "icon": "./images/switch.png" },
```

![Metadata tooltip](https://raw.githubusercontent.com/codeout/inet-henge/main/example/images/tooltip.png)

:bulb: `tooltip: "hover"` is also available.

#### Hyperlink in tooltop

You can show `<a href="...">...</a>` in node metadata tooltips.

```html
<script>
  const diagram = new Diagram("#diagram", "index.json", {
    pop: /^([^\s-]+)-/,
    bundle: true,
    tooltip: "click",
    href: (t, type) => {
      switch (type) {
        case "node":
          // {
          //   "name": "POP01-bb01",
          //   "meta": { "description": "This is a router", "type": "Backbone" },
          //   "icon": "./images/router.png"
          // }
          return `https://example.com/node/${tooltip.node.meta?.type}/${tooltip.node.name}`;
        case "link":
          // {
          //   "source": "POP03-bb01",
          //   "target": "POP03-bb02",
          //   "meta": { "interface": { "source": "ge-0/0/0", "target": "Te0/0/0/0" } }
          // }
          return `https://example.com/link/${tooltip.link.source.name}-${tooltip.link.target.name}`;
      }
    }
  });
  diagram.init("interface", "description", "type");
</script>
```

This example above will generate `<a href="https://example.com/node/Backbone/POP01-bb02">...</a>`.

:bulb: Use `tooltip: "click"` to make tooltips sticky.

### Initial Position and Scale

You can specify initial position and scale of diagram.

```html
<script>
  const diagram = new Diagram("#diagram", "index.json");
  diagram.init();

  // move 100px in both x and y, and show in 1/2 scale
  diagram.attr("transform", "translate(100, 100) scale(0.5)");
</script>
```

### Fit to the view

After the layout, inet-henge centers the diagram in the svg. When the diagram is larger than the svg, inet-henge scales it down to show the whole diagram with 20px padding. It never enlarges a small diagram. Zooming and panning start from the fitted view. A transform given by `diagram.attr("transform", ...)` right after `diagram.init()` wins over `fit`. `fit` works with the position cache as well, and does not change the cached positions. Set `fit: false` to show the diagram at the calculated positions without centering or scaling it.

```js
const diagram = new Diagram("#diagram", "index.json", { fit: false });
```

## Experimental Features

:warning: Those features may work, but still under development. The behavior might be changed :warning:

### Position constraints

You can apply x-axis or y-axis based position constraints to nodes.

Here is [an example](https://codeout.github.io/inet-henge/clos.html).

![Position constraints](https://raw.githubusercontent.com/codeout/inet-henge/main/example/images/clos.png)

```html
<script>
  const diagram = new Diagram("#diagram", "clos.json", {
    positionHint: {
      nodeCallback: (node) => {
        switch (true) {
          // spines, leaves, and servers from the top
          case /^spine/.test(node.name):
            return { x: 300, y: 100 };
          case /^leaf/.test(node.name):
            return { x: 300, y: 200 };
          case /^server/.test(node.name):
            return { x: 300, y: 300 };
        }
      }
    },
    positionConstraints: [{
      axis: "y",
      nodesCallback: (nodes) => [
        // all spines should be in line in y-axis. leaves and servers as well.
        nodes.filter((n) => /^spine/.test(n.name)),
        nodes.filter((n) => /^leaf/.test(n.name)),
        nodes.filter((n) => /^server/.test(n.name)),
      ]
    }]
  });
  diagram.init();
</script>
```

- Use `nodesCallback` option to create node groups.
  - The Node object is passed as an argument.
  - Individual constraints will be applied to each group.
  - An empty group is ignored.

#### Order of groups

Set `ordered: true` to place the groups along the axis in the order they appear: from top to bottom with `axis: "y"`, and from left to right with `axis: "x"`. In the example above, `axis: "y"` with `ordered: true` places spines above leaves, and leaves above servers, even without position hints.

```js
positionConstraints: [{
  axis: "y",
  ordered: true,
  gap: 80,
  nodesCallback: (nodes) => [
    nodes.filter((n) => /^spine/.test(n.name)),
    nodes.filter((n) => /^leaf/.test(n.name)),
    nodes.filter((n) => /^server/.test(n.name)),
  ],
}]
```

- The order covers every group of the constraints with `ordered: true` and the same `axis`: the groups of the first constraint come first, in the order `nodesCallback` returns them, then the groups of the next constraint, and so on. One constraint per group works as well as one constraint with all groups.
- To place the groups from bottom to top or from right to left, return them in the reverse order from `nodesCallback`.
- `gap` is the minimum space (px) between a group and the previous group, measured between the layout boxes of their nodes. A layout box is the node size plus `nodeMargin` on each side. inet-henge uses `gap` only with `ordered: true`. It defaults to `0`, which makes the layout boxes of neighbouring groups touch without overlapping. In the example above, the layout boxes of spines and leaves, and of leaves and servers, are at least 80px apart. The distance can be larger than `gap`, for example when links or [node groups](#Node-Group) need more space.
- Keep a node in one ordered group per axis. A node in two ordered groups pulls both groups to the same position, and the order between them is not kept.
- inet-henge applies constraints only while it calculates the layout. Dragging a node afterwards does not keep the order.

You may want to define [Position hinting](#position-hinting) besides constraints.
Please note that hint is just a hint and nodes won't be strictly placed there, while constraint is always satisfied.

### Internal groups

You can display node type based groups in POP-based [Node group](#Node-Group) by `group` definition in each node.

```json
  "nodes": [
    { "name": "POP01-bb01", "group": "core", "icon": "./images/router.png" },
    { "name": "POP01-bb02", "group": "core", "icon": "./images/router.png" },
    ...
```

![Internal group](https://raw.githubusercontent.com/codeout/inet-henge/main/example/images/internal_group.png)

### Bundle Mark

You can show a "tie" over bundled links by `bundle:` definition in each link.

```json
  "links": [
    { "source": "POP01-bb01", "target": "POP01-bb02", "bundle": "lag 1" },
    { "source": "POP01-bb01", "target": "POP01-bb02", "bundle": "lag 1" },
    { "source": "POP01-bb01", "target": "POP01-bb02"}
  ]
```

![Bundle example](https://raw.githubusercontent.com/codeout/inet-henge/main/example/images/bundle02.png)

- Define bundle name as `bundle:` to specify which link belongs to the bundle ( integer or string value )
- Set `bundle: true` when initializing `Diagram`. See [Display bundles](#display-bundles) section for details.
- inet-henge draws a "tie" when there are multiple links in bundle among the same node pair. It doesn't draw the mark between different node pairs, even when bundle names are the same.

:warning: Multi-chassis bundling is not supported.

## Plugins

| Name                                                            | Note                              |
| --------------------------------------------------------------- | --------------------------------- |
| [Removable Node Plugin](../../tree/main/plugins/removable_node) | Hide and show nodes by key inputs |
| [Arrows Link Plugin](../../tree/main/plugins/arrows_link)       | Make links bidirectional arrows   |

## Contributing

Please report issues or enhancement requests to [GitHub issues](https://github.com/codeout/inet-henge/issues).
For questions or feedbacks write to my twitter @codeout.

Or send a pull request to fix.

## Copyright and License

Copyright (c) 2016-2026 Shintaro Kojima. Code released under the [MIT license](LICENSE).
