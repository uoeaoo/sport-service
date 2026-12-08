<script lang="ts">
  import { onMount } from 'svelte';

  onMount(() => {
    document.title = 'О магазине — Спорт Сервис';
  });

  let openFaq = $state(0);

  const stats = [
    { label: 'Работаем с', value: '2011' },
    { label: 'Сотрудников в команде', value: '35' },
    { label: 'Клиентов по России', value: '2 000+' },
  ];

  const bullets = [
    'Цены от официального поставщика',
    'Бесплатный тест-драйв перед покупкой',
    'Фирменная гарантия 1 год',
    'Ремонт и обслуживание в собственном сервисном центре',
    'Более 1 000 запчастей и аксессуаров в наличии',
  ];

  const faq = [
    {
      question: 'Есть ли гарантия, что придёт именно то, что было заказано?',
      answer:
        'Да. Перед отправкой проверяем комплектацию и внешний вид товара. Если что-то не совпало — заменим или вернём деньги.',
    },
    {
      question: 'У меня в городе техника дешевле. Почему у вас?',
      answer:
        'Мы работаем напрямую с поставщиками и держим цены на уровне или ниже рынка. Дополнительно действуют акции и скидки при предзаказе.',
    },
    {
      question: 'Как проходит сервисное обслуживание в моём городе?',
      answer:
        'Диагностика и ремонт — в собственном сервисном центре. Для регионов организуем отправку транспортной компанией и помогаем с логистикой.',
    },
    {
      question: 'Где находятся пункты самовывоза?',
      answer:
        'В Санкт-Петербурге и Москве. Актуальные адреса и график работы указаны на странице «Контакты».',
    },
  ];
</script>

<main class="about">
  <div class="container">
    <section class="hero">
      <div class="hero__overlay"></div>
      <div class="hero__content">
        <h1>О магазине</h1>
        <div class="stats">
          {#each stats as item (item.label)}
            <div class="stat">
              <span class="stat__label">{item.label}</span>
              <span class="stat__value">{item.value}</span>
            </div>
          {/each}
        </div>
      </div>
    </section>

    <section class="story">
      <div class="story__text">
        <h2>С 2011 года</h2>
        <h3>Наша цель</h3>
        <p>
          Предоставить полный ассортимент современной продукции для города и активного
          отдыха, которая улучшает и упрощает жизнь. Стремимся подарить комфорт и эмоции,
          поэтому помогаем с выбором и внимательно относимся к сервисному обслуживанию.
        </p>
        <p>Специализируемся на технике для города и активного отдыха, поэтому вы получаете:</p>
        <ul class="bullets">
          {#each bullets as bullet (bullet)}
            <li><span class="bullet-check">✓</span>{bullet}</li>
          {/each}
        </ul>
      </div>

      <div class="certificate">
        <div class="certificate__inner">
          <span class="certificate__brand">CERTIFICATE</span>
          <span class="certificate__sub">OF APPRECIATION</span>
          <span class="certificate__text">This certificate is proudly presented to</span>
          <span class="certificate__name">Спорт Сервис</span>
          <span class="certificate__line"></span>
          <div class="certificate__footer">
            <span>DATE</span>
            <span>SIGNATURE</span>
          </div>
        </div>
        <div class="certificate__nav">
          <button type="button" aria-label="Предыдущий сертификат">‹</button>
          <button type="button" aria-label="Следующий сертификат">›</button>
        </div>
      </div>
    </section>

    <section class="wholesale">
      <h2>Предлагаем самые выгодные цены<br />и оптовую закупку</h2>
      <p>и заботимся об удобстве покупателей</p>
    </section>

    <section class="faq">
      <h2>Отвечаем на вопросы покупателей</h2>
      <div class="faq__list">
        {#each faq as item, index (item.question)}
          <div class="faq__item" class:is-open={openFaq === index}>
            <button class="faq__question" type="button" onclick={() => (openFaq = openFaq === index ? -1 : index)}>
              <span>{item.question}</span>
              <span class="faq__icon">{openFaq === index ? '−' : '+'}</span>
            </button>
            {#if openFaq === index}
              <p class="faq__answer">{item.answer}</p>
            {/if}
          </div>
        {/each}
      </div>
    </section>
  </div>
</main>

<style lang="scss">
  .about { padding-bottom: $space-2xl; }
  .hero {
    position: relative; display: flex; align-items: flex-end; min-height: clamp(260px, 27vw, 390px);
    margin-top: clamp(16px, 2vw, 30px); padding: clamp(24px, 3vw, 48px); overflow: hidden; border-radius: 12px;
    background: linear-gradient(110deg, #5c63d8 0%, #3d63c9 46%, #2f6db9 100%);
  }
  .hero::before {
    content: ''; position: absolute; inset: 0;
    background-image: radial-gradient(circle at 18% 24%, rgb(255 255 255 / 14%) 0 1px, transparent 1px), radial-gradient(circle at 72% 46%, rgb(255 255 255 / 10%) 0 1px, transparent 1px);
    background-size: 56px 56px, 84px 84px;
  }
  .hero__overlay { position: absolute; inset: 0; background: linear-gradient(90deg, rgb(40 44 120 / 45%) 0%, rgb(40 44 120 / 12%) 60%, transparent 100%); }
  .hero__content { position: relative; display: flex; flex-direction: column; gap: clamp(30px, 5vw, 70px); width: 100%; color: #fff; }
  .hero h1 { font-size: clamp(28px, 3.2vw, 42px); font-weight: 600; text-transform: uppercase; }
  .stats { display: flex; flex-wrap: wrap; gap: clamp(28px, 6vw, 90px); }
  .stat { display: flex; flex-direction: column; gap: 6px; }
  .stat__label { color: rgb(255 255 255 / 72%); font-size: 12px; }
  .stat__value { font-size: clamp(24px, 2.4vw, 34px); font-weight: 600; }
  .story { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 0.9fr); gap: clamp(28px, 5vw, 80px); align-items: start; padding: clamp(40px, 6vw, 90px) 0; }
  .story__text { display: flex; flex-direction: column; gap: $space-md; max-width: 640px; }
  .story__text h2 { font-size: clamp(26px, 2.8vw, 38px); font-weight: 600; text-transform: uppercase; }
  .story__text h3 { margin-top: $space-md; font-size: 15px; font-weight: 600; }
  .story__text p { color: $color-muted; font-size: 14px; line-height: 1.7; }
  .bullets { display: flex; flex-direction: column; gap: 10px; margin-top: 4px; }
  .bullets li { display: flex; align-items: flex-start; gap: 8px; color: $color-muted; font-size: 14px; line-height: 1.5; }
  .bullet-check { display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; flex-shrink: 0; border: 1px solid $color-primary; border-radius: 50%; color: $color-primary; font-size: 11px; }
  .certificate { position: relative; padding: 10px; border: 1px solid $color-border; border-radius: 8px; background: $color-bg-soft; box-shadow: 0 18px 40px rgb(28 39 51 / 8%); }
  .certificate__inner { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: clamp(24px, 4vw, 48px); border: 8px solid #fff; background: linear-gradient(160deg, #f8fafc, #eef2f8); text-align: center; }
  .certificate__brand { font-family: Georgia, 'Times New Roman', serif; font-size: clamp(22px, 2.4vw, 30px); letter-spacing: 0.14em; }
  .certificate__sub { font-size: 10px; letter-spacing: 0.3em; color: $color-muted; }
  .certificate__text { margin-top: 16px; color: $color-muted; font-size: 11px; }
  .certificate__name { font-family: 'Brush Script MT', Georgia, serif; font-size: clamp(26px, 3vw, 38px); }
  .certificate__line { width: 70%; height: 1px; margin-top: 18px; background: $color-border; }
  .certificate__footer { display: flex; justify-content: space-between; width: 100%; margin-top: 8px; color: $color-muted; font-size: 9px; letter-spacing: 0.1em; }
  .certificate__nav { position: absolute; top: 50%; left: -16px; right: -16px; display: flex; justify-content: space-between; transform: translateY(-50%); }
  .certificate__nav button { width: 34px; height: 34px; border: 1px solid $color-border; border-radius: 50%; background: #fff; color: $color-muted; font-size: 20px; }
  .wholesale { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: clamp(30px, 5vw, 70px) 0; text-align: center; }
  .wholesale h2 { font-size: clamp(24px, 2.6vw, 34px); font-weight: 600; line-height: 1.3; text-transform: uppercase; }
  .wholesale p { color: $color-muted; font-size: 14px; }
  .faq { display: flex; flex-direction: column; gap: $space-lg; padding-top: clamp(20px, 4vw, 50px); border-top: 1px solid $color-border; }
  .faq h2 { font-size: clamp(24px, 2.6vw, 32px); font-weight: 600; line-height: 1.3; text-align: center; text-transform: uppercase; }
  .faq__list { display: flex; flex-direction: column; max-width: 900px; margin: 0 auto; }
  .faq__item { border-bottom: 1px solid $color-border; }
  .faq__question { @include button-reset; display: flex; align-items: center; justify-content: space-between; gap: $space-md; width: 100%; padding: 18px 0; font-size: 14px; text-align: left; }
  .faq__icon { color: $color-muted; font-size: 22px; line-height: 1; }
  .faq__answer { max-width: 760px; padding-bottom: 18px; color: $color-muted; font-size: 14px; line-height: 1.65; }
  @include below(900px) { .story { grid-template-columns: 1fr; } .certificate { max-width: 420px; } }
</style>
