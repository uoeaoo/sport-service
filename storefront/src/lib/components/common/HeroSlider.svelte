<script lang="ts">
  import Images from '../images/Images.svelte';
  import type { BannerSlide } from '../../api/types';

  interface Props {
    banners: BannerSlide[];
  }

  let { banners }: Props = $props();

  const fallback: BannerSlide = {
    id: 'fallback',
    title: 'Спорт Сервис',
    subtitle: 'Электросамокаты, велосипеды и аксессуары для города и активного отдыха',
    imageUrl: '',
    imageAlt: '',
    textColor: '#FFFFFF',
    badgeText: 'Новая коллекция',
    badgeTextColor: '#FFFFFF',
    badgeBackgroundColor: '#2F6DB9',
    badgeBorderColor: '#FFFFFF',
    buttons: [{ label: 'Перейти в каталог', href: '/catalog', style: 'primary' }],
    isActive: true,
    sortOrder: 0,
  };

  let index = $state(0);
  let paused = $state(false);

  const slides = $derived(banners.length > 0 ? banners : [fallback]);
  const current = $derived(slides[Math.min(index, slides.length - 1)]);

  $effect(() => {
    if (index > slides.length - 1) index = 0;
  });

  // Автопрокрутка каждые 10 секунд; наведение мышью ставит на паузу.
  $effect(() => {
    if (paused || slides.length < 2) return;
    const timer = window.setInterval(() => {
      index = (index + 1) % slides.length;
    }, 10_000);
    return () => window.clearInterval(timer);
  });

  function go(next: number): void {
    index = (next + slides.length) % slides.length;
  }
</script>

<section
  class="hero"
  aria-roledescription="карусель"
  aria-label="Баннеры"
  onmouseenter={() => (paused = true)}
  onmouseleave={() => (paused = false)}
>
  <div class="hero__slide" style:color={current.textColor}>
    {#if current.imageUrl}
      <img class="hero__image" src={current.imageUrl} alt={current.imageAlt} />
    {:else}
      <div class="hero__placeholder" aria-hidden="true"></div>
    {/if}

    <div class="container hero__content">
      {#if current.badgeText}
        <span
          class="hero__badge"
          style:color={current.badgeTextColor}
          style:background={current.badgeBackgroundColor}
          style:border-color={current.badgeBorderColor || 'transparent'}
        >
          {current.badgeText}
        </span>
      {/if}
      <h1 class="hero__title">{current.title}</h1>
      {#if current.subtitle}
        <p class="hero__subtitle">{current.subtitle}</p>
      {/if}

      {#if current.buttons.length > 0}
        <div class="hero__buttons">
          {#each current.buttons as button (button.label + button.href)}
            <a
              class="hero__button"
              class:hero__button--primary={button.style === 'primary'}
              class:hero__button--secondary={button.style === 'secondary'}
              class:hero__button--outline={button.style === 'outline'}
              href={button.href}
            >
              {button.label}
            </a>
          {/each}
        </div>
      {/if}
    </div>

    {#if slides.length > 1}
      <div class="hero__controls">
        <button class="hero__arrow" type="button" aria-label="Предыдущий слайд" onclick={() => go(index - 1)}>
          <Images name="arrow-left" size={20} />
        </button>
        <div class="hero__dots">
          {#each slides as slide, dotIndex (slide.id)}
            <button
              class="hero__dot"
              class:is-active={dotIndex === index}
              type="button"
              aria-label={`Слайд ${dotIndex + 1}`}
              aria-current={dotIndex === index}
              onclick={() => go(dotIndex)}
            ></button>
          {/each}
        </div>
        <button class="hero__arrow" type="button" aria-label="Следующий слайд" onclick={() => go(index + 1)}>
          <Images name="arrow-right" size={20} />
        </button>
      </div>
    {/if}
  </div>
</section>

<style lang="scss">
  .hero {
    background: $color-bg-soft;
  }

  .hero__slide {
    position: relative;
    display: flex;
    align-items: center;
    min-height: clamp(240px, 29.2vw, 421px);
    overflow: hidden;
    background: #12151c;
  }

  .hero__image {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .hero__placeholder {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(120% 140% at 75% 10%, rgb(47 109 185 / 65%) 0%, transparent 55%),
      linear-gradient(120deg, #171b23 0%, #223d6b 55%, #2f6db9 100%);
  }

  .hero__slide::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, rgb(10 14 22 / 72%) 0%, rgb(10 14 22 / 18%) 60%, transparent 100%);
    pointer-events: none;
  }

  .hero__content {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
    padding-block: clamp(20px, 2.2vw, 34px) 24px;
    padding-inline: clamp(0px, 1.4vw, 20px);
  }

  .hero__badge {
    display: inline-flex;
    align-items: center;
    height: 27px;
    padding: 0 12px;
    border: 1px solid transparent;
    border-radius: $radius-sm;
    font-size: 14px;
    font-weight: 400;
    letter-spacing: 0.02em;
    text-transform: none;
  }

  .hero__title {
    max-width: 620px;
    font-size: clamp(24px, 2.43vw, 35px);
    font-weight: 600;
    line-height: 1.1;
    letter-spacing: 0.01em;
    text-transform: uppercase;
  }

  .hero__subtitle {
    max-width: 460px;
    font-size: clamp(13px, 1.1vw, 16px);
    opacity: 0.9;
  }

  .hero__buttons {
    display: flex;
    flex-wrap: wrap;
    gap: $space-sm;
    margin-top: $space-sm;
  }

  .hero__button {
    display: inline-flex;
    align-items: center;
    height: 37px;
    padding: 0 18px;
    border: 1px solid transparent;
    border-radius: $radius-sm;
    font-weight: 500;
    @include transition(background-color, color, border-color);

  }

  .hero__button--primary {
    background: $color-primary;
    color: $color-white;

    &:hover {
      background: $color-primary-dark;
    }
  }

  .hero__button--secondary {
    background: $color-salmon;
    color: $color-white;

    &:hover {
      background: #e15a51;
    }
  }

  .hero__button--outline {
    border-color: currentcolor;
    color: inherit;

    &:hover {
      background: $color-white;
      color: $color-text;
    }
  }

  .hero__controls {
    position: absolute;
    right: max(24px, calc((100vw - 1440px) / 2));
    bottom: $space-lg;
    z-index: 3;
    display: flex;
    align-items: center;
    gap: $space-md;
  }

  .hero__arrow {
    @include button-reset;
    @include flex-center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: rgb(255 255 255 / 16%);
    color: $color-white;
    @include transition(background-color);

    &:hover {
      background: $color-primary;
    }
  }

  .hero__dots {
    display: flex;
    gap: 8px;
  }

  .hero__dot {
    @include button-reset;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: rgb(255 255 255 / 45%);
    @include transition(background-color, width);

    &.is-active {
      width: 24px;
      border-radius: $radius-pill;
      background: $color-white;
    }
  }

  @include below(768px) {
    .hero__content {
      max-width: 100%;
    }

    .hero__controls {
      right: 16px;
      bottom: 16px;
    }

    .hero__button {
      height: 42px;
      padding: 0 18px;
      font-size: 13px;
    }
  }
</style>
