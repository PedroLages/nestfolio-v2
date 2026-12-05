export interface FlexElement {
  name: string;
  attrs: Record<string, string>;
  children: FlexElement[];
}

export function boundFlexFile(text: string): void {
  if (!text || Buffer.byteLength(text, 'utf8') > 2 * 1024 * 1024)
    throw new Error('Each IBKR file must contain between 1 byte and 2 MiB.');
}

/** Bounded attribute-only Activity Flex dialect. No entity expander or resource loader exists. */
export function parseFlexXml(text: string): FlexElement {
  boundFlexFile(text);
  const source = text
    .replace(/^\uFEFF/, '')
    .replace(/^<\?xml\s+version=(?:"1\.0"|'1\.0')\s+encoding=(?:"UTF-8"|'UTF-8')\s*\?>\s*/i, '')
    .trim();
  if (/<!|<\?/.test(source) || [...source].some((c) => c.charCodeAt(0) < 32 && !'\t\n\r'.includes(c)))
    throw new Error(
      'This Activity Flex profile does not accept DTDs, comments, processing instructions or control characters.',
    );
  const stack: FlexElement[] = [];
  let root: FlexElement | undefined,
    offset = 0,
    count = 0;
  const token = /<([/]?)([A-Za-z][A-Za-z0-9]*)([^<>]*?)(\/?)>/y;
  while (offset < source.length) {
    while (offset < source.length && /\s/.test(source[offset])) offset++;
    if (offset === source.length) break;
    token.lastIndex = offset;
    const match = token.exec(source);
    if (!match) throw new Error('The Activity Flex XML is malformed or contains unsupported element text.');
    offset = token.lastIndex;
    const [, closing, name, attributes, selfClosing] = match;
    if (closing) {
      if (selfClosing || attributes.trim() || stack.pop()?.name !== name)
        throw new Error('The Activity Flex XML closing tags do not match.');
      continue;
    }
    if (++count > 15000 || stack.length >= 6)
      throw new Error('The Activity Flex XML exceeds the supported element or depth limit.');
    const attrs: Record<string, string> = Object.create(null);
    const attribute = /\s+([A-Za-z][A-Za-z0-9]*)="([^"<>]*)"/y;
    let cursor = 0;
    while (cursor < attributes.length && attributes.slice(cursor).trim()) {
      attribute.lastIndex = cursor;
      const entry = attribute.exec(attributes);
      if (!entry || Object.hasOwn(attrs, entry[1]) || entry[2].length > 8192)
        throw new Error('Activity Flex attributes must be unique, bounded fields with double-quoted values.');
      const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
      if (/&(?!(?:amp|lt|gt|quot|apos);)/.test(entry[2]))
        throw new Error(
          'Only the five predefined XML text escapes are supported; custom and external entities are refused.',
        );
      attrs[entry[1]] = entry[2].replace(/&(amp|lt|gt|quot|apos);/g, (_, entity: string) => entities[entity]);
      cursor = attribute.lastIndex;
    }
    const node = { name, attrs, children: [] } satisfies FlexElement;
    if (stack.length) stack.at(-1)!.children.push(node);
    else {
      if (root) throw new Error('Use exactly one Activity Flex report.');
      root = node;
    }
    if (!selfClosing) stack.push(node);
  }
  if (!root || stack.length || root.name !== 'FlexQueryResponse' || root.attrs.type !== 'AF')
    throw new Error('Use a completed Activity Flex XML report.');
  return root;
}
