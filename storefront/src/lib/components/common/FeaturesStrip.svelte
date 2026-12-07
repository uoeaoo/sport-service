<script lang="ts">
  import Images from '../images/Images.svelte';

  const items = [
    { icon: 'shield', title: 'Гарантия и ремонт', text: 'Официальная гарантия и собственный сервисный центр' },
    { icon: 'card', title: 'Рассрочка', text: 'Удобная рассрочка без переплат на 6 и 12 месяцев' },
    { icon: 'award', title: 'Бонусы', text: 'Копите бонусы за покупки и оплачивайте ими до 30%' },
  ];
</script>

<section class="features">
  <div class="container features__inner">
    <div class="features__list">
      {#each items as item (item.title)}
        <div class="feature">
          <span class="feature__icon"><Images name={item.icon} size={22} /></span>
          <span class="feature__text">
            <span class="feature__title">{item.title}</span>
            <span class="feature__subtitle">{item.text}</span>
          </span>
        </div>
      {/each}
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
