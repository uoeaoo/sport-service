<script lang="ts">
  import Accordion from '../base/Accordion.svelte';
  import type { FaqItem } from '../../api/types';

  interface Props {
    items: FaqItem[];
  }

  let { items }: Props = $props();
</script>

{#if items.length > 0}
  <section class="faq">
    <div class="container faq__inner">
      <h2 class="faq__title">Отвечаем на вопросы покупателей</h2>
      <div class="faq__list">
        <Accordion items={items.map((item) => ({ id: item.id, question: item.question, answer: item.answer }))} />
      </div>
    </div>
  </section>
{/if}

<style lang="scss">
  .faq {
    padding-block: clamp(32px, 5vw, 72px);
  }

  .faq__inner {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .faq__title {
    max-width: 640px;
    margin-bottom: $space-xl;
    font-size: clamp(22px, 2.4vw, 32px);
    font-weight: 600;
    line-height: 1.2;
    text-align: center;
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }

  .faq__list {
    width: min(100%, 900px);
  }
</style>
