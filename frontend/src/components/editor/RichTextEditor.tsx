import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import { Table } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import TextAlign from '@tiptap/extension-text-align';
import Mention from '@tiptap/extension-mention';

import { 
  Bold, Italic, Underline as UnderlineIcon, List, ListOrdered, 
  Image as ImageIcon, Link as LinkIcon, CheckSquare, 
  Table as TableIcon, AlignLeft, AlignCenter, AlignRight,
  Heading1, Heading2
} from 'lucide-react';

import { uploadFile } from '@/services/upload.service';
import suggestion from './suggestion';

interface RichTextEditorProps {
  content: any;
  onChange: (content: any) => void;
  onBlur?: (content: any) => void; // Added onBlur prop
  editable?: boolean;
}

const RichTextEditor = ({ content, onChange, onBlur, editable = true }: RichTextEditorProps) => {
  const editor = useEditor({
    extensions: [
      // Color & text style must come before StarterKit so they can extend marks properly
      Color.configure({
        types: [TextStyle.name],
      }),
      TextStyle,
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
        },
      }),
      Placeholder.configure({ placeholder: 'Type @ to mention, or start writing...' }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Image.configure({ inline: true, allowBase64: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Mention.configure({
        HTMLAttributes: { class: 'mention text-blue-600 bg-blue-50 px-1 rounded font-medium border border-blue-100' },
        suggestion,
      }),
    ],
    content: (content && (typeof content === 'string' || Object.keys(content).length > 0)) ? content : undefined,
    editable,
    onUpdate: ({ editor }) => {
      onChange(editor.getJSON());
    },
    // Add onBlur handler to trigger save events
    onBlur: ({ editor }) => {
      if (onBlur) {
        onBlur(editor.getJSON());
      }
    },
    editorProps: {
      handleDrop: (view, event, moved) => {
        if (!moved && event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0]) {
          const file = event.dataTransfer.files[0];
          if (file.type.startsWith('image/')) {
            uploadFile(file).then((url) => {
              const { schema } = view.state;
              const coordinates = view.posAtCoords({ left: event.clientX, top: event.clientY });
              const node = schema.nodes.image.create({ src: url });
              const transaction = view.state.tr.insert(coordinates?.pos || 0, node);
              view.dispatch(transaction);
            });
            return true;
          }
        }
        return false;
      },
    },
  });

  if (!editor) return null;

  const ToolbarBtn = ({ onClick, isActive, children, title }: any) => (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`p-1.5 rounded-md transition-colors ${
        isActive ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100'
      }`}
    >
      {children}
    </button>
  );

  return (
    <div className={`border border-gray-300 rounded-lg overflow-hidden bg-white flex flex-col transition-shadow`}>
      {editable && (
        <div className="flex flex-wrap items-center gap-1 border-b border-gray-200 p-2 bg-gray-50/50">
          
          {/* Headings */}
          <ToolbarBtn onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} isActive={editor.isActive('heading', { level: 1 })} title="Heading 1">
            <Heading1 size={16} />
          </ToolbarBtn>
          <ToolbarBtn onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} isActive={editor.isActive('heading', { level: 2 })} title="Heading 2">
            <Heading2 size={16} />
          </ToolbarBtn>

          <div className="w-px h-4 bg-gray-300 mx-1" />

          {/* Text Styles */}
          <ToolbarBtn onClick={() => editor.chain().focus().toggleBold().run()} isActive={editor.isActive('bold')} title="Bold">
            <Bold size={16} />
          </ToolbarBtn>
          <ToolbarBtn onClick={() => editor.chain().focus().toggleItalic().run()} isActive={editor.isActive('italic')} title="Italic">
            <Italic size={16} />
          </ToolbarBtn>
          <ToolbarBtn onClick={() => editor.chain().focus().toggleUnderline().run()} isActive={editor.isActive('underline')} title="Underline">
            <UnderlineIcon size={16} />
          </ToolbarBtn>

          <div className="w-px h-4 bg-gray-300 mx-1" />

          {/* Alignment */}
          <ToolbarBtn onClick={() => editor.chain().focus().setTextAlign('left').run()} isActive={editor.isActive({ textAlign: 'left' })}>
            <AlignLeft size={16} />
          </ToolbarBtn>
          <ToolbarBtn onClick={() => editor.chain().focus().setTextAlign('center').run()} isActive={editor.isActive({ textAlign: 'center' })}>
            <AlignCenter size={16} />
          </ToolbarBtn>
          <ToolbarBtn onClick={() => editor.chain().focus().setTextAlign('right').run()} isActive={editor.isActive({ textAlign: 'right' })}>
            <AlignRight size={16} />
          </ToolbarBtn>

          <div className="w-px h-4 bg-gray-300 mx-1" />

          {/* Lists */}
          <ToolbarBtn onClick={() => editor.chain().focus().toggleBulletList().run()} isActive={editor.isActive('bulletList')} title="Bullet List">
            <List size={16} />
          </ToolbarBtn>
          <ToolbarBtn onClick={() => editor.chain().focus().toggleOrderedList().run()} isActive={editor.isActive('orderedList')} title="Ordered List">
            <ListOrdered size={16} />
          </ToolbarBtn>
          <ToolbarBtn onClick={() => editor.chain().focus().toggleTaskList().run()} isActive={editor.isActive('taskList')} title="Task List">
            <CheckSquare size={16} />
          </ToolbarBtn>

          <div className="w-px h-4 bg-gray-300 mx-1" />

          {/* Insert */}
          <ToolbarBtn
            onClick={() => {
              const url = window.prompt('URL');
              if (url) editor.chain().focus().setLink({ href: url }).run();
            }}
            isActive={editor.isActive('link')}
            title="Link"
          >
            <LinkIcon size={16} />
          </ToolbarBtn>
          
          <label className="cursor-pointer p-1.5 rounded-md text-gray-500 hover:bg-gray-100 flex items-center justify-center" title="Upload Image">
            <input
              type="file"
              className="hidden"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  uploadFile(file).then((url) => editor.chain().focus().setImage({ src: url }).run());
                }
              }}
            />
            <ImageIcon size={16} />
          </label>

          <ToolbarBtn
            onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
            title="Insert Table"
          >
            <TableIcon size={16} />
          </ToolbarBtn>

          {/* Color Picker */}
          <div className="flex items-center ml-1" title="Text Color">
            <input
              type="color"
              onInput={(event: any) => editor.chain().focus().setColor(event.target.value).run()}
              value={editor.getAttributes('textStyle').color || '#000000'}
              className="w-6 h-6 p-0 border-0 rounded cursor-pointer bg-transparent"
            />
          </div>

        </div>
      )}
      
      <div className={`p-4 min-h-[150px] prose prose-sm max-w-none focus:outline-none ${!editable ? 'pointer-events-none' : ''}`}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
};

export default RichTextEditor;