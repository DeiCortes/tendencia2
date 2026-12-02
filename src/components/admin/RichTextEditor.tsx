"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link,
  List,
  ListOrdered,
  LoaderCircle,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  Underline,
  Undo2,
  Unlink,
} from "lucide-react";
import { uploadImage } from "./upload";

/**
 * Editor HTML enriquecido sin dependencias (contentEditable + execCommand),
 * con vista de código HTML. El valor se envía en un <input type="hidden" name={name}>.
 */
export default function RichTextEditor({ name, defaultValue }: { name: string; defaultValue: string }) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [html, setHtml] = useState(defaultValue);
  const [sourceMode, setSourceMode] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Carga inicial del contenido (una sola vez) para no perder el cursor en cada render.
  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = defaultValue;
    try {
      document.execCommand("defaultParagraphSeparator", false, "p");
    } catch {
      /* navegadores sin soporte */
    }
  }, [defaultValue]);

  const savedRange = useRef<Range | null>(null);

  const sync = () => setHtml(editorRef.current?.innerHTML ?? "");

  // Recuerda la última selección dentro del editor (prompt() y el selector de archivos la pierden).
  function saveSelection() {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedRange.current = sel.getRangeAt(0).cloneRange();
    }
  }

  function exec(command: string, value?: string) {
    const editor = editorRef.current;
    if (!editor) return;
    const hadFocus = document.activeElement === editor;
    editor.focus();
    const sel = window.getSelection();
    if (!hadFocus && savedRange.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
    document.execCommand(command, false, value);
    sync();
  }

  function toggleSource() {
    if (sourceMode) {
      // Volver al modo visual con el HTML editado a mano.
      setSourceMode(false);
      requestAnimationFrame(() => {
        if (editorRef.current) editorRef.current.innerHTML = html;
      });
    } else {
      sync();
      setSourceMode(true);
    }
  }

  function addLink() {
    saveSelection();
    const url = prompt("URL del enlace:", "https://");
    if (url && url !== "https://") exec("createLink", url);
  }

  async function insertImage(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImage(file, "contenido");
      exec("insertHTML", `<figure><img src="${escapeAttr(url)}" alt="" /></figure><p><br></p>`);
    } catch (e) {
      alert(e instanceof Error ? e.message : "No se pudo subir la imagen");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function insertImageFromUrl() {
    saveSelection();
    const url = prompt("URL de la imagen (o deja vacío para subir un archivo):", "");
    if (url === null) return;
    if (url.trim()) exec("insertHTML", `<figure><img src="${escapeAttr(url.trim())}" alt="" /></figure><p><br></p>`);
    else fileRef.current?.click();
  }

  return (
    <div className="overflow-hidden rounded-md border border-neutral-300 bg-white focus-within:border-neutral-500">
      <input type="hidden" name={name} value={html} />

      <div className="sticky top-[57px] z-10 flex flex-wrap items-center gap-0.5 border-b border-neutral-200 bg-neutral-50 px-2 py-1.5">
        <Tool label="Párrafo" onClick={() => exec("formatBlock", "<p>")} disabled={sourceMode}>
          <Pilcrow className="h-4 w-4" />
        </Tool>
        <Tool label="Subtítulo (H2)" onClick={() => exec("formatBlock", "<h2>")} disabled={sourceMode}>
          <Heading2 className="h-4 w-4" />
        </Tool>
        <Tool label="Subtítulo menor (H3)" onClick={() => exec("formatBlock", "<h3>")} disabled={sourceMode}>
          <Heading3 className="h-4 w-4" />
        </Tool>
        <Sep />
        <Tool label="Negritas" onClick={() => exec("bold")} disabled={sourceMode}>
          <Bold className="h-4 w-4" />
        </Tool>
        <Tool label="Cursivas" onClick={() => exec("italic")} disabled={sourceMode}>
          <Italic className="h-4 w-4" />
        </Tool>
        <Tool label="Subrayado" onClick={() => exec("underline")} disabled={sourceMode}>
          <Underline className="h-4 w-4" />
        </Tool>
        <Sep />
        <Tool label="Lista" onClick={() => exec("insertUnorderedList")} disabled={sourceMode}>
          <List className="h-4 w-4" />
        </Tool>
        <Tool label="Lista numerada" onClick={() => exec("insertOrderedList")} disabled={sourceMode}>
          <ListOrdered className="h-4 w-4" />
        </Tool>
        <Tool label="Cita" onClick={() => exec("formatBlock", "<blockquote>")} disabled={sourceMode}>
          <Quote className="h-4 w-4" />
        </Tool>
        <Tool label="Separador" onClick={() => exec("insertHorizontalRule")} disabled={sourceMode}>
          <Minus className="h-4 w-4" />
        </Tool>
        <Sep />
        <Tool label="Insertar enlace" onClick={addLink} disabled={sourceMode}>
          <Link className="h-4 w-4" />
        </Tool>
        <Tool label="Quitar enlace" onClick={() => exec("unlink")} disabled={sourceMode}>
          <Unlink className="h-4 w-4" />
        </Tool>
        <Tool label="Insertar imagen" onClick={insertImageFromUrl} disabled={sourceMode || uploading}>
          {uploading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
        </Tool>
        <Sep />
        <Tool label="Deshacer" onClick={() => exec("undo")} disabled={sourceMode}>
          <Undo2 className="h-4 w-4" />
        </Tool>
        <Tool label="Rehacer" onClick={() => exec("redo")} disabled={sourceMode}>
          <Redo2 className="h-4 w-4" />
        </Tool>
        <div className="ml-auto">
          <button
            type="button"
            onClick={toggleSource}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold ${
              sourceMode ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-200"
            }`}
          >
            <Code className="h-3.5 w-3.5" /> HTML
          </button>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={(e) => insertImage(e.target.files?.[0])}
      />

      <div
        ref={editorRef}
        contentEditable={!sourceMode}
        suppressContentEditableWarning
        onInput={sync}
        onBlur={() => {
          saveSelection();
          sync();
        }}
        onKeyUp={saveSelection}
        onMouseUp={saveSelection}
        data-placeholder="Escribe el cuerpo de la nota…"
        className={`rich-editor article-body min-h-[420px] px-6 py-5 ${sourceMode ? "hidden" : ""}`}
      />
      {sourceMode && (
        <textarea
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          spellCheck={false}
          className="block min-h-[420px] w-full resize-y bg-neutral-950 px-4 py-3 font-mono text-xs leading-relaxed text-green-200 focus:outline-none"
        />
      )}
    </div>
  );
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function Tool({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      // mousedown evita que el editor pierda la selección antes del comando
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="rounded p-1.5 text-neutral-700 hover:bg-neutral-200 disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function Sep() {
  return <span className="mx-1 h-5 w-px bg-neutral-300" aria-hidden />;
}
