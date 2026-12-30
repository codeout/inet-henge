## [1.6.1] - 2026-12-30

### Fixed

- A node or group name with two or more spaces, such as `Tokyo Core East`, was split into several CSS classes on the node, group and link elements


## [1.6.0] - 2026-12-25

### Added

- `nodeMargin` option of `Diagram` to add space around each node for the layout without changing the drawn size of the node
- `size` and `nodeSize` options of `Diagram`, which take a number or `{ x, y }`. They replace `width` and `height`, and `nodeWidth` and `nodeHeight`, which still work.
- `ordered` and `gap` of `positionConstraints` to place the groups along the axis in the order they appear
- `fit` option of `Diagram`, `true` by default, to center the diagram on the first render, and to scale it down when it is larger than the svg. `fit: false` keeps the view of older versions.

### Fixed

- `positionCache: undefined` disabled the position cache instead of using the default
- The position cache was used after a layout option such as `positionHint`, `positionConstraints`, `nodeMargin` or `distance` changed, and the change had no effect. A cache saved by an older version is not used once.
- An empty group returned by `nodesCallback` of `positionConstraints` stopped the rendering
- Wheel and drag on an empty area did not zoom or pan the diagram after zooming out or panning far, where the transparent background did not reach


## [1.5.0] - 2026-09-23

### Added

- `color` option of `Diagram` to choose the fill color of nodes and groups
- React component, published separately as `inet-henge-react`

### Fixed

- `Link.setPosition()` threw `TypeError` when the saved position cache held fewer entries than the diagram
- A render scheduled by `init()` ran after `destroy()` and threw on elements that were already gone
- A stylesheet could not override the fill of `.node rect`, `.group rect` and `.tooltip > path` without `!important`
- `destroy()` removed every svg in the container, not only the one it created

### Removed

- `src/`, `types/`, `example/`, `plugins/*/src/`, the build configuration and the screenshots from the published package


## [1.4.10] - 2026-09-15

### Fixed

- Update dependencies for security fixes


## [1.4.9] - 2026-04-20

### Fixed

- Update dependencies for security fixes


## [1.4.8] - 2025-10-02

### Fixed

- Update dependencies for security fixes


## [1.4.7] - 2024-08-23

### Fixed

- `Link.tick()` unexpectedly threw `TypeError`


## [1.4.6] - 2024-08-18

### Fixed

- Hide link labels when the link having them is too short.
  Otherwise, Chrome ( and Edge ) show them at unexpected positions.


## [1.4.4] - 2024-03-09

### Fixed

- Source node was shown in `target` field of `LinkTooltip`


## [1.4.3] - 2023-09-24

### Fixed

- Define `Diagram.tickCallback` to call in custom `tick` event listener


## [1.4.2] - 2023-08-21

### Fixed

- Link tooltips not following


## [1.4.1] - 2023-08-20

### Fixed

- Tooltips not following dragged group


## [1.4.0] - 2023-08-16

### Added

- `bundle` option of link to show bundle "tie" marks over bundled links
- `positionConstraints` option of `Diagram`
- Link tooltip


## [1.3.1] - 2023-06-10

### Fixed

- Zoom origin when initial translate is specified


## [1.3.0] - 2023-04-12

### Added

- Introduce `nodeCallback` option for position hinting


## [1.2.5] - 2022-12-11

### Added

- Introduce `groupPadding` option to increase the size of groups


## [1.2.4] - 2022-12-01

### Fixed

- Tooltip visibility control along with Bootstrap CSS


## [1.2.2] - 2022-09-26

### Added

- Introduce `nodeWidth` and `nodeHeight` options of `Diagram`


## [1.2.1] - 2022-03-09

### Added

- Introduce `href` option to show `<a/>` in tooltips


## [1.2.0] - 2021-09-27

### Added

- Introduce plugin system.
  - Removable Node Plugin
  - Arrows Link Plugin

### Fixed

- Use md5 instead of sha1 for `positionCache` hash. Bundling crypto results in an unexpectedly huge bundle size.

### Removed

- Remove a deprecated method `Diagram.prototype.link_width`.


## [1.1.1] - 2021-02-01

### Fixed

- CSS escape to avoid `Uncaught DOMException: Failed to execute 'querySelector' on 'Document'`


## [1.1.0] - 2020-11-09

### Added

- Introduce `initialTicks` option for unconstrained initial layout iterations.


## [1.0.2] - 2020-06-29

### Added

- Create an npm package of `inet-henge` so that users can use it in other projects, even customize and rebuild.
- Rewrote all `.js` with `.ts` to reuse in typescript projects.
- Update the build environment, which was `.js` + babel + browserify, with `.ts` + webpack + ts-loader.


## [1.0.0] - 2020-02-25

### Added

- Start versioning.

### Fixed

- Change SVG DOM structure to render link labels in front of nodes.
  - :warning: This change breaks backward compatibility in CSS. Use `.link line` instead of `.link`, `.link text` instead of `.path-label`, and `.link text.hover` instead of `.link:hover ~ .path-label ` for instance.

#### Previous SVG DOM

```svg
<svg width="960" height="600">
    <g>
        <g transform="...">
            <rect width="9600" height="6000" transform="translate(-4800, -3000)" style="opacity: 0;"></rect>

            <!-- Group definition -->
            <g class="group pop03" transform="translate(462.13786327372185, 31.609395906680902)">
                <rect rx="8" ry="8" width="224.02789064247673" height="218.51666231118884" style="fill: rgb(255, 127, 14);"></rect>
                <text>POP03</text>
            </g>

            <!-- Link definition -->
            <g class="path-group">
                <line class="link pop03-bb01 pop03-bb02 pop03-bb01-pop03-bb02 " x1="493.13786327372185" y1="183.41381777944147" x2="574.8771135543029" y2="229.12605821786974" stroke="#7a4e4e" stroke-width="3" id="link2" transform="translate(0, 0)"></line>
                <path class="path" d="M 493.13786327372185 183.41381777944147 L 574.8771135543029 229.12605821786974" id="path2" transform="translate(0, 0)"></path>
                <text class="path-label" pointer-events="none" style="visibility: visible;" transform="rotate(0)">
                    <textPath xlink:href="#path2">
                        <tspan x="20" dy="1.5em" class="interface">ge-0/0/0</tspan>
                    </textPath>
                </text>
                <text class="path-label" pointer-events="none" style="visibility: visible;" transform="rotate(0)">
                    <textPath xlink:href="#path2" class="reverse" text-anchor="end" startOffset="100%">
                        <tspan x="-20" dy="1.5em" class="interface">Te0/0/0/0</tspan>
                    </textPath>
                </text>
            </g>

            <!-- Node definition -->
            <g id="pop03-bb02" name="POP03-bb02" transform="translate(547.8771135543029, 212.12605821786974)" class="node rect pop03-bb02 ">
                <rect width="54" height="34" rx="5" ry="5" style="fill: rgb(255, 187, 120);"></rect>
                <text text-anchor="middle" x="30" y="20">
                    <tspan x="30">POP03-bb02</tspan>
                </text>
            </g>
            ...
        </g>
    </g>
</svg>
```

#### v1.0.0's SVG DOM

```svg
<svg width="960" height="600">
    <g>
        <g transform="...">
            <rect width="9600" height="6000" transform="translate(-4800, -3000)" style="opacity: 0;"></rect>

            <!-- Group definition -->
            <g id="groups">
                ...
                <g class="group pop03" transform="translate(462.13786327372185, 31.609395906680902)">
                    <rect rx="8" ry="8" width="224.02789064247673" height="218.51666231118884" style="fill: rgb(255, 127, 14);"></rect>
                    <text>POP03</text>
                </g>
            </g>

            <!-- Link definition -->
            <g id="links">
                ...
                <g class="link pop03-bb01 pop03-bb02 pop03-bb01-pop03-bb02 ">
                    <line x1="493.13786327372185" y1="183.41381777944147" x2="574.8771135543029" y2="229.12605821786974" stroke="#7a4e4e" stroke-width="3" id="link2" transform="translate(0, 0)"></line>
                    <path d="M 493.13786327372185 183.41381777944147 L 574.8771135543029 229.12605821786974" id="path2" transform="translate(0, 0)"></path>
                </g>
                ...
            </g>

            <!-- Node definition -->
            <g id="nodes">
                ...
                <g id="pop03-bb02" name="POP03-bb02" transform="translate(547.8771135543029, 212.12605821786974)" class="node rect pop03-bb02 ">
                    <rect width="54" height="34" rx="5" ry="5" style="fill: rgb(255, 187, 120);"></rect>
                    <text text-anchor="middle" x="30" y="20">
                        <tspan x="30">POP03-bb02</tspan>
                    </text>
                </g>
                ...
            </g>

            <!-- Link label definition -->
            <g id="link-labels">
                ...
                <g class="link pop03-bb01 pop03-bb02 pop03-bb01-pop03-bb02 ">
                    <text class="path2" transform="rotate(0)" style="visibility: visible;">
                        <textPath xlink:href="#path2">
                            <tspan x="20" dy="1.5em" class="interface">ge-0/0/0</tspan>
                        </textPath>
                    </text>
                    <text class="path2" transform="rotate(0)" style="visibility: visible;">
                        <textPath xlink:href="#path2" class="reverse" text-anchor="end" startOffset="100%">
                            <tspan x="-20" dy="1.5em" class="interface">Te0/0/0/0</tspan>
                        </textPath>
                    </text>
                </g>
                ...
            </g>
        </g>
    </g>
</svg>
```
