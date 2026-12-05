<script lang="ts">
  import type { Snippet } from 'svelte';
  import Portal from './Portal.svelte';
  import Icon from './Icon.svelte';

  interface Props {
    open: boolean;
    title?: string;
    size?: 'sm' | 'md' | 'lg';
    onclose?: () => void;
    children?: Snippet;
    footer?: Snippet;
  }

  let { open, title = '', size = 'md', onclose, children, footer }: Props = $props();

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && open) onclose?.();
  }

  // Блокируем прокрутку фона, пока окно открыто.
  $effect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  });
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
  <Portal>
    <div class="modal-layer">
      <button
        class="modal-layer__backdrop"
        type="button"
        aria-label="Закрыть окно"
        onclick={() => onclose?.()}
      ></button>

      <div class="modal modal--{size}" role="dialog" aria-modal="true" aria-label={title}>
        <header class="modal__head">
          <h2 class="modal__title">{title}</h2>
          <button class="modal__close" type="button" aria-label="Закрыть" onclick={() => onclose?.()}>
            <Icon name="x" size={18} />
          </button>
        </header>

        <div class="modal__body">
          {@render children?.()}
        </div>

        {#if footer}
          <footer class="modal__footer">
            {@render footer()}
          </footer>
        {/if}
      </div>
    </div>
  </Portal>
{/if}

<style lang="scss">
  .modal-layer {
    position: fixed;
    inset: 0;
    z-index: 100;
    display: grid;
    place-items: center;
    padding: $space-md;

    &__backdrop {
      position: absolute;
      inset: 0;
      border: 0;
      padding: 0;
      background: rgb(10 10 10 / 45%);
      cursor: pointer;
    }
  }

  .modal {
    position: relative;
    display: flex;
    flex-direction: column;
    width: min(560px, 100%);
    max-height: calc(100vh - 64px);
    background: $color-surface;
    border: 1px solid $color-border;
    border-radius: $radius-lg;
    box-shadow: $shadow-md;

    &--sm {
      width: min(420px, 100%);
    }

    &--lg {
      width: min(820px, 100%);
    }
  }

  .modal__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $space-md;
    padding: $space-lg;
    border-bottom: 1px solid $color-border;
  }

  .modal__title {
    font-size: 16px;
    font-weight: 650;
  }

  .modal__close {
    @include button-reset;
    @include flex-center;
    width: 32px;
    height: 32px;
    border-radius: $radius-sm;
    color: $color-text-muted;

    &:hover {
      background: $color-surface-muted;
      color: $color-text;
    }
  }

  .modal__body {
    padding: $space-lg;
    overflow-y: auto;
  }

  .modal__footer {
    display: flex;
    justify-content: flex-end;
    gap: $space-sm;
    padding: $space-md $space-lg;
    border-top: 1px solid $color-border;
  }
</style>
