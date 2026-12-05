import { sanitizeLegalHtml } from './legal.sanitizer';

describe('sanitizeLegalHtml', () => {
  it('удаляет script и обработчики событий', () => {
    const clean = sanitizeLegalHtml(
      '<p onclick="alert(1)">Текст</p><script>alert(1)</script>',
    );

    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onclick');
    expect(clean).toContain('Текст');
  });

  it('сохраняет базовую разметку rich-редактора', () => {
    const clean = sanitizeLegalHtml(
      '<h2>Заголовок</h2><p><strong>Жирный</strong> и <em>курсив</em></p><ul><li>Пункт</li></ul>',
    );

    expect(clean).toContain('<h2>');
    expect(clean).toContain('<strong>');
    expect(clean).toContain('<li>');
  });

  it('вырезает javascript:-ссылки', () => {
    expect(
      sanitizeLegalHtml('<a href="javascript:alert(1)">x</a>'),
    ).not.toContain('javascript:');
  });

  it('добавляет rel для ссылок, открывающихся в новой вкладке', () => {
    const clean = sanitizeLegalHtml(
      '<a href="https://example.com" target="_blank">x</a>',
    );

    expect(clean).toContain('rel="noopener noreferrer"');
  });

  it('оставляет относительные пути к загруженным изображениям', () => {
    const clean = sanitizeLegalHtml('<img src="/uploads/logo.png" alt="logo">');

    expect(clean).toContain('/uploads/logo.png');
  });
});
