<script lang="ts">
  import Images from '../images/Images.svelte';

  const main = [
    {
      icon: 'shield',
      title: 'Гарантия и ремонт',
      text: 'Официальная гарантия производителя и собственная сервисная зона.',
    },
    {
      icon: 'truck',
      title: 'Быстрая доставка',
      text: 'Доставим по Санкт-Петербургу в день заказа, по России — транспортными компаниями.',
    },
    {
      icon: 'award',
      title: 'Бонусная программа',
      text: 'Начисляем бонусы за каждую покупку и даём скидку по карте лояльности.',
    },
  ];

  const extra = [
    {
      icon: 'refresh',
      title: 'Обменяем и вернём',
      text: ' 14 дней на возврат товара надлежащего качества.',
    },
    {
      icon: 'card',
      title: 'Рассрочка без переплат',
      text: 'Оформление за пару минут прямо в магазине или онлайн.',
    },
    {
      icon: 'pin',
      title: 'Пункты выдачи',
      text: 'Самовывоз из магазина и сеть пунктов выдачи по России.',
    },
  ];
</script>

<section class="guarantees">
  <div class="container">
    <h2 class="guarantees__title">Почему нам доверяют</h2>

    <div class="guarantees__grid">
      {#each main as item (item.title)}
        <article class="guarantee">
          <span class="guarantee__icon"><Images name={item.icon} size={26} /></span>
          <h3 class="guarantee__title">{item.title}</h3>
          <p class="guarantee__text">{item.text}</p>
        </article>
      {/each}
    </div>

    <div class="guarantees__grid guarantees__grid--compact">
      {#each extra as item (item.title)}
        <article class="guarantee guarantee--compact">
          <span class="guarantee__icon"><Images name={item.icon} size={22} /></span>
          <h3 class="guarantee__title">{item.title}</h3>
          <p class="guarantee__text">{item.text}</p>
        </article>
      {/each}
    </div>
  </div>
</section>

<style lang="scss">
  .guarantees {
    padding-block: clamp(32px, 5vw, 72px);
    background: $color-bg-soft;
  }

  .guarantees__title {
    margin-bottom: $space-lg;
    font-size: clamp(22px, 2.4vw, 32px);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }

  .guarantees__grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: $space-md;
  }

  .guarantees__grid--compact {
    margin-top: $space-md;
  }

  .guarantee {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: $space-lg;
    border-radius: $radius-md;
    background: $color-white;
  }

  .guarantee--compact {
    background: transparent;
    border: 1px dashed $color-border;
  }

  .guarantee__icon {
    @include flex-center;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: $color-primary-soft;
    color: $color-primary;
  }

  .guarantee__title {
    font-size: 16px;
    font-weight: 600;
  }

  .guarantee__text {
    color: $color-muted;
    font-size: 13px;
    line-height: 1.5;
  }

  @include below(1024px) {
    .guarantees__grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @include below(600px) {
    .guarantees__grid {
      grid-template-columns: 1fr;
    }
  }
</style>
