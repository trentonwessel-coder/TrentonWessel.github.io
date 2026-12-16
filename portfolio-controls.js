/* Shared by the static demos. Money inputs are decimal USD, not floating-point amounts. */
const PortfolioControls = (() => {
  function amountInCents(value) {
    if (!/^(?:[0-9]+(?:\.[0-9]{1,2})?|\.[0-9]{1,2})$/.test(value)) return NaN;
    const [whole, fraction = ''] = value.split('.');
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    return Number.isSafeInteger(cents) ? cents : NaN;
  }

  function selectRows(dataset, query, column, direction) {
    const search = query.toLowerCase();
    const rows = dataset.slice(1).filter(row => row.join(' ').toLowerCase().includes(search));
    if (column >= 0) rows.sort((left, right) => {
      const a = left[column], b = right[column];
      const comparison = typeof a === 'number' && typeof b === 'number'
        ? a - b : String(a).localeCompare(String(b));
      return comparison * direction;
    });
    return rows;
  }

  function pageOf(rows, requested, size) {
    const pages = Math.max(1, Math.ceil(rows.length / size));
    const page = Math.max(0, Math.min(requested, pages - 1));
    return { page, pages, visible: rows.slice(page * size, (page + 1) * size) };
  }

  function focus(id) {
    document.getElementById(id)?.focus?.();
  }

  // Keep the navigation buttons reachable at the ends of the list. Callers guard activation.
  function pageAvailability(previous, next, page, pages) {
    previous.setAttribute?.('aria-disabled', String(page === 0));
    next.setAttribute?.('aria-disabled', String(page + 1 >= pages));
  }

  function bindRecordTable({ data, names, escapeText }) {
    const get = id => document.getElementById(id);
    let tab = 0, page = 0, sort = -1, direction = 1, pageCount = 1, fromRecord;
    const rows = () => selectRows(data[tab], get('q').value, sort, direction);
    const controls = get('tabs');
    controls.innerHTML = names.map((name, index) =>
      `<button type="button" data-tab="${index}" aria-pressed="${index === 0}">${escapeText(name)}</button>`).join('');
    controls.onclick = event => {
      if (!event.target.hasAttribute('data-tab')) return;
      tab = Number(event.target.dataset.tab);
      page = 0;
      sort = -1;
      get('q').value = '';
      for (const button of controls.querySelectorAll('button')) {
        button.setAttribute('aria-pressed', String(Number(button.dataset.tab) === tab));
      }
      get('detail').textContent = 'Select a record to inspect its details.';
      get('return-record').hidden = true;
      render();
    };
    get('q').oninput = () => { page = 0; render(); };
    get('prev').onclick = () => { if (page > 0) { page--; render(); } };
    get('next').onclick = () => { if (page + 1 < pageCount) { page++; render(); } };
    get('return-record').onclick = () => focus(fromRecord || 'table-region');

    function render() {
      const matches = rows();
      const result = pageOf(matches, page, 50);
      page = result.page;
      pageCount = result.pages;
      if (fromRecord) {
        fromRecord = undefined;
        get('return-record').hidden = true;
        get('detail').textContent = 'Select a record to inspect its details.';
      }
      pageAvailability(get('prev'), get('next'), page, pageCount);
      get('count').textContent = `${matches.length} rows · Page ${page + 1} of ${pageCount}`;
      const columns = data[tab][0];
      const head = columns.map((label, index) => {
        const order = sort === index ? ` aria-sort="${direction === 1 ? 'ascending' : 'descending'}"` : '';
        const indicator = sort !== index ? '' : direction === 1 ? ' ↑' : ' ↓';
        return `<th scope="col"${order}><button type="button" id="sort-${index}" data-col="${index}">${escapeText(label)}<span aria-hidden="true">${indicator}</span></button></th>`;
      }).join('');
      const display = value => escapeText(typeof value === 'number'
        ? value.toLocaleString('en-US', { maximumFractionDigits: 2 }) : value);
      const body = result.visible.map((row, index) => `<tr data-id="${index}">${row.map((value, column) =>
        column === 0
          ? `<td><button type="button" id="record-${index}" data-id="${index}">${display(value)}</button></td>`
          : `<td>${display(value)}</td>`).join('')}</tr>`).join('');
      const table = get('table');
      table.innerHTML = `<caption class="visually-hidden">${escapeText(names[tab])}</caption><thead><tr>${head}</tr></thead><tbody>${body}</tbody>`;
      table.onclick = event => {
        const target = event.target.closest('[data-col], [data-id]');
        if (!target) return;
        if (target.hasAttribute('data-col')) {
          const column = Number(target.dataset.col);
          direction = sort === column ? -direction : 1;
          sort = column;
          render();
          focus(`sort-${column}`);
          return;
        }
        const index = Number(target.dataset.id), row = result.visible[index];
        if (!row) return;
        let detail = columns.map((label, column) => `<div><b>${escapeText(label)}:</b> ${escapeText(row[column])}</div>`).join('');
        if (tab === 1 || tab === 3) {
          const invoice = row[tab === 1 ? 0 : 1];
          detail += '<h3>Linked ledger</h3>' + data[2].slice(1).filter(entry => entry[1] === invoice)
            .map(entry => `<div>${escapeText(entry.join(' · '))}</div>`).join('');
        }
        fromRecord = `record-${index}`;
        get('detail').innerHTML = detail;
        get('return-record').hidden = false;
        focus('detail-title');
      };
    }
    return { render, rows, currentTab: () => tab };
  }
  // Rates are exact thousandths after applying the 70%, 100% or 120% scenario.
  // Aggregate first, then round positive USD cents half up exactly once.
  function recoveryCents(amounts, rates, factor=1) {
    const weighted = amounts.reduce((total, cents, i) =>
      total + cents * Math.min(1000, Math.round(rates[i]*factor*1000)), 0);
    if (!Number.isSafeInteger(weighted + 500)) throw Error("Forecast exceeds safe cent precision.");
    return Math.floor((weighted + 500)/1000);
  }
  return { recoveryCents, amountInCents, selectRows, pageOf, bindRecordTable, focus, pageAvailability };
})();
