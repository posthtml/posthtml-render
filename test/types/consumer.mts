import {render, quoteStyleEnum} from 'posthtml-render';
import type {Node, Options} from 'posthtml-render';

const tree: Node = {tag: 'p', content: ['hello', [{tag: 'br'}]]};
const marked: Node = {tag: 'plaintext', plaintext: true, content: ['text']};
const options: Options = {quoteStyle: quoteStyleEnum.Double};
const html: string = render(tree, options);
render(html);
render(marked);
