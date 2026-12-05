<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from '../base/Icon.svelte';

  interface Props {
    title: string;
    description?: string;
    icon?: string;
    action?: Snippet;
  }

  let { title, description = '', icon = 'box', action }: Props = $props();
</script>

<div class="empty">
  <span class="empty__icon"><Icon name={icon} size={22} /></span>
  <h2 class="empty__title">{title}</h2>
  {#if description}
    <p class="empty__text">{description}</p>
  {/if}
  {#if action}
    <div class="empty__action">{@render action()}</div>
  {/if}
</div>

<style lang="scss">
  .empty {
    @include flex-center;
    flex-direction: column;
    gap: $space-sm;
    min-height: 55vh;
    padding: $space-xl;
    text-align: center;
  }

  .empty__icon {
    @include flex-center;
    width: 44px;
    height: 44px;
    margin-bottom: $space-sm;
    border-radius: $radius-md;
    background: $color-brand;
    color: $color-text-inverse;
  }

  .empty__title {
    font-size: 20px;
    font-weight: 650;
  }

  .empty__text {
    max-width: 420px;
    color: $color-text-muted;
  }

  .empty__action {
    margin-top: $space-md;
  }
</style>
