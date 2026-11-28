'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import LinkExtension from '@tiptap/extension-link'
import { Bold, Italic, Heading1, Heading2, Link, Unlink } from 'lucide-react'
import { useEffect, useCallback, useState } from 'react'

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  rows?: number
  dir?: 'rtl' | 'ltr'
  ariaLabel?: string
}

function toEditorHtml(value: string) {
  if (!value) return '<p></p>'
  if (/<(?:[a-z][\w:-]*[\s/>]|!--)/i.test(value)) {
    if (typeof document === 'undefined') return ''
    const template = document.createElement('template')
    template.innerHTML = value
    template.content.querySelectorAll('script, style, template, iframe, object, noscript, link, img, video, audio, svg, math')
      .forEach((element) => element.remove())
    return template.innerHTML
  }
  const escaped = value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return escaped.split(/\r?\n/).map((line) => `<p>${line}</p>`).join('')
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = '',
  rows = 6,
  dir = 'rtl',
  ariaLabel,
}: RichTextEditorProps) {
  const [linkUrl, setLinkUrl] = useState('')
  const [showLinkInput, setShowLinkInput] = useState(false)

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        link: false,
        heading: {
          levels: [1, 2, 3, 4, 5, 6],
        },
      }),
      LinkExtension.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
          target: '_blank',
          class: 'text-blue-600 underline',
        },
      }),
    ],
    content: toEditorHtml(value),
    editorProps: {
      attributes: {
        dir,
        role: 'textbox',
        'aria-multiline': 'true',
        ...(ariaLabel && { 'aria-label': ariaLabel }),
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.isEmpty ? '' : editor.getHTML())
    },
  })

  // Sync external value changes (e.g., form reset)
  useEffect(() => {
    if (!editor) return
    const content = toEditorHtml(value)
    if (editor.getHTML() !== content && !editor.isFocused) {
      editor.commands.setContent(content, { emitUpdate: false })
    }
  }, [value, editor])

  const setLink = useCallback(() => {
    if (!editor) return
    if (linkUrl) {
      editor
        .chain()
        .focus()
        .extendMarkRange('link')
        .setLink({ href: linkUrl })
        .run()
      setShowLinkInput(false)
      setLinkUrl('')
    }
  }, [editor, linkUrl])

  const removeLink = useCallback(() => {
    if (!editor) return
    editor.chain().focus().extendMarkRange('link').unsetLink().run()
  }, [editor])

  const toolbarBtnClass = (active: boolean) =>
    `p-1.5 rounded transition-colors ${active ? 'bg-slate-300' : 'hover:bg-slate-200'}`

  return (
    <div
      className="rounded-lg overflow-hidden text-start"
      style={{ border: '1px solid #E2E4E9' }}
      dir={dir}
    >
      {/* Toolbar */}
      <div
        className="flex items-center gap-1 px-3 py-2 border-b"
        style={{ borderColor: '#E2E4E9', backgroundColor: '#F9FAFB' }}
      >
        {/* Link controls */}
        {showLinkInput && editor ? (
          <div className="flex items-center gap-1">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  setLink()
                }
                if (e.key === 'Escape') {
                  setShowLinkInput(false)
                  setLinkUrl('')
                }
              }}
              placeholder="https://..."
              dir="ltr"
              className="h-7 w-40 px-2 text-[11px] rounded border text-left focus:outline-none focus:ring-1 focus:ring-blue-400"
              style={{ borderColor: '#E2E4E9' }}
              autoFocus
            />
            <button
              type="button"
              onClick={setLink}
              className="p-1 rounded hover:bg-green-100 transition-colors"
              title="Apply link"
            >
              <span className="text-[11px] font-bold text-green-600">OK</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowLinkInput(false)
                setLinkUrl('')
              }}
              className="p-1 rounded hover:bg-red-100 transition-colors"
              title="Cancel"
            >
              <span className="text-[11px] font-bold text-red-500">X</span>
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setShowLinkInput(true)}
              className={toolbarBtnClass(editor?.isActive('link') ?? false)}
              title="Link"
            >
              <Link className="h-4 w-4" style={{ color: '#374151' }} />
            </button>
            {editor?.isActive('link') && (
              <button
                type="button"
                onClick={removeLink}
                className="p-1.5 rounded hover:bg-red-100 transition-colors"
                title="Remove link"
              >
                <Unlink className="h-4 w-4" style={{ color: '#EF4444' }} />
              </button>
            )}
          </>
        )}

        <div className="w-px h-5 mx-1" style={{ backgroundColor: '#E2E4E9' }} />

        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
          className={toolbarBtnClass(editor?.isActive('heading', { level: 2 }) ?? false)}
          title="Heading 2"
        >
          <Heading2 className="h-4 w-4" style={{ color: '#374151' }} />
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
          className={toolbarBtnClass(editor?.isActive('heading', { level: 1 }) ?? false)}
          title="Heading 1"
        >
          <Heading1 className="h-4 w-4" style={{ color: '#374151' }} />
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          className={toolbarBtnClass(editor?.isActive('italic') ?? false)}
          title="Italic"
        >
          <Italic className="h-4 w-4" style={{ color: '#374151' }} />
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleBold().run()}
          className={toolbarBtnClass(editor?.isActive('bold') ?? false)}
          title="Bold"
        >
          <Bold className="h-4 w-4" style={{ color: '#374151' }} />
        </button>
      </div>

      {/* Editor Content */}
      <div
        className="relative"
        style={{
          minHeight: `${rows * 24}px`,
          backgroundColor: '#FFFFFF',
        }}
      >
        {placeholder && !value && (
          <span aria-hidden className="pointer-events-none absolute start-3 top-2.5 text-slate-400">{placeholder}</span>
        )}
        {editor && <EditorContent editor={editor} className="rich-editor-content" style={{ minHeight: 'inherit' }} />}
      </div>
    </div>
  )
}
