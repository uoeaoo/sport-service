<script lang="ts">
  import placeholder from '../../../assets/marquee-placeholder.jpg';

  const images = Array.from({ length: 6 }, () => placeholder);
  const rows = [
    { id: 'row-1', items: images, reverse: false },
    { id: 'row-2', items: [...images].reverse(), reverse: true },
  ];
</script>

<section class="marquee">
  <div class="container">
    <h2 class="marquee__title">Лайф инжоер хз</h2>
  </div>

  <div class="marquee__rows">
    {#each rows as row (row.id)}
      <div class="marquee__row" class:marquee__row--reverse={row.reverse}>
        <div class="marquee__track">
          {#each [...row.items, ...row.items] as image, index (index)}
            <img class="marquee__image" src={image} alt="" loading="lazy" />
          {/each}
        </div>
      </div>
    {/each}
  </div>
</section>

<style lang="scss">
  .marquee {
    padding-block: clamp(32px, 5vw, 64px);
    overflow: hidden;
    background: $color-white;
  }

  .marquee__title {
    margin-bottom: $space-lg;
    font-size: clamp(22px, 2.4vw, 32px);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }

  .marquee__rows {
    display: flex;
    flex-direction: column;
    gap: 14px;
    mask-image: linear-gradient(90deg, transparent 0, #000 6%, #000 94%, transparent 100%);
    -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 6%, #000 94%, transparent 100%);
  }

  .marquee__row {
    overflow: hidden;
  }

  .marquee__track {
    display: flex;
    gap: 14px;
    width: max-content;
    animation: marquee-left 48s linear infinite;

    .marquee__row--reverse & {
      animation-direction: reverse;
      animation-duration: 56s;
    }
  }

  .marquee__row:hover .marquee__track {
    animation-play-state: paused;
  }

  .marquee__image {
    width: auto;
    height: clamp(144px, 15.6vw, 264px);
    border-radius: $radius-md;
    object-fit: cover;
    flex-shrink: 0;
  }

  @keyframes marquee-left {
    to {
      transform: translateX(-50%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .marquee__track {
      animation: none;
    }
  }
</style>
