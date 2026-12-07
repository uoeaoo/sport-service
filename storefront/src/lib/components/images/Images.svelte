<script lang="ts">
  const files = import.meta.glob('./*.svg', {
    query: '?raw',
    import: 'default',
    eager: true,
  }) as Record<string, string>;

  const icons: Record<string, string> = {};
  for (const [path, raw] of Object.entries(files)) {
    icons[path.replace('./', '').replace('.svg', '')] = raw;
  }

  interface Props {
    name: string;
    size?: number;
    label?: string;
  }

  let { name, size = 20, label }: Props = $props();
</script>

<span
  class="images"
  style:width={`${size}px`}
  style:height={`${size}px`}
  role={label ? 'img' : undefined}
  aria-label={label}
  aria-hidden={label ? undefined : 'true'}
>
  {@html icons[name] ?? ''}
</span>

<style lang="scss">
  .images {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    :global(svg) {
      display: block;
      width: 100%;
      height: 100%;
    }
  }
</style>
