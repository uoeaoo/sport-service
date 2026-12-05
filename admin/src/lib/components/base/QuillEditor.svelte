<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import type Quill from 'quill';

  type ToolbarPreset = 'minimal' | 'simple' | 'full';

  interface Props {
    value?: string;
    placeholder?: string;
    readonly?: boolean;
    minHeight?: number;
    /** Пресет панели инструментов или свой массив для Quill. */
    toolbar?: ToolbarPreset | unknown[];
    onchange?: (html: string) => void;
  }

  let {
    value = $bindable(''),
    placeholder = 'Введите текст…',
    readonly = false,
    minHeight = 240,
    toolbar = 'simple',
    onchange,
  }: Props = $props();

  const TOOLBARS: Record<ToolbarPreset, unknown[]> = {
    minimal: [['bold', 'italic'], ['link'], ['clean']],
    simple: [
      ['bold', 'italic', 'underline', 'strike'],
      [{ header: [1, 2, 3, false] }],
      [{ list: 'ordered' }, { list: 'bullet' }],
      ['blockquote', 'link'],
      ['clean'],
    ],
    full: [
      [{ header: [1, 2, 3, 4, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ color: [] }, { background: [] }],
      [{ list: 'ordered' }, { list: 'bullet' }],
      [{ indent: '-1' }, { indent: '+1' }],
      [{ align: [] }],
      ['blockquote', 'code-block', 'link', 'image'],
      ['clean'],
    ],
  };

  let container: HTMLDivElement;
  let quill: Quill | null = null;

  // Quill и его стили грузим лениво: редактор нужен только на страницах контента.
  onMount(() => {
    let instance: Quill | null = null;
    let destroyed = false;

    void (async () => {
      const [{ default: QuillCtor }] = await Promise.all([
        import('quill'),
        import('quill/dist/quill.snow.css'),
      ]);
      if (destroyed) return;

      const editor = new QuillCtor(container, {
        theme: 'snow',
        placeholder,
        readOnly: readonly,
        modules: {
          toolbar: typeof toolbar === 'string' ? TOOLBARS[toolbar] : toolbar,
        },
      });

      // dangerouslyPasteHTML нужен, чтобы загрузить готовый HTML в редактор;
      // безопасность обеспечивает санитайзер на бэкенде.
      if (value) editor.clipboard.dangerouslyPasteHTML(value);

      editor.on('text-change', () => {
        value = editor.root.innerHTML;
        onchange?.(value);
      });

      instance = editor;
      quill = editor;
    })();

    return () => {
      destroyed = true;
      instance = null;
      quill = null;
    };
  });
</script>

<div class="editor" style:--editor-min-height="{minHeight}px">
  <div bind:this={container}></div>
</div>

<style lang="scss">
  .editor {
    :global(.ql-toolbar) {
      border-color: $color-border;
      border-radius: $radius-md $radius-md 0 0;
      background: $color-surface;
    }

    :global(.ql-container) {
      min-height: var(--editor-min-height);
      border-color: $color-border;
      border-radius: 0 0 $radius-md $radius-md;
      font-family: $font-sans;
      font-size: 14px;
    }

    :global(.ql-editor) {
      min-height: var(--editor-min-height);
    }

    :global(.ql-editor.ql-blank::before) {
      color: #a3a3a3;
      font-style: normal;
    }
  }
</style>
