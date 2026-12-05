<script lang="ts">
  import { portal } from 'svelte-portal';
  import type { Snippet } from 'svelte';

  interface Props {
    /** CSS-селектор или DOM-элемент, куда рендерим содержимое. */
    target?: string | HTMLElement;
    children?: Snippet;
  }

  let { target = 'body', children }: Props = $props();
</script>

<div use:portal={target}>
  {@render children?.()}
</div>
