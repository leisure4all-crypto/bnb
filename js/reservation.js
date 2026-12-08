function reservation(tel) {
  const field = (name, label, control, wide = false) => `<div class="inquiry__field${wide ? ' inquiry__wide' : ''}">
    <label for="inquiry-${name}">${label}</label>${control}
    <p class="inquiry__error" id="error-${name}" hidden></p></div>`;
  const input = (name, attrs) => `<input id="inquiry-${name}" name="${name}" aria-describedby="error-${name}" ${attrs}>`;

  return `<section class="section inquiry" id="reservation" aria-labelledby="inquiry-title"><div class="container inquiry__grid">
      <div class="inquiry__intro">
        <h2 id="inquiry-title">모임 코스<br> 예약 문의</h2>
        <p>브런치로 가볍게, 또는 파스타와 밥으로 든든하게. 모임 인원과 원하는 구성을 알려주시면 매장과 메뉴·가격을 상의할 수 있어요.</p>
        <p class="inquiry__note">문의만으로 예약이 확정되지는 않아요. 매장에서 일정과 구성을 확인한 뒤 연락드려요.</p>
        <a class="link" href="${esc(tel)}">매장에 전화하기</a>
      </div>
      <form class="inquiry__form" method="post" action="/api/reservation-inquiries" aria-label="모임 코스 예약 문의 양식">
        <p class="inquiry__note inquiry__wide">별표(*)가 붙은 항목은 꼭 적어 주세요.</p>
        ${field('date', '희망 날짜 *', input('date', 'type="date" required'))}
        ${field('time', '희망 시간 *', input('time', 'type="time" required'))}
        ${field('guests', '인원 *', input('guests', 'type="number" inputmode="numeric" min="2" max="999" required'))}
        ${field('course', '희망 구성 *', `<select id="inquiry-course" name="course" required aria-describedby="error-course">
          <option value="">구성 선택</option><option>브런치 중심</option><option>식사 중심</option><option>구성 상담</option></select>`)}
        ${field('name', '예약자 이름 *', input('name', 'autocomplete="name" maxlength="50" required'))}
        ${field('phone', '연락처 *', input('phone', 'type="tel" autocomplete="tel" maxlength="30" required'))}
        ${field('message', '요청사항 (선택)', '<textarea id="inquiry-message" name="message" rows="3" maxlength="500" aria-describedby="error-message" placeholder="예: 모임 목적, 1인 예산 등…"></textarea>', true)}
        <div hidden><label>웹사이트<input name="website" autocomplete="off" tabindex="-1"></label></div>
        <div class="inquiry__wide">
          <label class="inquiry__consent"><input type="checkbox" name="consent" required aria-describedby="error-consent">예약 문의 확인과 답변을 위해 이름과 연락처를 사용하는 데 동의해요. *</label>
          <p class="inquiry__error" id="error-consent" hidden></p>
        </div>
        <div class="inquiry__wide inquiry__submit"><button class="btn" type="submit">예약 문의 보내기</button>
          <p class="inquiry__status" role="status" aria-atomic="true"></p></div>
      </form>
    </div></section>`;
}

function bindReservation(app) {
  const form = app.querySelector('.inquiry__form');
  if (!form) return;
  const status = form.querySelector('[role="status"]');
  const button = form.querySelector('button[type="submit"]');
  const updateDate = () => {
    form.elements.date.min = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
  };
  updateDate();
  form.elements.date.addEventListener('focus', updateDate);

  const clearError = (name) => {
    const node = form.querySelector('#error-' + name);
    if (!node) return;
    node.hidden = true;
    node.textContent = '';
    form.elements.namedItem(name)?.removeAttribute('aria-invalid');
  };
  form.addEventListener('input', (event) => {
    const control = event.target;
    if (control.name) clearError(control.name);
    if (!button.disabled) status.textContent = '';
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    updateDate();
    if (!form.reportValidity()) return;
    for (const field of form.elements) if (field.name) clearError(field.name);
    const data = Object.fromEntries(new FormData(form));
    data.consent = form.elements.consent.checked;
    button.disabled = true;
    status.dataset.state = 'pending';
    status.textContent = '문의를 보내는 중이에요…';
    try {
      const response = await fetch(form.action, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
      });
      const result = await response.json();
      if (response.ok && result.ok) {
        form.reset();
        status.dataset.state = 'success';
        status.textContent = '문의가 접수됐어요. 매장에서 확인 후 연락드려요. 아직 예약이 확정된 건 아니에요.';
      } else {
        status.dataset.state = 'error';
        status.textContent = result.error || '문의를 접수하지 못했어요. 다시 시도해 주세요.';
        let first;
        for (const control of form.elements) {
          if (!control.name || !result.fields?.[control.name]) continue;
          const node = form.querySelector('#error-' + control.name);
          node.textContent = result.fields[control.name];
          node.hidden = false;
          control.setAttribute('aria-invalid', 'true');
          first ||= control;
        }
        first?.focus();
      }
    } catch {
      status.dataset.state = 'error';
      status.textContent = '문의를 접수하지 못했어요. 잠시 후 다시 보내거나 매장으로 전화해 주세요.';
    } finally {
      button.disabled = false;
    }
  });
}
