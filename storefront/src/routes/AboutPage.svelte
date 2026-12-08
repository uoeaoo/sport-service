<script lang="ts">
  import { onMount } from 'svelte';

  onMount(() => {
    document.title = 'О магазине — Спорт Сервис';
  });

  const values = [
    { title: 'С 2014 года', text: 'Работаем с техникой для города и активного отдыха.' },
    { title: 'Свой сервис', text: 'Ремонт и обслуживание в собственном сервисном центре.' },
    { title: 'Официальная гарантия', text: 'Только сертифицированные товары от производителей.' },
    { title: 'Помощь в выборе', text: 'Подберём модель под задачи и бюджет.' },
  ];
</script>

<main class="about">
  <div class="container">
    <div class="banner">
      <h1>О магазине</h1>
    </div>

    <div class="intro">
      <p>
        «Спорт Сервис» — магазин спортивной техники и экипировки для города, активного отдыха
        и путешествий. Мы помогаем подобрать электросамокат, велосипед или аксессуары,
        которые подходят именно вам.
      </p>
      <p>
        Собственный сервисный центр, официальная гарантия и честные консультации — то,
        на чём строится наша работа. А если что-то пойдёт не так, поможем с ремонтом
        и обслуживанием.
      </p>
    </div>

    <div class="values">
      {#each values as item (item.title)}
        <div class="value">
          <span class="value__title">{item.title}</span>
          <span class="value__text">{item.text}</span>
        </div>
      {/each}
    </div>

    <section class="text-block">
      <h2>Почему нам доверяют</h2>
      <p>
        Мы работаем с проверенными брендами и не продаём технику без официальной гарантии.
        Перед покупкой можно приехать в магазин, посмотреть товар и задать вопросы.
        Доставка по России, самовывоз и рассрочка — без скрытых условий.
      </p>
    </section>
  </div>
</main>

<style lang="scss">
  .about { padding-bottom: $space-2xl; }
  .banner {
    display: flex; align-items: center; min-height: clamp(150px, 14vw, 200px);
    margin-top: clamp(16px, 2vw, 30px); padding: 0 clamp(24px, 3vw, 44px);
    border-radius: 12px; color: $color-white;
    background: radial-gradient(120% 160% at 80% 0%, rgb(255 255 255 / 18%) 0%, transparent 50%), $color-primary;
  }
  .banner h1 { font-size: clamp(26px, 3vw, 35px); font-weight: 600; text-transform: uppercase; }
  .intro { display: flex; flex-direction: column; gap: $space-md; max-width: 900px; margin: $space-xl 0; color: $color-muted; font-size: 15px; line-height: 1.7; }
  .values { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: $space-md; margin-bottom: $space-2xl; }
  .value { display: flex; flex-direction: column; gap: 8px; padding: $space-lg; border: 1px solid $color-border; border-radius: $radius-md; }
  .value__title { font-size: 18px; font-weight: 600; }
  .value__text { color: $color-muted; font-size: 13px; line-height: 1.5; }
  .text-block { display: flex; flex-direction: column; gap: $space-md; max-width: 900px; }
  .text-block h2 { font-size: clamp(22px, 2.2vw, 30px); font-weight: 600; text-transform: uppercase; }
  .text-block p { color: $color-muted; font-size: 15px; line-height: 1.7; }
  @include below(900px) { .values { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @include below(600px) { .values { grid-template-columns: 1fr; } }
</style>
