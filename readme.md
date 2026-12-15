# PostHTML Render

Serializes a [PostHTML](https://github.com/posthtml/posthtml) tree to HTML/XML.
No runtime dependencies. Node.js 12 or newer, CommonJS and ES modules, and
TypeScript declarations that work with TypeScript 4.3 and newer.

## Install

```sh
npm install posthtml-render
```

## Usage

```js
const {render} = require('posthtml-render');

render({
  tag: 'ul',
  attrs: {class: 'list'},
  content: ['one', 'two', 'three'].map(content => ({tag: 'li', content})),
});
// <ul class="list"><li>one</li><li>two</li><li>three</li></ul>
```

```js
import {render} from 'posthtml-render';
```

Named imports work on Node.js 14.13 and newer. On older versions use
`import renderer from 'posthtml-render'`, with `--experimental-modules` before 12.17.

```ts
import {render, quoteStyleEnum} from 'posthtml-render';
import type {Node, Options} from 'posthtml-render';

const tree: Node[] = [{tag: 'p', content: ['Hello!']}];
const html: string = render(tree, {quoteStyle: quoteStyleEnum.Double});
```

The declarations are self-contained; the parser does not need to be installed.

## Tree

`render(tree, options?)` accepts a string, number, node object or array and
returns a string. Without a tree it returns an empty string.

- `tag`: defaults to `div`; `false` renders only the content.
- `attrs`: `true` renders the name alone, `false` omits the attribute.
- `content`: text, numbers, nodes and nested arrays. Text, comments and
  directives are not escaped.

Rendering normalizes scalar `content` into arrays in place.

`posthtml-parser` 0.13 sets `plaintext: true` on `<plaintext>`: its content is
the rest of the source as text, so nothing is rendered after that element. Trees
from older parsers have no flag, and `<plaintext>` renders like any other element.

## Options

| Option | Default | Description |
| --- | --- | --- |
| `singleTags` | `[]` | Extra single-tag names or regular expressions. |
| `closingSingleTag` | `'default'` | `'default'` renders `<br>`, `'tag'` `<br></br>`, `'slash'` `<br />`, `'closeAs'` follows each node's `closeAs`. |
| `quoteAllAttributes` | `true` | Quote attribute values even when quotes are optional. |
| `replaceQuote` | `true` | Replace `"` in non-JSON string values with `&quot;`. |
| `quoteStyle` | `2` | `0` for smart, `1` for single, `2` for double quotes. |

### Single tags

```js
render({tag: 'custom'}, {singleTags: ['custom']}); // <custom>
render({tag: '%=title%'}, {singleTags: [/^%.*%$/]}); // <%=title%>
render({tag: 'custom', closeAs: 'slash'}, {closingSingleTag: 'closeAs'}); // <custom />
```

String names are compared with the lowercased tag name, regular expressions
with the original one. For TypeScript, use the exported
`closingSingleTagOptionEnum` and `closingSingleTagTypeEnum` values.

### Attribute quotes

```js
const link = {tag: 'a', attrs: {href: '/about/'}};
render(link); // <a href="/about/"></a>
render(link, {quoteAllAttributes: false}); // <a href=/about/></a>
```

Values with characters that require quotes stay quoted. A quoting heuristic,
not JSON validation: objects with quoted keys and arrays of them use single
quotes regardless of `quoteStyle`. `{"active": isActive}` keeps its double
quotes, while `{}`, `[]` and `[1,2]` follow the normal rules.

If an attribute that would use single quotes contains an apostrophe, the
renderer uses double quotes and escapes any embedded `"` as `&quot;`. This
also applies to JSON-like values and when `replaceQuote` is `false`.

For non-JSON values, `replaceQuote` runs before the quote style is chosen:

```js
const image = {tag: 'img', attrs: {onload: 'testFunc("test")'}};
render(image); // <img onload="testFunc(&quot;test&quot;)">
render(image, {replaceQuote: false, quoteStyle: 1}); // <img onload='testFunc("test")'>
```

## Contributing

See [Contributing](.github/CONTRIBUTING.md).
