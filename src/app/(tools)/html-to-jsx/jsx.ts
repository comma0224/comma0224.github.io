// HTML → JSX — 브라우저 파서(template)로 읽어 React 속성 이름·style 객체·닫는 태그로 바꿔 씀

// 이름이 바뀌는 속성 (소문자 HTML → React)
const ATTRS: Record<string, string> = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly', maxlength: 'maxLength', minlength: 'minLength',
  colspan: 'colSpan', rowspan: 'rowSpan', autocomplete: 'autoComplete', autofocus: 'autoFocus', autoplay: 'autoPlay', enctype: 'encType',
  crossorigin: 'crossOrigin', srcset: 'srcSet', srcdoc: 'srcDoc', contenteditable: 'contentEditable', spellcheck: 'spellCheck', novalidate: 'noValidate',
  frameborder: 'frameBorder', allowfullscreen: 'allowFullScreen', cellpadding: 'cellPadding', cellspacing: 'cellSpacing', datetime: 'dateTime',
  accesskey: 'accessKey', charset: 'charSet', usemap: 'useMap', inputmode: 'inputMode', playsinline: 'playsInline', formaction: 'formAction',
  referrerpolicy: 'referrerPolicy', enterkeyhint: 'enterKeyHint', 'xlink:href': 'xlinkHref', 'xml:space': 'xmlSpace', 'xml:lang': 'xmlLang',
};

const EVENTS: Record<string, string> = {
  click: 'Click', dblclick: 'DoubleClick', change: 'Change', input: 'Input', submit: 'Submit', keydown: 'KeyDown', keyup: 'KeyUp', keypress: 'KeyPress',
  mouseover: 'MouseOver', mouseout: 'MouseOut', mouseenter: 'MouseEnter', mouseleave: 'MouseLeave', mousedown: 'MouseDown', mouseup: 'MouseUp',
  focus: 'Focus', blur: 'Blur', load: 'Load', error: 'Error', scroll: 'Scroll', contextmenu: 'ContextMenu',
};

const BOOLEANS = new Set(['disabled', 'checked', 'defaultChecked', 'selected', 'readOnly', 'required', 'multiple', 'autoFocus', 'autoPlay', 'controls', 'loop', 'muted', 'hidden', 'open', 'noValidate', 'allowFullScreen', 'playsInline', 'defer', 'async', 'reversed']);
// React 타입이 숫자인 속성 — tabIndex="1" 은 TS 오류라 {1} 로
const NUMBERS = new Set(['tabIndex', 'colSpan', 'rowSpan', 'maxLength', 'minLength', 'rows', 'cols', 'size', 'span', 'start']);
const VOIDS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const FORM = new Set(['input', 'textarea', 'select']);

const camel = (s: string) => s.replace(/[-:]([a-z])/g, (_, c: string) => c.toUpperCase());

function attrName(name: string, tag: string) {
  if (name.startsWith('on')) return `on${EVENTS[name.slice(2)] ?? name.charAt(2).toUpperCase() + name.slice(3)}`;
  if (FORM.has(tag) && name === 'value') return 'defaultValue';
  if (FORM.has(tag) && name === 'checked') return 'defaultChecked';
  if (ATTRS[name]) return ATTRS[name];
  if (name.startsWith('data-') || name.startsWith('aria-')) return name;
  return name.includes('-') || name.includes(':') ? camel(name) : name;
}

// "color: red; font-size: 12px" → {{ color: 'red', fontSize: '12px' }}
function styleObject(css: string) {
  const parts = css
    .split(';')
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d) => {
      const i = d.indexOf(':');
      if (i < 0) return null;
      const prop = d.slice(0, i).trim();
      const value = d.slice(i + 1).trim();
      const key = prop.startsWith('--') ? `'${prop}'` : camel(prop.toLowerCase().replace(/^-ms-/, 'ms-').replace(/^-(\w)/, (_, c: string) => c.toUpperCase()));
      return `${key}: ${/^-?\d+(\.\d+)?$/.test(value) && value !== '0' ? value : JSON.stringify(value).replace(/^"|"$/g, "'")}`;
    })
    .filter(Boolean);
  return `{{ ${parts.join(', ')} }}`;
}

function attrText(attr: Attr, tag: string) {
  const name = attrName(attr.name, tag);
  const value = attr.value;
  if (name === 'style') return `style=${styleObject(value)}`;
  if (name.startsWith('on') && /^on[A-Z]/.test(name)) return `${name}={() => { ${value.trim().replace(/;$/, '')} }}`;
  if (BOOLEANS.has(name) && (value === '' || value.toLowerCase() === attr.name)) return name;
  if (NUMBERS.has(name) && /^-?\d+$/.test(value.trim())) return `${name}={${value.trim()}}`;
  return value.includes('"') ? `${name}={${JSON.stringify(value)}}` : `${name}="${value}"`;
}

// JSX 글자에서 쓸 수 없는 { } < >
const escapeText = (t: string) => t.replace(/[{}<>]/g, (c) => (c === '<' ? '&lt;' : c === '>' ? '&gt;' : `{'${c}'}`));

function render(node: Node, depth: number, out: string[]) {
  const pad = '  '.repeat(depth);
  if (node.nodeType === Node.COMMENT_NODE) {
    out.push(`${pad}{/* ${(node.textContent ?? '').trim().replace(/\*\//g, '* /')} */}`);
    return;
  }
  if (node.nodeType === Node.TEXT_NODE) {
    const raw = node.textContent ?? '';
    const text = raw.replace(/\s+/g, ' ');
    if (!text.trim()) {
      // 줄바꿈 없는 공백(인라인 요소 사이)은 살림
      if (!/\n/.test(raw) && node.previousSibling && node.nextSibling) out.push(`${pad}{' '}`);
      return;
    }
    const lead = text.startsWith(' ') && node.previousSibling ? "{' '}" : '';
    const tail = text.endsWith(' ') && node.nextSibling ? "{' '}" : '';
    out.push(`${pad}${lead}${escapeText(text.trim())}${tail}`);
    return;
  }
  if (!(node instanceof Element)) return;
  // SVG 요소는 linearGradient 처럼 대소문자를 그대로 씀
  const tag = node.namespaceURI === 'http://www.w3.org/1999/xhtml' ? node.tagName.toLowerCase() : node.tagName;
  const attrs = Array.from(node.attributes, (a) => attrText(a, tag));
  // textarea 안 글자는 defaultValue 로
  if (tag === 'textarea' && node.textContent) attrs.push(`defaultValue={${JSON.stringify(node.textContent)}}`);
  const open = `${pad}<${tag}${attrs.length ? ` ${attrs.join(' ')}` : ''}`;
  const children = tag === 'template' ? (node as HTMLTemplateElement).content.childNodes : node.childNodes;
  if (VOIDS.has(tag) || tag === 'textarea' || !children.length) {
    out.push(`${open} />`);
    return;
  }
  // style·script 안은 글자 그대로 (템플릿 문자열)
  if (tag === 'style' || tag === 'script') {
    out.push(`${open}>{\`${(node.textContent ?? '').replace(/[`\\]/g, '\\$&').replace(/\$\{/g, '\\${')}\`}</${tag}>`);
    return;
  }
  const inner: string[] = [];
  children.forEach((c) => render(c, depth + 1, inner));
  if (!inner.length) out.push(`${open} />`);
  else if (inner.length === 1 && !inner[0].includes('\n') && inner[0].trim().length + open.length < 80 && children.length === 1 && children[0].nodeType === Node.TEXT_NODE) {
    out.push(`${open}>${inner[0].trim()}</${tag}>`);
  } else out.push(`${open}>`, ...inner, `${pad}</${tag}>`);
}

// 틀린 HTML 도 브라우저처럼 고쳐 읽음. 문서 전체(<html>)를 넣으면 body 안만
export function htmlToJsx(html: string, component: boolean) {
  let nodes: NodeListOf<ChildNode>;
  if (/<(html|body)[\s>]/i.test(html)) nodes = new DOMParser().parseFromString(html, 'text/html').body.childNodes;
  else {
    const t = document.createElement('template');
    t.innerHTML = html;
    nodes = t.content.childNodes;
  }
  const meaningful = Array.from(nodes).filter((n) => !(n.nodeType === Node.TEXT_NODE && !n.textContent?.trim()));
  if (!meaningful.length) throw new Error('변환할 태그가 없어요..');
  const base = component ? 2 : 0;
  const wrap = meaningful.length > 1;
  const out: string[] = [];
  meaningful.forEach((n) => render(n, base + (wrap ? 1 : 0), out));
  const pad = '  '.repeat(base);
  const body = wrap ? [`${pad}<>`, ...out, `${pad}</>`] : out;
  if (!component) return body.join('\n');
  return ['export default function Component() {', '  return (', ...body, '  );', '}'].join('\n');
}
