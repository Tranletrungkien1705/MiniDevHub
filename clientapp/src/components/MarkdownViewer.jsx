import React from 'react';

function toAnchor(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function renderInline(text, keyPrefix = 'in') {
  if (!text) return null;
  // Split inline code, bold, and markdown links safely without HTML injection
  const tokens = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(<code key={`${keyPrefix}-c-${idx++}`}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(<strong key={`${keyPrefix}-b-${idx++}`}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('[')) {
      const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (m) {
        const href = m[2].trim();
        if (href.startsWith('#')) {
          tokens.push(
            <a key={`${keyPrefix}-a-${idx++}`} href={href} style={{ color: '#2563eb' }}>
              {m[1]}
            </a>
          );
        } else if (href.startsWith('http://') || href.startsWith('https://')) {
          tokens.push(
            <a
              key={`${keyPrefix}-a-${idx++}`}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#2563eb' }}
            >
              {m[1]}
            </a>
          );
        } else {
          tokens.push(
            <span key={`${keyPrefix}-s-${idx++}`} style={{ color: '#1d4ed8', fontWeight: 600 }}>
              {m[1]}
            </span>
          );
        }
      } else {
        tokens.push(token);
      }
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

function isTableSeparator(line) {
  return /^\s*\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/.test(line);
}

function splitTableRow(line) {
  let clean = line.trim();
  if (clean.startsWith('|')) clean = clean.slice(1);
  if (clean.endsWith('|')) clean = clean.slice(0, -1);
  return clean.split('|').map((c) => c.trim());
}

export function MarkdownViewer({ content = '' }) {
  const cleanMd = content.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
  const lines = cleanMd.split(/\r?\n/);
  const blocks = [];

  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Code block
    if (/^\s*(```|~~~)/.test(line)) {
      const fence = line.trim().slice(0, 3);
      const lang = line.trim().slice(3).trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence)) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <pre key={`pre-${blockKey++}`}>
          {lang ? <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '6px' }}>{lang}</div> : null}
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Horizontal rule
    if (/^\s*([-*_]){3,}\s*$/.test(line)) {
      blocks.push(<hr key={`hr-${blockKey++}`} style={{ border: 'none', borderTop: '1px solid #e2e8f0', margin: '16px 0' }} />);
      i++;
      continue;
    }

    // Headings
    const hMatch = /^(#{1,4})\s+(.+?)\s*$/.exec(line);
    if (hMatch) {
      const level = hMatch[1].length;
      const text = hMatch[2];
      const id = toAnchor(text);
      const Tag = level === 1 ? 'h1' : level === 2 ? 'h2' : level === 3 ? 'h3' : 'h4';
      blocks.push(
        <Tag key={`h-${blockKey++}`} id={id}>
          {renderInline(text, `h-${blockKey}`)}
        </Tag>
      );
      i++;
      continue;
    }

    // GFM Table
    if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const bodyRows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
        bodyRows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push(
        <div key={`tbl-${blockKey++}`} className="vc-table-wrap" style={{ margin: '12px 0' }}>
          <table className="vc-table">
            <thead>
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={hIdx}>{renderInline(h, `th-${blockKey}-${hIdx}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodyRows.map((r, rIdx) => (
                <tr key={rIdx}>
                  {headers.map((_, cIdx) => (
                    <td key={cIdx}>{renderInline(r[cIdx] ?? '', `td-${blockKey}-${rIdx}-${cIdx}`)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Blockquote / GitHub Alert Callout
    if (line.trim().startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      const joined = quoteLines.join(' ');
      let calloutClass = 'dh-callout';
      if (/\[!(CAUTION|WARNING)\]/i.test(joined)) calloutClass += ' dh-callout-danger';
      else if (/\[!IMPORTANT\]/i.test(joined)) calloutClass += ' dh-callout-warn';
      else if (/\[!TIP\]/i.test(joined)) calloutClass += ' dh-callout-tip';

      blocks.push(
        <div key={`bq-${blockKey++}`} className={calloutClass}>
          {quoteLines.map((ql, qIdx) => (
            <div key={qIdx}>{renderInline(ql.replace(/^\[![A-Z]+\]\s*/, ''), `bq-${blockKey}-${qIdx}`)}</div>
          ))}
        </div>
      );
      continue;
    }

    // Unordered or Ordered List
    if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
      const isOrdered = /^\s*\d+\.\s+/.test(line);
      const items = [];
      while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*([-*+]|\d+\.)\s+/, ''));
        i++;
      }
      const ListTag = isOrdered ? 'ol' : 'ul';
      blocks.push(
        <ListTag key={`list-${blockKey++}`}>
          {items.map((it, itIdx) => (
            <li key={itIdx}>{renderInline(it, `li-${blockKey}-${itIdx}`)}</li>
          ))}
        </ListTag>
      );
      continue;
    }

    // Blank line
    if (line.trim() === '') {
      i++;
      continue;
    }

    // Paragraph
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,4})\s+/.test(lines[i]) &&
      !/^\s*(```|~~~|>|[-*+]\s+|\d+\.\s+|([-*_]){3,}\s*$)/.test(lines[i])
    ) {
      if (lines[i].includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) break;
      paraLines.push(lines[i].trim());
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push(<p key={`p-${blockKey++}`}>{renderInline(paraLines.join(' '), `p-${blockKey}`)}</p>);
    } else {
      i++;
    }
  }

  return <div className="dh-md">{blocks}</div>;
}
