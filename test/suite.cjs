const assert = require('assert').strict;
const fs = require('fs');
const path = require('path');
const tree = require('./templates/tree.cjs');

module.exports = function suite(test, renderer) {
  const {
    closingSingleTagOptionEnum,
    closingSingleTagTypeEnum,
    quoteStyleEnum,
    render,
  } = renderer;

  const html = fs.readFileSync(path.resolve(__dirname, 'templates/render.html'), 'utf8');

  test('{String}', () => {
    const html = render('Hello world!');
    const expected = 'Hello world!';
    assert.equal(html, expected);
  });

  test('{Number}', () => {
    const html = render(555);
    const expected = '555';
    assert.equal(html, expected);
  });

  test('{Array}', () => {
    const html = render(['Hello world!']);
    const expected = 'Hello world!';
    assert.equal(html, expected);
  });

  test('{Tags} {Empty}', () => {
    const html = render({content: ['Test']});
    const expected = '<div>Test</div>';
    assert.equal(html, expected);
  });

  test('{Tags} {Boolean} (false) -> {String}', () => {
    assert.equal(render({tag: false, content: 'Test'}), 'Test');
    assert.equal(render({tag: false, content: ['Test']}), 'Test');
  });

  test('{Tags} {Boolean} (false) -> {Number}', () => {
    assert.equal(render({tag: false, content: 555}), '555');
    assert.equal(render({tag: false, content: [555]}), '555');
  });

  test('{Attrs} {Empty}', () => {
    const fixture = {attrs: {alt: ''}};
    const expected = '<div alt=""></div>';

    assert.equal(render(fixture), expected);
  });

  test('{Attrs} {Single}', () => {
    const fixture = {
      attrs: {
        id: 'header',
      },
    };
    const expected = '<div id="header"></div>';

    assert.equal(render(fixture), expected);
  });

  test('{Attrs} {Multiple}', () => {
    const fixture = {
      attrs: {
        id: 'header',
        style: 'color:red',
        'data-id': 'header',
      },
    };
    const expected = '<div id="header" style="color:red" data-id="header"></div>';

    assert.equal(render(fixture), expected);
  });

  test('{Attrs} {Boolean} (true)', () => {
    const fixture = {
      attrs: {
        disabled: true,
      },
    };
    const expected = '<div disabled></div>';

    assert.equal(render(fixture), expected);
  });

  test('{Attrs} {Boolean} (false)', () => {
    const fixture = {
      attrs: {
        disabled: false,
      },
    };
    const expected = '<div></div>';

    assert.equal(render(fixture), expected);
  });

  test('{Attrs} {Number}', () => {
    const fixture = {
      attrs: {
        val: 5,
      },
    };
    const expected = '<div val="5"></div>';

    assert.equal(render(fixture), expected);
  });

  test('{Attrs} {Number} with smart quotes', () => {
    assert.equal(render({attrs: {val: 5}}, {quoteStyle: quoteStyleEnum.Smart}), '<div val="5"></div>');
  });

  test('{Attrs} {String} (double quotes)', () => {
    const fixture = {
      attrs: {
        onclick: 'alert("hello world")',
      },
    };
    const expected = '<div onclick="alert(&quot;hello world&quot;)"></div>';

    assert.equal(render(fixture), expected);
  });

  test('{Attrs} {String} (json)', () => {
    const fixture = {
      attrs: {
        'x-data': JSON.stringify({a: 1}),
      },
    };

    const expected = '<div x-data=\'{"a":1}\'></div>';

    assert.equal(render(fixture), expected);
  });

  test('{Attrs} preserves whitespace and quotes in JSON-like template values', () => {
    const data = ' \n{ "full name" : user.name }\t';
    const html = render({attrs: {data}}, {quoteAllAttributes: false, quoteStyle: quoteStyleEnum.Double});
    assert.equal(html, `<div data='${data}'></div>`);
  });

  test('{Attrs} single-quotes arrays of objects, including nested arrays', () => {
    const rows = '[{"id":1}, {"id":2}]';
    const nested = '[[{"id":1}]]';
    assert.equal(render({attrs: {rows, nested}}), `<div rows='${rows}' nested='${nested}'></div>`);
  });

  test('{Attrs} empty containers and primitive arrays follow normal quoting rules', () => {
    const attrs = {object: '{}', empty: '[]', ids: '[1,2]', names: '["one"]'};
    assert.equal(render({attrs}), '<div object="{}" empty="[]" ids="[1,2]" names="[&quot;one&quot;]"></div>');
    assert.equal(render({attrs: {ids: '[1,2]'}}, {quoteAllAttributes: false}), '<div ids=[1,2]></div>');
  });

  test('{Attrs} keeps the legacy quote choice for mixed object arrays', () => {
    const attrs = {first: '[{}, {"id":1}]', last: '[{"id":1},{}]'};
    assert.equal(render({attrs}), `<div first='[{}, {"id":1}]' last="[{&quot;id&quot;:1},{}]"></div>`);
  });

  test('{Attrs} requires a quoted key inside braces to bypass escaping', () => {
    const attrs = {key: '{"key"}', missing: '{key":1}', partial: '{"key":1} more'};
    assert.equal(render({attrs}), '<div key="{&quot;key&quot;}" missing="{key&quot;:1}" partial="{&quot;key&quot;:1} more"></div>');
  });

  test('{Content} {String}', () => {
    const fixture = {content: 'Hello world!'};
    const expected = '<div>Hello world!</div>';

    assert.equal(render(fixture), expected);
  });

  test('{Content} {Array<String>}', () => {
    const fixture = {content: ['Hello world!']};
    const expected = '<div>Hello world!</div>';

    assert.equal(render(fixture), expected);
  });

  test('{Content} {Number}', () => {
    assert.equal(render({content: 555}), '<div>555</div>');
    assert.equal(render({content: [555]}), '<div>555</div>');
  });

  test('{Content} {Number} (0)', () => {
    assert.equal(render({content: 0}), '<div>0</div>');
    assert.equal(render({tag: false, content: 0}), '0');
    assert.equal(render(0), '0');
  });

  test('{Content} {Array<Number>}', () => {
    assert.equal(render({content: [555]}), '<div>555</div>');
  });

  test('{Content} {Array}', () => {
    const fixture = {
      content: [
        [
          555,
          {tag: 'div', content: 666},
          777,
        ],
      ],
    };
    const expected = '<div>555<div>666</div>777</div>';

    assert.equal(render(fixture), expected);
  });

  test('{Content} {Array<before empty array content>}', () => {
    const fixture = {
      content: [
        [],
        [
          {tag: 'style', content: 'body { color: red; }'},
        ],
      ],
    };
    const expected = '<div><style>body { color: red; }</style></div>';

    assert.equal(render(fixture), expected);
  });

  test('{Content} {Nested}', () => {
    const fixture = {
      content: [
        {
          content: [
            {
              content: ['Test', {}],
            },
          ],
        },
      ],
    };
    const expected = '<div><div><div>Test<div></div></div></div></div>';

    assert.equal(render(fixture), expected);
  });

  test('{Tree} {Empty}', () => {
    assert.equal(render(), '');
  });

  test('{Tree} {String Template}', () => {
    const html = `
    <div>String Template</div>
  `;
    // The tree posthtml-parser produces for the template above.
    const tree = ['\n    ', {tag: 'div', content: ['String Template']}, '\n  '];
    assert.equal(html, render(tree));
  });

  test('{Tree} {HTML}', () => {
    assert.equal(html, render(tree));
  });

  test('{Tree} {String input leaves original tree untouched}', () => {
    const tree = [{
      tag: 'div',
      content: [
        {
          tag: false,
          content: [
            {tag: 'div'},
            {tag: 'span', content: ['Text']},
          ],
        },
      ],
    }];

    const html1 = JSON.stringify(tree);

    render(html1);

    const html2 = JSON.stringify(tree);

    assert.equal(html1, html2);
  });

  test('{Tree} {With empty string}', () => {
    const tree = [
      '',
      '<!doctype html>',
      '',
      {
        tag: 'html',
        attrs: {
          lang: 'en',
        },
        content: [
          '',
          {
            tag: 'head',
            content: [
              '',
              {
                tag: 'meta',
                attrs: {
                  charset: 'utf-8',
                },
              },
              '',
            ],
          },
          '',
          {
            tag: 'body',
            content: [
              ' ',
            ],
          },
          '',
        ],
      },
      '',
    ];
    const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body> </body></html>';

    assert.equal(render(tree), html);
  });

  test('{Tree} {With tag false}', () => {
    const tree = [
      {
        tag: false,
        content: [],
      },
      {
        tag: 'script',
        content: ['window.foo1 = \'foo\';', 'window.foo2 = \'foo\''],
      },
      '\\n            ',
      {
        tag: 'script',
        attrs: {
          src: './script-need-foo-variable.js',
        },
      },
      '\\n            ',
      {
        tag: false,
        content: [],
      },
      {
        tag: 'script',
        content: ['window.bar1 = \'foo\';', 'window.bar2 = \'bar\''],
      },
    ];
    const html = '<script>window.foo1 = \'foo\';window.foo2 = \'foo\'</script>\\n            <script src="./script-need-foo-variable.js"></script>\\n            <script>window.bar1 = \'foo\';window.bar2 = \'bar\'</script>';

    assert.equal(render(tree), html);
  });

  test('{Tree} {With ?}', () => {
    const tree = [
      {
        tag: false,
        content: [
          {
            tag: false,
            content: [
              {
                tag: 'title',
                content: ['Title'],
              },
            ],
          },
          {
            tag: false,
            content: [
              {
                tag: 'p',
                content: ['Hi'],
              },
            ],
          },
        ],
      },
    ];
    const html = '<title>Title</title><p>Hi</p>';

    assert.equal(render(tree), html);
  });

  test('{Tags} {plaintext} renders end tags like any element', () => {
    // posthtml-parser 0.11/0.12 return <plaintext> as a regular element with siblings
    const tree = [
      {tag: 'iframe', content: [{tag: 'plaintext', content: ['&copy;']}]},
      {tag: 'div', content: [{tag: 'plaintext', content: ['a']}, {tag: 'span'}]},
      {tag: 'p', content: ['b']},
    ];
    assert.equal(
      render(tree),
      '<iframe><plaintext>&copy;</plaintext></iframe><div><plaintext>a</plaintext><span></span></div><p>b</p>',
    );
  });

  test('{Tags} {plaintext} stops after an element marked by posthtml-parser 0.13', () => {
    const tree = [
      {
        tag: 'div',
        content: [
          {
            tag: 'plaintext',
            plaintext: true,
            attrs: {title: '©'},
            content: ['&copy;</plaintext><p>&copy;</p></div><p>x</p>'],
          },
        ],
      },
    ];
    assert.equal(render(tree), '<div><plaintext title="©">&copy;</plaintext><p>&copy;</p></div><p>x</p>');
  });

  test('{Tags} {plaintext} omits the end tags of all ancestors', () => {
    const tree = [{tag: 'a', content: [{tag: 'b', content: [{tag: 'plaintext', plaintext: true, content: ['x']}]}]}];
    assert.equal(render(tree), '<a><b><plaintext>x');
  });

  test('{Tags} {plaintext} ignores later nodes inside wrappers and arrays', () => {
    const tree = [
      {tag: false, content: [[{tag: 'plaintext', plaintext: true, content: ['a']}], {tag: 'b', content: ['x']}]},
      {tag: 'i', content: ['y']},
    ];
    assert.equal(render(tree), '<plaintext>a');
  });

  test('{Tags} {plaintext} keeps the flag local to one render call', () => {
    render([{tag: 'plaintext', plaintext: true, content: ['a']}]);
    assert.equal(render([{tag: 'b', content: ['x']}]), '<b>x</b>');
  });

  test('{Tags} {plaintext} flag does not apply to single tags', () => {
    const tree = [{tag: 'div', content: [{tag: 'plaintext', plaintext: true, content: ['a']}]}];
    assert.equal(render(tree, {singleTags: ['plaintext']}), '<div><plaintext>a</div>');
  });

  test('{Options} {singleTag} Defaults', () => {
    const SINGLE_TAGS_LOWERCASE = [
      'area', 'base', 'br', 'col', 'command', 'embed', 'hr', 'img', 'input', 'keygen', 'link', 'menuitem', 'meta', 'param', 'source', 'track', 'wbr',
    ];

    const SINGLE_TAGS_UPPERCASE = [
      'IMG',
    ];

    const SINGLE_TAGS = SINGLE_TAGS_LOWERCASE.concat(SINGLE_TAGS_UPPERCASE);

    assert.equal(
      render(SINGLE_TAGS.map(tag => ({tag}))),
      SINGLE_TAGS.map(tag => `<${tag}>`).join(''),
    );
  });

  test('{Options} {singleTag} Custom {String}', () => {
    const options = {singleTags: ['rect']};

    const fixture = {tag: 'rect'};
    const expected = '<rect>';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {singleTag} Custom {RegExp}', () => {
    const options = {singleTags: [/^%.*%$/]};

    const fixture = {tag: '%=title%'};
    const expected = '<%=title%>';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {singleTag} Custom {RegExp} keeps the other single tags', () => {
    const options = {singleTags: [/^%.*%$/, 'rect']};

    const fixture = [{tag: 'br'}, {tag: 'rect'}, {tag: '%=title%'}, {tag: 'p'}];
    const expected = '<br><rect><%=title%><p></p>';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {singleTag} Custom global {RegExp}', () => {
    const options = {singleTags: [/^%.*%$/g]};

    const fixture = [{tag: '%=a%'}, {tag: '%=b%'}];
    const expected = '<%=a%><%=b%>';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {singleTag} Attrs', () => {
    const options = {singleTags: ['rect']};

    const fixture = {tag: 'rect', attrs: {id: 'id'}};
    const expected = '<rect id="id">';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {closingSingleTag} Tag', () => {
    const options = {closingSingleTag: closingSingleTagOptionEnum.tag};

    const fixture = {tag: 'br'};
    const expected = '<br></br>';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {closingSingleTag} Slash', () => {
    const options = {closingSingleTag: closingSingleTagOptionEnum.slash};

    const fixture = {tag: 'br'};
    const expected = '<br />';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {closingSingleTag} Slash with content', () => {
    const options = {closingSingleTag: closingSingleTagOptionEnum.slash};

    const fixture = {tag: 'br', content: ['test']};
    const expected = '<br />test';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {closingSingleTag} Default', () => {
    const fixture = {tag: 'br'};
    const expected = '<br>';

    assert.equal(render(fixture), expected);
  });

  test('{Options} {closingSingleTag} closeAs', () => {
    const options = {closingSingleTag: closingSingleTagOptionEnum.closeAs};
    const fixture = {
      content: [
        {
          content: [
            {
              content: ['Test', {}],
            },
          ],
        },
      ],
      closeAs: closingSingleTagTypeEnum.default,
    };
    const expected = '<div><div><div>Test<div></div></div></div>';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {closingSingleTag} closeAs on void tags', () => {
    const options = {closingSingleTag: closingSingleTagOptionEnum.closeAs};
    assert.equal(render({tag: 'br', closeAs: closingSingleTagTypeEnum.slash}, options), '<br />');
    assert.equal(render({tag: 'br', closeAs: closingSingleTagTypeEnum.tag}, options), '<br></br>');
    assert.equal(render({tag: 'br'}, options), '<br>');
  });

  test('{Options} {quoteAllAttributes} True', () => {
    const options = {quoteAllAttributes: true};

    const fixture = {tag: 'a', attrs: {href: '/about/me/'}};
    const expected = '<a href="/about/me/"></a>';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {quoteAllAttributes} False', () => {
    const options = {quoteAllAttributes: false};

    const fixture = {tag: 'a', attrs: {href: '/about/me/'}};
    const expected = '<a href=/about/me/></a>';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {quoteAllAttributes} Required Space', () => {
    const options = {quoteAllAttributes: false};

    const fixture = {tag: 'p', attrs: {id: 'asd adsasd'}};
    const expected = '<p id="asd adsasd"></p>';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {quoteAllAttributes} Required Tab', () => {
    const options = {quoteAllAttributes: false};

    const fixture = {tag: 'a', attrs: {href: '/about-\t-characters'}};
    const expected = '<a href="/about-\t-characters"></a>';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {quoteAllAttributes} Required Empty', () => {
    const options = {quoteAllAttributes: false};

    const fixture = {tag: 'script', attrs: {async: ''}};
    const expected = '<script async></script>';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {quoteAllAttributes} Closing slash', () => {
    const options = {
      closingSingleTag: closingSingleTagOptionEnum.slash,
      quoteAllAttributes: false,
    };

    // Note that <area href=foobar/> is incorrect as that is parsed as
    // <area href="foobar/">.

    const fixture = {tag: 'area', attrs: {href: 'foobar'}};
    const expected = '<area href=foobar />';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {replaceQuote} replace quote', () => {
    const options = {replaceQuote: false};

    const fixture = {tag: 'img', attrs: {src: '<?php echo $foo["bar"] ?>'}};
    const expected = '<img src="<?php echo $foo["bar"] ?>">';
    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {replaceQuote} replace quote ternary operator', () => {
    const options = {replaceQuote: false};

    const fixture = {tag: 'img', attrs: {src: '<?php echo isset($foo["bar"]) ? $foo["bar"] : ""; ?>'}};
    const expected = '<img src="<?php echo isset($foo["bar"]) ? $foo["bar"] : ""; ?>">';
    assert.equal(render(fixture, options), expected);
  });

  test('{Attrs} quotes JSON values containing apostrophes', () => {
    const fixture = {attrs: {'x-data': `{"a":"it's"}`}};
    assert.equal(render(fixture), `<div x-data="{&quot;a&quot;:&quot;it's&quot;}"></div>`);
  });

  test('{Options} single quotes fall back to double quotes for apostrophes', () => {
    const fixture = {tag: 'img', attrs: {alt: "it's", width: 20}};
    const options = {quoteStyle: quoteStyleEnum.Single};
    assert.equal(render(fixture, options), `<img alt="it's" width='20'>`);
    assert.equal(render(fixture, {...options, quoteAllAttributes: false}), `<img alt="it's" width='20'>`);
  });

  test('{Options} single and smart quotes protect values containing both delimiters', () => {
    const fixture = {tag: 'img', attrs: {alt: `"it's"`}};
    const expected = `<img alt="&quot;it's&quot;">`;
    for (const quoteStyle of [quoteStyleEnum.Single, quoteStyleEnum.Smart]) {
      assert.equal(render(fixture, {quoteStyle, replaceQuote: false}), expected);
      assert.equal(render(fixture, {quoteStyle}), expected);
    }
  });

  test('{Options} {quoteStyle} 1 - single quote', () => {
    const options = {replaceQuote: false, quoteStyle: quoteStyleEnum.Single};

    const fixture = {tag: 'img', attrs: {src: 'https://example.com/example.png', onload: 'testFunc("test")'}};
    const expected = '<img src=\'https://example.com/example.png\' onload=\'testFunc("test")\'>';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {quoteStyle} 2 - double quote', () => {
    const options = {replaceQuote: false, quoteStyle: quoteStyleEnum.Double};

    const fixture = {tag: 'img', attrs: {src: 'https://example.com/example.png', onload: 'testFunc("test")'}};
    const expected = '<img src="https://example.com/example.png" onload="testFunc("test")">';

    assert.equal(render(fixture, options), expected);
  });

  test('{Options} {quoteStyle} 0 - smart quote', () => {
    const options = {replaceQuote: false, quoteStyle: quoteStyleEnum.Smart};

    const fixture = {tag: 'img', attrs: {src: 'https://example.com/example.png', onload: 'testFunc("test")'}};
    const expected = '<img src="https://example.com/example.png" onload=\'testFunc("test")\'>';

    assert.equal(render(fixture, options), expected);
  });

  test('{QuoteStyle} for width/height attrs in img', () => {
    const fixture = {
      tag: 'img',
      attrs: {
        src: 'https://example.com/example.png',
        width: '20',
        height: '20',
      },
    };
    const expected = '<img src="https://example.com/example.png" width="20" height="20">';

    assert.equal(render(fixture), expected);
  });
};
