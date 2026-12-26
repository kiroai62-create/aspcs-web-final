"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Link2,
  Image as ImageIcon,
  Code,
  Quote,
  Heading2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  FileCode,
  Eye,
  Type,
  Strikethrough,
  RotateCcw,
  RotateCw,
  Loader2,
  Upload,
  Link as LinkIcon,
} from "lucide-react";
import { uploadImage } from "@/lib/api";
import toast from "react-hot-toast";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: string;
}

// ─── Sanitization ──────────────────────────────────────────────────────────
// Pasted HTML (from Word, Google Docs, other web pages, etc.) frequently
// carries <script>/<style> tags, inline `style="…"` attributes that clash
// with this editor's own styling, and sometimes `javascript:` URLs. This
// strips all of that while preserving the actual content structure/tags
// (headings, lists, bold, links, …), which is safer than naive
// document.execCommand("insertText") and friendlier than discarding all
// formatting outright.
const DISALLOWED_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "LINK",
  "META",
  "IFRAME",
  "OBJECT",
  "EMBED",
  "FORM",
  "INPUT",
  "BUTTON",
  "SVG",
  "NOSCRIPT",
  "APPLET",
]);

function sanitizeHtml(html: string): string {
  if (typeof document === "undefined") return html;
  const container = document.createElement("div");
  container.innerHTML = html;

  const toRemove: Element[] = [];
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_ELEMENT);
  let node = walker.nextNode() as Element | null;

  while (node) {
    if (DISALLOWED_TAGS.has(node.tagName)) {
      toRemove.push(node);
    } else {
      Array.from(node.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase();
        const value = attr.value;
        const isEventHandler = name.startsWith("on");
        const isStyleOrClass = name === "style" || name === "class" || name === "id";
        const isDangerousUrl =
          (name === "href" || name === "src") && /^\s*javascript:/i.test(value);
        if (isEventHandler || isStyleOrClass || isDangerousUrl) {
          node?.removeAttribute(attr.name);
        }
      });
    }
    node = walker.nextNode() as Element | null;
  }

  toRemove.forEach((n) => n.remove());
  return container.innerHTML;
}

function escapeHtml(text: string): string {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

const BLOCK_TAGS = ["P", "H1", "H2", "H3", "H4", "BLOCKQUOTE", "PRE", "LI", "DIV"];
const HISTORY_LIMIT = 100;

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Write your blog content here...",
  minHeight = "500px",
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"visual" | "html">("visual");
  const [htmlSource, setHtmlSource] = useState(value);
  const [showImageMenu, setShowImageMenu] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [counts, setCounts] = useState({ words: 0, chars: 0 });

  // Custom undo/redo history — avoids relying on the browser's native
  // (execCommand-driven) undo stack, which behaves inconsistently across
  // browsers once we start mutating the DOM ourselves via the Range API.
  const undoStack = useRef<string[]>([]);
  const redoStack = useRef<string[]>([]);
  const skipNextHistoryPush = useRef(false);

  // Load the current value into the editable area: on first mount (editing an
  // existing post), when returning from HTML mode, and when the parent
  // replaces the value. While typing, value already equals the DOM, so this
  // never resets the caret.
  useEffect(() => {
    const el = editorRef.current;
    if (!el || mode !== "visual") return;
    const current = el.innerHTML === "<br>" ? "" : el.innerHTML;
    if (current !== (value || "")) {
      el.innerHTML = value || "";
      undoStack.current = [value || ""];
      redoStack.current = [];
    }
    updateCounts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, mode]);

  const updateCounts = useCallback(() => {
    const text = editorRef.current?.innerText ?? "";
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    setCounts({ words, chars: text.length });
  }, []);

  const updateContent = useCallback(
    (pushHistory = true) => {
      if (!editorRef.current) return;
      const html = editorRef.current.innerHTML;
      const normalized = html === "<br>" ? "" : html;
      setHtmlSource(normalized);
      onChange(normalized);
      updateCounts();

      if (pushHistory && !skipNextHistoryPush.current) {
        const last = undoStack.current[undoStack.current.length - 1];
        if (last !== normalized) {
          undoStack.current.push(normalized);
          if (undoStack.current.length > HISTORY_LIMIT) undoStack.current.shift();
          redoStack.current = [];
        }
      }
      skipNextHistoryPush.current = false;
    },
    [onChange, updateCounts]
  );

  // ─── Legacy fallback ───────────────────────────────────────────────────
  // document.execCommand is deprecated but still implemented by every
  // evergreen browser; there is currently no shipped, standardized
  // replacement for a handful of editing operations (list toggling being
  // the main one). It is used ONLY as a documented fallback for those
  // cases, or when our own Range-based implementation can't cleanly apply
  // to a complex/partial selection.
  const legacyExec = (command: string, val?: string) => {
    editorRef.current?.focus();
    // eslint-disable-next-line deprecation/deprecation
    document.execCommand(command, false, val);
    updateContent();
  };

  const getEditorRange = (): Range | null => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    const range = sel.getRangeAt(0);
    if (!editorRef.current || !editorRef.current.contains(range.commonAncestorContainer)) {
      return null;
    }
    return range;
  };

  const insertNodeAtCursor = (node: Node) => {
    editorRef.current?.focus();
    let range = getEditorRange();
    if (!range) {
      range = document.createRange();
      range.selectNodeContents(editorRef.current!);
      range.collapse(false);
    }
    range.deleteContents();
    range.insertNode(node);
    range.setStartAfter(node);
    range.collapse(true);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    updateContent();
  };

  const insertHtmlAtCursor = (html: string) => {
    editorRef.current?.focus();
    let range = getEditorRange();
    if (!range) {
      range = document.createRange();
      range.selectNodeContents(editorRef.current!);
      range.collapse(false);
    }
    range.deleteContents();
    const fragment = range.createContextualFragment(html);
    const lastNode = fragment.lastChild;
    range.insertNode(fragment);
    if (lastNode) {
      range.setStartAfter(lastNode);
      range.collapse(true);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
    updateContent();
  };

  // ─── Inline formatting (bold/italic/underline/strike) ─────────────────
  // Toggles a wrapping element around the current selection using the
  // Range API instead of execCommand("bold"/"italic"/...). Falls back to
  // execCommand only if the selection is too complex for surroundContents
  // (e.g. spans across unbalanced block boundaries).
  const toggleInline = (tagName: string, legacyCommand: string) => {
    if (mode !== "visual") return;
    const range = getEditorRange();
    if (!range) {
      editorRef.current?.focus();
      return;
    }
    if (range.collapsed) {
      // No text selected — nothing to wrap; native caret-only toggle via
      // execCommand remains the simplest reliable behavior here.
      legacyExec(legacyCommand);
      return;
    }

    const container =
      range.commonAncestorContainer.nodeType === Node.TEXT_NODE
        ? range.commonAncestorContainer.parentElement
        : (range.commonAncestorContainer as Element);
    const existing = container?.closest(tagName);

    try {
      if (existing && editorRef.current?.contains(existing)) {
        const parent = existing.parentNode;
        if (parent) {
          while (existing.firstChild) parent.insertBefore(existing.firstChild, existing);
          parent.removeChild(existing);
        }
      } else {
        const wrapper = document.createElement(tagName);
        range.surroundContents(wrapper);
      }
      updateContent();
    } catch {
      legacyExec(legacyCommand);
    }
  };

  // ─── Block formatting (paragraph/heading/quote/code) ───────────────────
  const setBlockFormat = (tagName: string) => {
    if (mode !== "visual") return;
    const range = getEditorRange();
    if (!range) {
      editorRef.current?.focus();
      return;
    }
    let node: Node | null = range.commonAncestorContainer;
    let blockEl: HTMLElement | null =
      node.nodeType === Node.TEXT_NODE ? node.parentElement : (node as HTMLElement);

    while (blockEl && blockEl !== editorRef.current && !BLOCK_TAGS.includes(blockEl.tagName)) {
      blockEl = blockEl.parentElement;
    }

    if (!blockEl || blockEl === editorRef.current) {
      // Selection isn't inside a recognizable block yet (e.g. bare text
      // directly in the editor root) — formatBlock fallback handles that
      // edge case consistently across browsers.
      legacyExec("formatBlock", `<${tagName}>`);
      return;
    }

    const newEl = document.createElement(tagName);
    newEl.innerHTML = blockEl.innerHTML;
    blockEl.replaceWith(newEl);

    // Restore caret inside the new element.
    const sel = window.getSelection();
    const r = document.createRange();
    r.selectNodeContents(newEl);
    r.collapse(false);
    sel?.removeAllRanges();
    sel?.addRange(r);

    updateContent();
  };

  // ─── Alignment ──────────────────────────────────────────────────────────
  const setAlignment = (align: "left" | "center" | "right") => {
    if (mode !== "visual") return;
    const range = getEditorRange();
    if (!range) {
      editorRef.current?.focus();
      return;
    }
    let node: Node | null = range.commonAncestorContainer;
    let blockEl: HTMLElement | null =
      node.nodeType === Node.TEXT_NODE ? node.parentElement : (node as HTMLElement);

    while (blockEl && blockEl !== editorRef.current && !BLOCK_TAGS.includes(blockEl.tagName)) {
      blockEl = blockEl.parentElement;
    }

    if (!blockEl || blockEl === editorRef.current) {
      legacyExec(`justify${align[0].toUpperCase()}${align.slice(1)}`);
      return;
    }

    blockEl.style.textAlign = align;
    updateContent();
  };

  // Lists have no clean, standardized DOM-API replacement for
  // "take this selection and turn it into <ul><li>…" — browsers' own
  // execCommand implementation already handles splitting partial
  // selections, merging adjacent lists, etc. correctly, so it is used
  // directly here (documented fallback, not a workaround for a bug).
  const toggleList = (ordered: boolean) => {
    legacyExec(ordered ? "insertOrderedList" : "insertUnorderedList");
  };

  const insertLink = () => {
    const url = window.prompt("Enter URL:");
    if (!url) return;

    const range = getEditorRange();
    if (range && !range.collapsed) {
      try {
        const a = document.createElement("a");
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        range.surroundContents(a);
        updateContent();
        return;
      } catch {
        // Falls through to the text-prompt path below for complex selections.
      }
    }
    const text = window.prompt("Enter link text:", url) || url;
    insertHtmlAtCursor(
      `<a href="${url}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>`
    );
  };

  const insertImageFromUrl = () => {
    setShowImageMenu(false);
    const url = window.prompt("Enter image URL:");
    if (!url) return;
    const img = document.createElement("img");
    img.src = url;
    img.alt = "Blog image";
    img.style.maxWidth = "100%";
    img.style.height = "auto";
    img.style.borderRadius = "8px";
    img.style.margin = "1em 0";
    insertNodeAtCursor(img);
  };

  const triggerImageUpload = () => {
    setShowImageMenu(false);
    fileInputRef.current?.click();
  };

  const handleImageFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-selecting the same file later
    if (!file) return;
    setUploadingImg(true);
    try {
      const url = await uploadImage(file, "aspcs/blog-content");
      const img = document.createElement("img");
      img.src = url;
      img.alt = file.name;
      img.style.maxWidth = "100%";
      img.style.height = "auto";
      img.style.borderRadius = "8px";
      img.style.margin = "1em 0";
      insertNodeAtCursor(img);
      toast.success("Image uploaded and inserted");
    } catch {
      toast.error("Image upload failed");
    } finally {
      setUploadingImg(false);
    }
  };

  const handleUndo = () => {
    if (mode !== "visual" || undoStack.current.length <= 1) return;
    const current = undoStack.current.pop();
    if (current !== undefined) redoStack.current.push(current);
    const previous = undoStack.current[undoStack.current.length - 1] ?? "";
    if (editorRef.current) {
      editorRef.current.innerHTML = previous;
    }
    skipNextHistoryPush.current = true;
    updateContent(false);
  };

  const handleRedo = () => {
    if (mode !== "visual" || redoStack.current.length === 0) return;
    const next = redoStack.current.pop();
    if (next === undefined) return;
    undoStack.current.push(next);
    if (editorRef.current) {
      editorRef.current.innerHTML = next;
    }
    skipNextHistoryPush.current = true;
    updateContent(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const ctrlOrCmd = e.ctrlKey || e.metaKey;
    if (!ctrlOrCmd) return;

    const key = e.key.toLowerCase();
    if (key === "b") {
      e.preventDefault();
      toggleInline("strong", "bold");
    } else if (key === "i") {
      e.preventDefault();
      toggleInline("em", "italic");
    } else if (key === "u") {
      e.preventDefault();
      toggleInline("u", "underline");
    } else if (key === "z" && e.shiftKey) {
      e.preventDefault();
      handleRedo();
    } else if (key === "z") {
      e.preventDefault();
      handleUndo();
    } else if (key === "y") {
      e.preventDefault();
      handleRedo();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const clipboard = e.clipboardData;
    const html = clipboard.getData("text/html");
    if (html) {
      insertHtmlAtCursor(sanitizeHtml(html));
      return;
    }
    const text = clipboard.getData("text/plain");
    if (text) {
      const withBreaks = escapeHtml(text).replace(/\r?\n/g, "<br>");
      insertHtmlAtCursor(withBreaks);
    }
  };

  const toggleMode = () => {
    if (mode === "visual") {
      setHtmlSource(editorRef.current?.innerHTML || "");
      setMode("html");
    } else {
      if (editorRef.current) {
        editorRef.current.innerHTML = htmlSource;
      }
      onChange(htmlSource);
      undoStack.current = [htmlSource];
      redoStack.current = [];
      setMode("visual");
      updateCounts();
    }
  };

  const handleHtmlChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setHtmlSource(val);
    onChange(val);
  };

  useEffect(() => {
    updateCounts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ToolButton = ({
    onClick,
    icon: Icon,
    title,
    disabled,
  }: {
    onClick: () => void;
    icon: React.ElementType;
    title: string;
    disabled?: boolean;
  }) => (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()} // keep the editor's selection alive
      onClick={onClick}
      title={title}
      disabled={disabled}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-brand-slate transition-all hover:bg-white/10 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"
    >
      <Icon size={16} strokeWidth={2} />
    </button>
  );

  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-white/5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-white/10 bg-brand-black/50 p-2">
        {/* Text Formatting */}
        <ToolButton onClick={() => toggleInline("strong", "bold")} icon={Bold} title="Bold (Ctrl+B)" />
        <ToolButton onClick={() => toggleInline("em", "italic")} icon={Italic} title="Italic (Ctrl+I)" />
        <ToolButton
          onClick={() => toggleInline("u", "underline")}
          icon={Underline}
          title="Underline (Ctrl+U)"
        />
        <ToolButton
          onClick={() => toggleInline("s", "strikeThrough")}
          icon={Strikethrough}
          title="Strikethrough"
        />

        <div className="mx-1 h-6 w-px bg-white/10" />

        {/* Headings */}
        <ToolButton onClick={() => setBlockFormat("p")} icon={Type} title="Paragraph" />
        <ToolButton onClick={() => setBlockFormat("h2")} icon={Heading2} title="Heading" />

        <div className="mx-1 h-6 w-px bg-white/10" />

        {/* Lists */}
        <ToolButton onClick={() => toggleList(false)} icon={List} title="Bullet List" />
        <ToolButton onClick={() => toggleList(true)} icon={ListOrdered} title="Numbered List" />

        <div className="mx-1 h-6 w-px bg-white/10" />

        {/* Alignment */}
        <ToolButton onClick={() => setAlignment("left")} icon={AlignLeft} title="Align Left" />
        <ToolButton onClick={() => setAlignment("center")} icon={AlignCenter} title="Align Center" />
        <ToolButton onClick={() => setAlignment("right")} icon={AlignRight} title="Align Right" />

        <div className="mx-1 h-6 w-px bg-white/10" />

        {/* Media & Links */}
        <ToolButton onClick={insertLink} icon={Link2} title="Insert Link" />

        <div className="relative">
          <ToolButton
            onClick={() => setShowImageMenu((v) => !v)}
            icon={uploadingImg ? Loader2 : ImageIcon}
            title="Insert Image"
            disabled={uploadingImg}
          />
          {showImageMenu && (
            <div className="absolute left-0 top-9 z-20 w-44 overflow-hidden rounded-xl border border-white/10 bg-brand-black shadow-glass">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={triggerImageUpload}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs text-white/80 hover:bg-white/10"
              >
                <Upload size={13} /> Upload file
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={insertImageFromUrl}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs text-white/80 hover:bg-white/10"
              >
                <LinkIcon size={13} /> Insert via URL
              </button>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageFileSelected}
          />
        </div>

        <ToolButton onClick={() => setBlockFormat("blockquote")} icon={Quote} title="Quote" />
        <ToolButton onClick={() => setBlockFormat("pre")} icon={Code} title="Code Block" />

        <div className="mx-1 h-6 w-px bg-white/10" />

        {/* Undo / Redo */}
        <ToolButton onClick={handleUndo} icon={RotateCcw} title="Undo (Ctrl+Z)" />
        <ToolButton onClick={handleRedo} icon={RotateCw} title="Redo (Ctrl+Y)" />

        {/* Mode Toggle */}
        <div className="ml-auto">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={toggleMode}
            className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-brand-slate transition-all hover:border-brand-gold/30 hover:text-white"
          >
            {mode === "visual" ? (
              <>
                <FileCode size={13} />
                HTML
              </>
            ) : (
              <>
                <Eye size={13} />
                Visual
              </>
            )}
          </button>
        </div>
      </div>

      {/* Editor Area */}
      {mode === "visual" ? (
        <div
          ref={editorRef}
          contentEditable
          onInput={() => updateContent()}
          onBlur={() => updateContent()}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onClick={() => setShowImageMenu(false)}
          className="prose prose-invert max-w-none overflow-auto p-4 text-sm leading-relaxed text-white outline-none"
          style={{ minHeight }}
          suppressContentEditableWarning
          data-placeholder={placeholder}
        />
      ) : (
        <textarea
          value={htmlSource}
          onChange={handleHtmlChange}
          className="w-full resize-none bg-transparent p-4 font-mono text-xs leading-relaxed text-white outline-none"
          style={{ minHeight }}
          spellCheck={false}
        />
      )}

      {/* Word / character counter */}
      <div className="flex items-center justify-end gap-3 border-t border-white/10 px-4 py-1.5 text-[11px] text-brand-slate">
        <span>{counts.words} words</span>
        <span className="h-3 w-px bg-white/10" />
        <span>{counts.chars} characters</span>
      </div>

      <style jsx global>{`
        [contenteditable][data-placeholder]:empty:before {
          content: attr(data-placeholder);
          color: rgba(255, 255, 255, 0.25);
          pointer-events: none;
        }
        [contenteditable]:focus {
          outline: none;
        }
        .prose {
          color: rgba(255, 255, 255, 0.9);
        }
        .prose h1 {
          font-size: 2em;
          font-weight: 700;
          margin: 1em 0 0.5em 0;
          color: white;
          line-height: 1.2;
        }
        .prose h2 {
          font-size: 1.6em;
          font-weight: 700;
          margin: 0.9em 0 0.4em 0;
          color: white;
          line-height: 1.3;
        }
        .prose h3 {
          font-size: 1.3em;
          font-weight: 600;
          margin: 0.8em 0 0.4em 0;
          color: white;
          line-height: 1.4;
        }
        .prose p {
          margin: 0.75em 0;
          line-height: 1.7;
        }
        .prose ul,
        .prose ol {
          margin: 1em 0;
          padding-left: 2em;
        }
        .prose li {
          margin: 0.4em 0;
          line-height: 1.6;
        }
        .prose a {
          color: #d4af37;
          text-decoration: underline;
          transition: color 0.2s;
        }
        .prose a:hover {
          color: #f5d978;
        }
        .prose img {
          max-width: 100%;
          height: auto;
          border-radius: 8px;
          margin: 1.5em 0;
        }
        .prose blockquote {
          border-left: 3px solid #d4af37;
          padding-left: 1.2em;
          margin: 1.5em 0;
          font-style: italic;
          color: rgba(255, 255, 255, 0.7);
        }
        .prose pre {
          background: rgba(255, 255, 255, 0.05);
          padding: 1.2em;
          border-radius: 8px;
          overflow-x: auto;
          margin: 1.5em 0;
          border: 1px solid rgba(255, 255, 255, 0.1);
        }
        .prose code {
          background: rgba(255, 255, 255, 0.1);
          padding: 0.2em 0.5em;
          border-radius: 4px;
          font-size: 0.9em;
          font-family: "Courier New", monospace;
        }
        .prose strong {
          font-weight: 600;
          color: white;
        }
        .prose em {
          font-style: italic;
        }
      `}</style>
    </div>
  );
}
