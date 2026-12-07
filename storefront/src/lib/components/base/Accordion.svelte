<script lang="ts">
  import Images from '../images/Images.svelte';

  interface AccordionItem {
    id: string;
    question: string;
    answer: string;
  }

  interface Props {
    items: AccordionItem[];
  }

  let { items }: Props = $props();
  let openId = $state<string | null>(items[0]?.id ?? null);

  function toggle(id: string): void {
    openId = openId === id ? null : id;
  }
</script>

<div class="accordion">
  {#each items as item (item.id)}
    <div class="accordion__item" class:is-open={openId === item.id}>
      <button
        class="accordion__question"
        type="button"
        aria-expanded={openId === item.id}
        onclick={() => toggle(item.id)}
      >
        <span>{item.question}</span>
        <span class="accordion__icon">
          <Images name={openId === item.id ? 'minus' : 'plus'} size={18} />
        </span>
      </button>
      <div class="accordion__answer">
        <div class="accordion__answer-inner">
          <p>{item.answer}</p>
        </div>
      </div>
    </div>
  {/each}
</div>

<style lang="scss">
  .accordion {
    display: flex;
    flex-direction: column;
  }

  .accordion__item {
    border-bottom: 1px solid $color-border;
  }

  .accordion__question {
    @include button-reset;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $space-md;
    width: 100%;
    padding: 18px 0;
    text-align: left;
    font-size: 15px;
    font-weight: 500;
    @include transition(color);

    &:hover {
      color: $color-primary;
    }
  }

  .accordion__icon {
    @include flex-center;
    width: 28px;
    height: 28px;
    flex-shrink: 0;
    border: 1px solid $color-border;
    border-radius: 50%;
    color: $color-muted;
  }

  .accordion__answer {
    display: grid;
    grid-template-rows: 0fr;
    @include transition(grid-template-rows);

    .is-open & {
      grid-template-rows: 1fr;
    }
  }

  .accordion__answer-inner {
    overflow: hidden;
    color: $color-muted;
    font-size: 14px;
    line-height: 1.6;

    p {
      padding-bottom: 18px;
      white-space: pre-line;
    }
  }
</style>
