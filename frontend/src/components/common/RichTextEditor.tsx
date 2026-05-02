import React, { useRef, useEffect } from 'react';
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Heading2,
  Undo2,
  Redo2,
} from 'lucide-react';

interface RichTextEditorProps {
  content: string;
  onChange: (content: string) => void;
}

const RichTextEditor: React.FC<RichTextEditorProps> = ({ content, onChange }) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const isUpdatingRef = useRef(false);

  useEffect(() => {
    if (editorRef.current && !isUpdatingRef.current) {
      editorRef.current.innerHTML = content;
    }
  }, [content]);

  const handleInput = () => {
    if (editorRef.current) {
      isUpdatingRef.current = true;
      onChange(editorRef.current.innerHTML);
      isUpdatingRef.current = false;
    }
  };

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
  };

  const buttonClass =
    'p-2 rounded hover:bg-gray-200 text-gray-600 transition-colors cursor-pointer';

  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-1 bg-gray-50 p-2 border-b border-gray-300">
        <button
          type="button"
          onClick={() => execCommand('bold')}
          className={buttonClass}
          title="Bold (Ctrl+B)"
        >
          <Bold size={18} />
        </button>
        <button
          type="button"
          onClick={() => execCommand('italic')}
          className={buttonClass}
          title="Italic (Ctrl+I)"
        >
          <Italic size={18} />
        </button>

        <div className="border-l border-gray-300 mx-1" />

        <button
          type="button"
          onClick={() => execCommand('formatBlock', '<h2>')}
          className={buttonClass}
          title="Heading"
        >
          <Heading2 size={18} />
        </button>
        <button
          type="button"
          onClick={() => execCommand('insertUnorderedList')}
          className={buttonClass}
          title="Bullet List"
        >
          <List size={18} />
        </button>
        <button
          type="button"
          onClick={() => execCommand('insertOrderedList')}
          className={buttonClass}
          title="Ordered List"
        >
          <ListOrdered size={18} />
        </button>

        <div className="border-l border-gray-300 mx-1" />

        <button
          type="button"
          onClick={() => execCommand('undo')}
          className={buttonClass}
          title="Undo (Ctrl+Z)"
        >
          <Undo2 size={18} />
        </button>
        <button
          type="button"
          onClick={() => execCommand('redo')}
          className={buttonClass}
          title="Redo (Ctrl+Y)"
        >
          <Redo2 size={18} />
        </button>
      </div>

      {/* Editor Content */}
      <div
        ref={editorRef}
        onInput={handleInput}
        contentEditable
        suppressContentEditableWarning
        className="p-3 min-h-[200px] bg-white outline-none text-gray-900 leading-relaxed"
        style={{ whiteSpace: 'pre-wrap', wordWrap: 'break-word' }}
      />
    </div>
  );
};

export default RichTextEditor;
