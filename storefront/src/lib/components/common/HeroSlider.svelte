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
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  $effect(() => {
    if (index > slides.length - 1) index = 0;
  });

  // Автопрокрутка каждые 10 секунд; наведение мышью ставит на паузу.
  $effect(() => {
    if (paused || reducedMotion || slides.length < 2) return;
    const timer = window.setInterval(() => {
      index = (index + 1) % slides.length;
    }, 10_000);
    return () => window.clearInterval(timer);
  });

  function go(next: number): void {
    index = (next + slides.length) % slides.length;
  }
</script>

<section class="hero" aria-roledescription="карусель" aria-label="Баннеры">
  <div
    class="hero__viewport"
    onmouseenter={() => (paused = true)}
    onmouseleave={() => (paused = false)}
  >
    {#each slides as slide, slideIndex (slide.id)}
      <div
        class="hero__slide"
        class:is-active={slideIndex === index}
        aria-hidden={slideIndex !== index}
        inert={slideIndex !== index}
        style:color={slide.textColor}
      >
        {#if slide.imageUrl}
          <img class="hero__image" src={slide.imageUrl} alt={slide.imageAlt} />
        {:else}
          <div class="hero__placeholder" aria-hidden="true"></div>
        {/if}

        <div class="container hero__content">
          {#if slide.badgeText}
            <span
              class="hero__badge"
              style:color={slide.badgeTextColor}
              style:background={slide.badgeBackgroundColor === 'transparent' ? 'transparent' : slide.badgeBackgroundColor}
              style:border-color={slide.badgeBorderColor || 'transparent'}
            >
              {slide.badgeText}
            </span>
          {/if}
          <svelte:element this={slideIndex === 0 ? 'h1' : 'p'} class="hero__title">
            {slide.title}
          </svelte:element>
          {#if slide.subtitle}
            <p class="hero__subtitle">{slide.subtitle}</p>
          {/if}

          {#if slide.buttons.length > 0}
            <div class="hero__buttons">
              {#each slide.buttons as button (button.label + button.href)}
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
      </div>
    {/each}

    {#if slides.length > 1}
      <div class="hero__controls">
        <button class="hero__arrow" type="button" aria-label="Предыдущий слайд" onclick={() => go(index - 1)}>
          <Images name="arrow-left" size={14} />
        </button>
        <span class="hero__counter">{index + 1}</span>
        {#key index}
          <span class="hero__progress" aria-hidden="true">
            <span class="hero__progress-fill"></span>
          </span>
        {/key}
        <span class="hero__counter">{slides.length}</span>
        <button class="hero__arrow" type="button" aria-label="Следующий слайд" onclick={() => go(index + 1)}>
          <Images name="arrow-right" size={14} />
        </button>
      </div>
    {/if}
  </div>
</section>

<style lang="scss">
  .hero {
    padding: clamp(20px, 2.1vw, 30px) clamp(16px, 2.08vw, 30px) clamp(24px, 2.8vw, 40px);
    background: $color-bg;
  }

  .hero__viewport {
    position: relative;
    width: min(100%, 1380px);
    min-height: clamp(320px, 29.2vw, 421px);
    margin-inline: auto;
    overflow: hidden;
    border-radius: 12px;
    background: #12151c;
  }

  .hero__slide {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: flex-start;
    opacity: 0;
    pointer-events: none;
    transition: opacity 350ms ease;

    &.is-active {
      opacity: 1;
      pointer-events: auto;
    }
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
    gap: 0;
    padding-block: 26px 70px;
    padding-inline: clamp(0px, 1.4vw, 20px);
  }

  .hero__badge {
    display: inline-flex;
    align-items: center;
    height: 27px;
    padding: 0 10px;
    margin-bottom: clamp(24px, 3.9vw, 56px);
    border: 1px solid transparent;
    border-radius: $radius-sm;
    font-size: 14px;
    font-weight: 400;
    letter-spacing: 0.02em;
    text-transform: none;
  }

  .hero__title {
    max-width: 620px;
    margin-bottom: clamp(14px, 2.5vw, 36px);
    font-size: clamp(24px, 2.43vw, 35px);
    font-weight: 600;
    line-height: 1.1;
    letter-spacing: 0.01em;
    text-transform: uppercase;
  }

  .hero__subtitle {
    max-width: 460px;
    margin-bottom: clamp(24px, 3vw, 44px);
    font-size: clamp(13px, 1.1vw, 16px);
    opacity: 0.9;
  }

  .hero__buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }

  .hero__button {
    display: inline-flex;
    align-items: center;
    height: clamp(38px, 3.2vw, 48px);
    padding: 0 clamp(16px, 1.6vw, 22px);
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
    left: clamp(24px, 3vw, 44px);
    bottom: 30px;
    z-index: 3;
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .hero__arrow {
    @include button-reset;
    @include flex-center;
    width: 30px;
    height: 30px;
    border: 1px solid rgb(255 255 255 / 40%);
    border-radius: 50%;
    background: rgb(255 255 255 / 10%);
    color: $color-white;
    @include transition(background-color, border-color);

    &:hover {
      background: $color-primary;
      border-color: $color-primary;
    }
  }

  .hero__counter {
    min-width: 10px;
    color: $color-white;
    font-size: 14px;
    text-align: center;
  }

  .hero__progress {
    display: block;
    width: 64px;
    height: 2px;
    border-radius: $radius-pill;
    background: rgb(255 255 255 / 40%);
    overflow: hidden;
  }

  .hero__progress-fill {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: inherit;
    background: $color-white;
    transform: scaleX(0);
    transform-origin: left;
    animation: hero-progress 10s linear forwards;
  }

  .hero__viewport:hover .hero__progress-fill {
    animation-play-state: paused;
  }

  @keyframes hero-progress {
    to {
      transform: scaleX(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .hero__slide {
      transition: none;
    }

    .hero__progress-fill {
      animation: none;
      transform: scaleX(0);
    }
  }

  @include below(768px) {
    .hero__content {
      max-width: 100%;
    }

    .hero__controls {
      left: 16px;
      bottom: 16px;
      gap: 8px;
    }

    .hero__progress {
      width: 40px;
    }

    .hero__content {
      padding-block: 20px 64px;
    }
  }
</style>
