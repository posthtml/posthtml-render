'use strict';

/**
 * Serialize a PostHTML tree to HTML/XML.
 *
 * The tree and options are structural and independent of parser dependencies.
 * The public declarations are maintained by hand in `types/posthtml-render.d.ts`.
 *
 * @typedef {Object<string, string | number | boolean>} Attributes
 * @typedef {string | number} NodeText
 * @typedef {{line: number, column: number}} Position
 * @typedef {Object} NodeTag
 * @property {string | boolean} [tag] Missing tag defaults to `div`; `false` unwraps the content.
 * @property {Attributes} [attrs]
 * @property {NodeText | Array<Node | Node[]>} [content]
 * @property {{start: Position, end: Position}} [location]
 * @property {boolean} [plaintext] Set by posthtml-parser: its content is the rest of the source as text, so no end tag may follow it.
 * @property {import('../types/posthtml-render').closingSingleTagTypeEnum} [closeAs]
 * @typedef {NodeText | NodeTag} Node
 * @typedef {import('../types/posthtml-render').Options} Options
 */

// Numeric values also expose the reverse mapping of the previous TypeScript
// build, for example `quoteStyleEnum[2] === 'Double'`.
const quoteStyleEnum = {
  Smart: 0,
  Single: 1,
  Double: 2,
  0: 'Smart',
  1: 'Single',
  2: 'Double',
};

const closingSingleTagOptionEnum = {
  tag: 'tag',
  slash: 'slash',
  default: 'default',
  closeAs: 'closeAs',
};

const closingSingleTagTypeEnum = {
  tag: 'tag',
  slash: 'slash',
  default: 'default',
};

const SINGLE_TAGS = [
  'area',
  'base',
  'br',
  'col',
  'command',
  'embed',
  'hr',
  'img',
  'input',
  'keygen',
  'link',
  'menuitem',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
];

const ATTRIBUTE_QUOTES_REQUIRED = /[\t\n\f\r "'`=<>]/;

const defaultOptions = {
  closingSingleTag: undefined,
  quoteAllAttributes: true,
  replaceQuote: true,
  quoteStyle: quoteStyleEnum.Double,
};

// This is a quoting heuristic, not JSON validation. Template expressions
// such as {"active": isActive} also keep their double quotes.
function isJsonAttribute(value) {
  if (!value.includes('"')) {
    return false;
  }

  const text = value.replace(/\s+/g, '');
  let start = 0;
  let end = text.length - 1;

  // Legacy array handling splits on `},{` and only uses the last part.
  // Without a separator, unwrap nested arrays without recursing.
  const separator = text[0] === '[' ? text.lastIndexOf('},{') : -1;
  while (text[start] === '[' && text[end] === ']') {
    end--;
    if (separator !== -1) {
      start = separator + 2;
      break;
    }

    start++;
  }

  if (text[start] !== '{' || text[end] !== '}') {
    return false;
  }

  const quote = text.indexOf('"', start);
  return quote !== -1 && text.includes('":', quote + 1);
}

/**
 * Serialize a PostHTML tree to HTML/XML.
 *
 * @param {Node | Node[]} [tree] A string, number, node object or array.
 * @param {Options} [options]
 * @returns {string}
 */
function render(tree, options = {}) {
  let st = SINGLE_TAGS;

  if (options.singleTags) {
    st = [...new Set([...SINGLE_TAGS, ...options.singleTags])];
  }

  options = {
    ...defaultOptions,
    ...options,
    singleTags: st,
  };

  const {
    singleTags,
    closingSingleTag,
    quoteAllAttributes,
    replaceQuote,
    quoteStyle,
  } = options;

  // Node.js 12 has no optional chaining; `singleTags` is always an array here.
  const singleRegExp = singleTags.filter(tag => tag instanceof RegExp);

  if (!Array.isArray(tree)) {
    if (!tree && tree !== 0) {
      tree = '';
    }

    tree = [tree];
  }

  // Nothing is emitted after a plaintext element: its content already holds
  // the rest of the source as text, including every closing tag that follows.
  let plaintext = false;

  return html(tree);

  function html(tree) {
    let result = '';

    for (const node of tree) {
      if (plaintext) {
        break;
      }

      // Undefined, null, '', [], NaN
      if (
        node === false
        || node === undefined
        || node === null
        || (typeof node === 'string' && node.length === 0)
        || Number.isNaN(node)
      ) {
        continue;
      }

      // Treat as new root tree if node is an array
      if (Array.isArray(node)) {
        if (node.length === 0) {
          continue;
        }

        result += html(node);

        continue;
      }

      if (typeof node === 'string' || typeof node === 'number') {
        result += node;

        continue;
      }

      if (!Array.isArray(node.content)) {
        if (!node.content && node.content !== 0) {
          node.content = '';
        }

        node.content = [node.content];
      }

      if (node.tag === false) {
        result += html(node.content);

        continue;
      }

      const tag = typeof node.tag === 'string' ? node.tag : 'div';

      result += `<${tag}`;

      if (node.attrs) {
        result += attrs(node.attrs);
      }

      const closeAs = {
        [closingSingleTagTypeEnum.tag]: `></${tag}>`,
        [closingSingleTagTypeEnum.slash]: ' />',
        [closingSingleTagTypeEnum.default]: '>',
      };

      if (isSingleTag(tag)) {
        switch (closingSingleTag) {
          case closingSingleTagOptionEnum.tag:
            result += closeAs[closingSingleTagTypeEnum.tag];

            break;
          case closingSingleTagOptionEnum.slash:
            result += closeAs[closingSingleTagTypeEnum.slash];

            break;
          case closingSingleTagOptionEnum.closeAs:
            result += closeAs[node.closeAs
              ? closingSingleTagTypeEnum[node.closeAs]
              : closingSingleTagTypeEnum.default];

            break;
          default:
            result += closeAs[closingSingleTagTypeEnum.default];
        }

        if (node.content) {
          result += html(node.content);
        }
      } else if (closingSingleTag === closingSingleTagOptionEnum.closeAs && node.closeAs) {
        const type = node.closeAs
          ? closingSingleTagTypeEnum[node.closeAs]
          : closingSingleTagTypeEnum.default;
        result += `${closeAs[type]}${html(node.content)}`;
      } else {
        result += `>${html(node.content)}`;

        // Stop for a plaintext element, or for an ancestor of one.
        if (node.plaintext === true) {
          plaintext = true;
        }

        if (plaintext) {
          break;
        }

        result += `</${tag}>`;
      }
    }

    return result;
  }

  function isSingleTag(tag) {
    if (singleRegExp.length > 0) {
      return singleRegExp.some(reg => reg.test(tag));
    }

    if (!singleTags.includes(tag.toLowerCase())) {
      return false;
    }

    return true;
  }

  function attrs(object) {
    let attr = '';

    for (const [key, value] of Object.entries(object)) {
      if (typeof value === 'string') {
        if (isJsonAttribute(value)) {
          attr += makeAttr(key, value);
        } else if (quoteAllAttributes || ATTRIBUTE_QUOTES_REQUIRED.test(value)) {
          let attrValue = value;

          if (replaceQuote) {
            attrValue = value.replace(/"/g, '&quot;');
          }

          attr += makeAttr(key, attrValue, quoteStyle);
        } else if (value === '') {
          attr += ` ${key}`;
        } else {
          attr += ` ${key}=${value}`;
        }
      } else if (value === true) {
        attr += ` ${key}`;
      } else if (typeof value === 'number') {
        attr += makeAttr(key, value, quoteStyle);
      }
    }

    return attr;
  }

  function makeAttr(key, attrValue, quoteStyle = 1) {
    if (quoteStyle === 1) {
      // Single Quote
      return makeSingleQuotedAttr(key, attrValue);
    }

    if (quoteStyle === 2) {
      // Double Quote
      return ` ${key}="${attrValue}"`;
    }

    // Smart Quote
    if (typeof attrValue === 'string' && attrValue.includes('"')) {
      return makeSingleQuotedAttr(key, attrValue);
    }

    return ` ${key}="${attrValue}"`;
  }

  function makeSingleQuotedAttr(key, attrValue) {
    if (typeof attrValue === 'string' && attrValue.includes("'")) {
      return ` ${key}="${attrValue.replace(/"/g, '&quot;')}"`;
    }

    return ` ${key}='${attrValue}'`;
  }
}

module.exports = {
  closingSingleTagOptionEnum,
  closingSingleTagTypeEnum,
  quoteStyleEnum,
  render,
};
