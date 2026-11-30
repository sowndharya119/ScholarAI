import React from 'react';
import { BookOpen, ExternalLink, Award, Sparkles, CheckCircle2, Calendar, IndianRupee } from 'lucide-react';

/**
 * Safely parses inline markdown (bold, italic, code, links, currency, percentages)
 * without using dangerous innerHTML.
 */
export const renderInlineMarkdown = (text) => {
  if (!text) return null;

  // Tokenize string by links, bold, italic, and inline code
  // Regex order: Links -> Bold -> Inline Code -> Italic
  const tokens = [];
  let remaining = String(text);
  let keyIdx = 0;

  const pushText = (str) => {
    if (!str) return;

    // Clean any stray / unclosed markdown markers so raw syntax never leaks into the UI
    const cleanedStr = str.replace(/\*\*/g, '').replace(/^#{1,6}\s+/, '');
    if (!cleanedStr) return;

    // Check for currency and percentages in regular text segments
    const subParts = cleanedStr.split(/(₹\s*[\d,]+(?:\.\d+)?(?:\s*(?:per\s+month|p\.m\.|per\s+annum|p\.a\.|annual|lakh|lakhs|crore))?|\b\d+(?:\.\d+)?%)/gi);
    
    subParts.forEach((part, pIdx) => {
      if (!part) return;
      if (/^₹\s*[\d,]+/i.test(part)) {
        tokens.push(
          <span key={`curr-${keyIdx++}-${pIdx}`} className="text-emerald-600 dark:text-emerald-400 font-extrabold">
            {part}
          </span>
        );
      } else if (/^\d+(?:\.\d+)?%$/.test(part)) {
        tokens.push(
          <span key={`pct-${keyIdx++}-${pIdx}`} className="text-sky-600 dark:text-sky-400 font-black">
            {part}
          </span>
        );
      } else {
        tokens.push(part);
      }
    });
  };

  // Main tokenizing loop for inline markdown constructs
  const inlineRegex = /(\[([^\]]+)\]\((https?:\/\/[^\s\)]+)\))|(\*\*([^*]+)\*\*)|(__([^_]+)__)|(`([^`]+)`)|(\*([^*]+)\*)|(_([^_]+)_)/;

  while (remaining) {
    const match = remaining.match(inlineRegex);
    if (!match) {
      pushText(remaining);
      break;
    }

    const matchIndex = match.index;
    if (matchIndex > 0) {
      pushText(remaining.substring(0, matchIndex));
    }

    const fullMatch = match[0];

    if (match[1]) {
      // [Link Text](url)
      const linkText = match[2];
      const linkUrl = match[3];
      tokens.push(
        <a
          key={`link-${keyIdx++}`}
          href={linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sky-500 hover:text-sky-400 hover:underline font-bold inline-flex items-center gap-0.5"
        >
          {linkText}
          <ExternalLink className="w-2.5 h-2.5 inline" />
        </a>
      );
    } else if (match[4] || match[6]) {
      // **Bold** or __Bold__
      const boldContent = match[5] || match[7];
      tokens.push(
        <strong key={`bold-${keyIdx++}`} className="font-extrabold text-slate-900 dark:text-white">
          {renderInlineMarkdown(boldContent)}
        </strong>
      );
    } else if (match[8]) {
      // `Code`
      const codeContent = match[9];
      tokens.push(
        <code
          key={`code-${keyIdx++}`}
          className="font-mono text-[11px] bg-slate-200/80 dark:bg-slate-800/80 text-sky-700 dark:text-sky-300 px-1.5 py-0.5 rounded border border-slate-300/60 dark:border-slate-700/60"
        >
          {codeContent}
        </code>
      );
    } else if (match[10] || match[12]) {
      // *Italic* or _Italic_
      const italicContent = match[11] || match[13];
      tokens.push(
        <em key={`italic-${keyIdx++}`} className="italic text-slate-700 dark:text-slate-300">
          {italicContent}
        </em>
      );
    }

    remaining = remaining.substring(matchIndex + fullMatch.length);
  }

  return tokens.length === 1 && typeof tokens[0] === 'string' ? tokens[0] : tokens;
};

/**
 * Format date string into human-friendly format (e.g. 2026-10-03 -> 03 October 2026)
 */
export const formatDisplayDate = (text) => {
  if (!text) return text;
  return text.replace(/\b(20\d{2})-(\d{2})-(\d{2})\b/g, (match, y, m, d) => {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const monthName = months[parseInt(m, 10) - 1] || m;
    return `${d} ${monthName} ${y}`;
  });
};

/**
 * Full Markdown Document Renderer for Chat Messages
 */
export const ChatMarkdown = ({ content, onAction, navigate }) => {
  if (!content) return null;

  const lines = content.split('\n');
  const badgeElements = [];
  const bodyElements = [];
  const sourceElements = [];
  const buttonElements = [];

  let tableHeaders = null;
  let tableRows = [];
  let inTable = false;
  let listItems = [];
  let inList = false;

  const renderTable = (headers, rows, key) => (
    <div key={key} className="my-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
      <table className="w-full text-xs text-left border-collapse bg-white/70 dark:bg-slate-950/70">
        <thead>
          <tr className="bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-sky-300 border-b border-slate-200 dark:border-slate-800">
            {headers.map((h, i) => (
              <th key={i} className="px-3.5 py-2.5 font-black uppercase tracking-wider text-[11px]">
                {renderInlineMarkdown(h)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/80 font-medium">
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="px-3.5 py-2 text-slate-800 dark:text-slate-200">
                  {renderInlineMarkdown(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderList = (items, key) => (
    <ul key={key} className="my-2.5 space-y-2 text-slate-900 dark:text-slate-100 text-xs list-none pl-0.5">
      {items.map((it, i) => {
        const formattedIt = formatDisplayDate(it);

        // Determine specific chip type / highlighting for scholarship details
        const isFunding = /funding|amount|grant|stipend/i.test(it);
        const isDeadline = /deadline|last\s*date|closing/i.test(it);
        const isTopMatch = /top\s*match|100%|eligible|highest/i.test(it);

        let dotColor = "bg-sky-500";
        if (isFunding) dotColor = "bg-emerald-500";
        else if (isDeadline) dotColor = "bg-amber-500";
        else if (isTopMatch) dotColor = "bg-indigo-500";

        return (
          <li key={i} className="flex items-start gap-2.5 leading-relaxed font-medium">
            <span className={`w-2 h-2 rounded-full ${dotColor} shrink-0 mt-1.5 shadow-sm`}></span>
            <div className="flex-1">
              {renderInlineMarkdown(formattedIt)}
            </div>
          </li>
        );
      })}
    </ul>
  );

  for (let idx = 0; idx < lines.length; idx++) {
    const rawLine = lines[idx];
    const line = rawLine.trim();

    if (!line) {
      if (inList && listItems.length > 0) {
        bodyElements.push(renderList(listItems, `list-${idx}`));
        listItems = [];
        inList = false;
      }
      if (inTable && tableHeaders && tableRows.length > 0) {
        bodyElements.push(renderTable(tableHeaders, tableRows, `table-${idx}`));
        tableHeaders = null;
        tableRows = [];
        inTable = false;
      }
      continue;
    }

    // Markdown Table parsing
    if (line.startsWith('|')) {
      inTable = true;
      if (inList && listItems.length > 0) {
        bodyElements.push(renderList(listItems, `list-${idx}`));
        listItems = [];
        inList = false;
      }
      const cells = line.split('|').map(c => c.trim()).filter((_, i, arr) => i > 0 && i < arr.length - 1);
      if (line.includes('---')) {
        continue;
      }
      if (!tableHeaders) {
        tableHeaders = cells;
      } else {
        tableRows.push(cells);
      }
      continue;
    } else if (inTable) {
      if (tableHeaders && tableRows.length > 0) {
        bodyElements.push(renderTable(tableHeaders, tableRows, `table-${idx}`));
      }
      tableHeaders = null;
      tableRows = [];
      inTable = false;
    }

    // Checkmark / Verification status badges
    if (line.startsWith('✔') || line.startsWith('✓')) {
      const cleanBadge = line.replace(/^[✔✓]\s*/, '');
      badgeElements.push(
        <div key={`badge-${idx}`} className="flex items-center gap-1.5 text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>{renderInlineMarkdown(cleanBadge)}</span>
        </div>
      );
      continue;
    }

    // Action button row: [Button Title]
    if (line.startsWith('[') && line.endsWith(']')) {
      const buttons = line.split(']').map(b => b.replace('[', '').trim()).filter(Boolean);
      buttons.forEach((btnText, i) => {
        if (btnText.toLowerCase().includes('certificate generator')) return;
        buttonElements.push(
          <button
            key={`${idx}-${i}`}
            onClick={() => {
              const lower = btnText.toLowerCase();
              if (lower.includes('upload') || lower.includes('document')) {
                navigate ? navigate('/dashboard/documents') : (window.location.href = '/dashboard/documents');
              } else if (lower.includes('profile')) {
                navigate ? navigate('/dashboard/profile') : (window.location.href = '/dashboard/profile');
              } else if (lower.includes('eligibility')) {
                navigate ? navigate('/dashboard/eligibility') : (window.location.href = '/dashboard/eligibility');
              } else if (lower.includes('scholarship') || lower.includes('recommend')) {
                navigate ? navigate('/dashboard/recommendations') : (window.location.href = '/dashboard/recommendations');
              } else if (onAction) {
                onAction(btnText);
              }
            }}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-extrabold text-[11px] flex items-center gap-1.5 shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer border-none"
          >
            <span>{btnText}</span>
          </button>
        );
      });
      continue;
    }

    // Source Grounding / Citations
    if (line.includes('SOURCES & GROUNDING RULES:') || line.startsWith('📖') || line.toLowerCase().startsWith('source:')) {
      const cleanSource = line.replace(/^📖\s*/, '').replace(/SOURCES & GROUNDING RULES:?/i, '').replace(/^Sources?:?/i, '').trim();
      if (cleanSource) {
        const urlMatch = cleanSource.match(/(https?:\/\/[^\s\)]+)/i);
        const url = urlMatch ? urlMatch[1] : null;
        const displayText = url ? cleanSource.replace(url, '').replace(/[—\-–\(\)]+$/, '').trim() : cleanSource;

        sourceElements.push(
          <div key={`source-${idx}`} className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-sky-50/80 dark:bg-slate-950/70 border border-sky-200/80 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-sky-200">
            <div className="flex items-center gap-2 overflow-hidden">
              <BookOpen className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
              <span className="truncate">{displayText || cleanSource}</span>
            </div>
            {url && (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] text-sky-600 dark:text-sky-400 hover:underline font-extrabold flex items-center gap-0.5 shrink-0"
              >
                Visit Source ↗
              </a>
            )}
          </div>
        );
      }
      continue;
    }

    // Markdown Bullet Lists (*, -, •, +)
    // Note: ensure we don't confuse bold **Header** with bullet *
    const isBullet = /^[-•+]\s+/.test(line) || (/^\*\s+/.test(line) && !line.startsWith('**'));
    if (isBullet) {
      inList = true;
      const cleanBullet = line.replace(/^[-•+*]\s+/, '');
      listItems.push(cleanBullet);
      continue;
    } else if (inList) {
      bodyElements.push(renderList(listItems, `list-${idx}`));
      listItems = [];
      inList = false;
    }

    // Numbered lists (1. , 2. )
    const numberedMatch = line.match(/^(\d+)\.\s+(.*)/);
    if (numberedMatch) {
      bodyElements.push(
        <div key={`num-${idx}`} className="flex items-start gap-2.5 my-1.5 text-xs text-slate-800 dark:text-slate-200 font-medium">
          <span className="w-5 h-5 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
            {numberedMatch[1]}
          </span>
          <div className="flex-1 leading-relaxed">
            {renderInlineMarkdown(formatDisplayDate(numberedMatch[2]))}
          </div>
        </div>
      );
      continue;
    }

    // Markdown Headings (#, ##, ###) or standalone Result / Top Match headers
    if (line.startsWith('###')) {
      const headingText = line.replace(/^###\s*/, '');
      bodyElements.push(
        <h3 key={`h3-${idx}`} className="text-xs font-black text-sky-600 dark:text-sky-400 uppercase tracking-wider mt-3 mb-1">
          {renderInlineMarkdown(headingText)}
        </h3>
      );
      continue;
    }
    if (line.startsWith('##')) {
      const headingText = line.replace(/^##\s*/, '');
      bodyElements.push(
        <h2 key={`h2-${idx}`} className="text-sm font-black text-slate-900 dark:text-white mt-3.5 mb-1.5 flex items-center gap-1.5">
          {renderInlineMarkdown(headingText)}
        </h2>
      );
      continue;
    }
    if (line.startsWith('#')) {
      const headingText = line.replace(/^#\s*/, '');
      bodyElements.push(
        <h1 key={`h1-${idx}`} className="text-base font-black text-slate-900 dark:text-white mt-4 mb-2">
          {renderInlineMarkdown(headingText)}
        </h1>
      );
      continue;
    }

    // Special Header Cards (e.g. 🏆 Top Match or Result or **Top Match**)
    const cleanHeadingCheck = line.replace(/[*#_]+/g, '').trim();
    if (cleanHeadingCheck.toLowerCase() === 'result' || cleanHeadingCheck.toLowerCase().startsWith('result:')) {
      bodyElements.push(
        <div key={`result-hdr-${idx}`} className="font-black text-sm text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5 mt-2 mb-2">
          <Sparkles className="w-4 h-4 text-sky-500" />
          <span>Result</span>
        </div>
      );
      continue;
    }
    if (cleanHeadingCheck.toLowerCase().includes('top match') || cleanHeadingCheck.includes('🏆')) {
      bodyElements.push(
        <div key={`top-match-${idx}`} className="font-extrabold text-xs uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5 mt-3.5 mb-2">
          <Award className="w-4 h-4 text-amber-500" />
          <span>{cleanHeadingCheck}</span>
        </div>
      );
      continue;
    }

    // Standard Paragraph with inline markdown parsed
    const formattedParagraph = formatDisplayDate(line);
    bodyElements.push(
      <p key={`p-${idx}`} className="text-slate-800 dark:text-slate-200 text-xs leading-[1.7] font-medium mb-2.5 last:mb-0">
        {renderInlineMarkdown(formattedParagraph)}
      </p>
    );
  }

  // Flush remaining table or list
  if (inTable && tableHeaders && tableRows.length > 0) {
    bodyElements.push(renderTable(tableHeaders, tableRows, 'table-final'));
  }
  if (inList && listItems.length > 0) {
    bodyElements.push(renderList(listItems, 'list-final'));
  }

  return (
    <div className="flex flex-col gap-2.5">
      {/* Top status chips */}
      {badgeElements.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 p-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800/80 shadow-inner">
          {badgeElements.map((b, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span className="text-slate-400 dark:text-slate-700 font-bold select-none">•</span>}
              {b}
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Main message body */}
      <div className="bg-slate-50/95 dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col gap-1.5">
        {bodyElements}

        {/* Source citations */}
        {sourceElements.length > 0 && (
          <div className="mt-2 pt-3 border-t border-slate-200 dark:border-slate-800/80 flex flex-col gap-2">
            <span className="text-[9px] font-black text-slate-500 dark:text-sky-300 uppercase tracking-widest block">
              Sources &amp; Grounding Rules:
            </span>
            {sourceElements}
          </div>
        )}
      </div>

      {/* Action buttons */}
      {buttonElements.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-1 pl-0.5">
          {buttonElements}
        </div>
      )}
    </div>
  );
};

export default ChatMarkdown;

