const menuRow = (() => {
  const esc = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const won = new Intl.NumberFormat('ko-KR');

  return (item) => {
    const match = item.name.match(/^(.*?)\(([^)]+)\)\s*$/);
    const name = (match ? match[1] : item.name).replace(/~/g, ' ').trim();
    const note = match ? match[2] : '';
    const ingredients = item.ingredients || MENU_HINTS[item.image];
    const thumb = item.image
      ? `<img class="row__img" src="${esc(item.image)}" width="96" height="96" alt="" loading="lazy" decoding="async" />`
      : '<span class="row__img row__img--empty" aria-hidden="true"></span>';
    return `<li class="row"><details class="row__details">
      <summary class="row__summary">
        ${thumb}
        <span class="row__name">${esc(name)}${note ? ` <span class="row__note">${esc(note)}</span>` : ''}</span>
        <span class="row__end"><data class="row__price" value="${esc(item.price)}">${won.format(item.price)}원</data>
        <span class="row__affordance">재료 보기</span></span>
      </summary>
      <div class="row__ingredients">
        <p><strong>${item.ingredients ? '주요 재료' : '재료 안내'}</strong> ${ingredients ? esc(ingredients) : '자세한 재료는 매장에 문의해 주세요.'}</p>
        ${ingredients ? '<p>전체 성분이나 알레르기 유발 재료는 주문 전에 매장에 확인해 주세요.</p>' : ''}
      </div>
    </details></li>`;
  };
})();
