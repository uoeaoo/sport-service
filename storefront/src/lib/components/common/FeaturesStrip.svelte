<script lang="ts">
  import Icon from '../base/Icon.svelte';

  const items = [
    { icon: 'shield', title: 'Гарантия и ремонт', text: 'Официальная гарантия и собственный сервисный центр' },
    { icon: 'card', title: 'Рассрочка', text: 'Удобная рассрочка без переплат на 6 и 12 месяцев' },
    { icon: 'award', title: 'Бонусы', text: 'Копите бонусы за покупки и оплачивайте ими до 30%' },
  ];

  const rating = 4.5;
</script>

<section class="features">
  <div class="container features__inner">
    <div class="features__list">
      {#each items as item (item.title)}
        <div class="feature">
          <span class="feature__icon"><Icon name={item.icon} size={22} /></span>
          <span class="feature__text">
            <span class="feature__title">{item.title}</span>
            <span class="feature__subtitle">{item.text}</span>
          </span>
        </div>
      {/each}
    </div>

    <div class="rating" aria-label={`Рейтинг ${rating} из 5`}>
      <span class="rating__mark">Я</span>
      <span class="rating__value">{rating.toFixed(1)}</span>
    </div>
  </div>
</section>

<style lang="scss">
  .features {
    border-bottom: 1px solid $color-border;
  }

  .features__inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $space-lg;
    padding-block: $space-lg;
  }

  .features__list {
    display: flex;
    flex-wrap: wrap;
    gap: clamp(20px, 4vw, 64px);
  }

  .feature {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    max-width: 240px;
  }

  .feature__icon {
    @include flex-center;
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    border-radius: 50%;
    background: $color-bg-soft;
    color: $color-primary;
  }

  .feature__text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .feature__title {
    font-weight: 600;
    font-size: 14px;
  }

  .feature__subtitle {
    color: $color-muted;
    font-size: 12px;
    line-height: 1.4;
  }

  .rating {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 14px;
    border: 1px solid $color-border;
    border-radius: $radius-sm;
  }

  .rating__mark {
    @include flex-center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: $color-red;
    color: $color-white;
    font-size: 13px;
    font-weight: 700;
  }

  .rating__value {
    font-size: 18px;
    font-weight: 600;
  }

  @include below(1024px) {
    .features__inner {
      flex-direction: column;
      align-items: flex-start;
    }
  }

  @include below(600px) {
    .features__list {
      flex-direction: column;
    }

    .feature {
      max-width: 100%;
    }
  }
</style>
