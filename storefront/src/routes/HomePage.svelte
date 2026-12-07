<script lang="ts">
  import { onMount } from 'svelte';
  import HeroSlider from '../lib/components/common/HeroSlider.svelte';
  import FeaturesStrip from '../lib/components/common/FeaturesStrip.svelte';
  import ProductsSection from '../lib/components/common/ProductsSection.svelte';
  import MarqueeSection from '../lib/components/common/MarqueeSection.svelte';
  import GuaranteesSection from '../lib/components/common/GuaranteesSection.svelte';
  import FaqSection from '../lib/components/common/FaqSection.svelte';
  import FaqSkeleton from '../lib/components/common/FaqSkeleton.svelte';
  import { siteService } from '../lib/services/site.service';
  import { catalogService } from '../lib/services/catalog.service';
  import type { BannerSlide, CategoryNode, FaqItem } from '../lib/api/types';

  let banners = $state<BannerSlide[]>([]);
  let categories = $state<CategoryNode[]>([]);
  let faq = $state<FaqItem[]>([]);
  let ready = $state(false);

  onMount(async () => {
    document.title = 'Спорт Сервис — электросамокаты, велосипеды и аксессуары';

    const [bannersResult, categoriesResult, faqResult] = await Promise.allSettled([
      siteService.banners(),
      catalogService.categories(),
      siteService.faq(),
    ]);

    if (bannersResult.status === 'fulfilled') banners = bannersResult.value;
    if (categoriesResult.status === 'fulfilled') categories = categoriesResult.value;
    if (faqResult.status === 'fulfilled') faq = faqResult.value;

    ready = true;
  });
</script>

<main>
  <HeroSlider {banners} />
  <FeaturesStrip />
  <ProductsSection {categories} {ready} />
  <MarqueeSection />
  <GuaranteesSection />
  {#if ready}
    <FaqSection items={faq} />
  {:else}
    <FaqSkeleton />
  {/if}
</main>
