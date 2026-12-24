## [0.3.0] - 2026-12-25

### Added

- `nodeMargin`, `size` and `nodeSize` props, which need inet-henge 1.6.0. `size` and `nodeSize` take a number or `{ x, y }`, and replace `width` and `height`, and `nodeWidth` and `nodeHeight`, which still work.
- `ordered` and `gap` in the type of `positionConstraints`
- `fit` prop. The `transform` prop wins over `fit`.


## [0.2.0] - 2026-10-06

### Added

- `transform` prop to set the initial position and scale, applied through `Diagram.attr()` once the diagram exists


## [0.1.0] - 2026-09-23

### Added

- The initial release of `<InetHenge />`, which draws an inet-henge diagram in a React tree
