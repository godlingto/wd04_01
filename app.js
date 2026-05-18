/**
 * 미니 성적 계산표 - app.js
 *
 * BDD Scenarios:
 *  1. 학생 행 추가
 *  2. 실시간 성적 계산 및 유효성 검사
 *  3. 학생 데이터 삭제
 */

(function () {
  'use strict';

  /* ─── DOM References ─────────────────────────────────── */
  const tbody  = document.getElementById('student-tbody');
  const addBtn = document.getElementById('add-btn');

  const sumHtml  = document.getElementById('sum-html');
  const sumCss   = document.getElementById('sum-css');
  const sumJs    = document.getElementById('sum-js');
  const sumTotal = document.getElementById('sum-total');
  const sumAvg   = document.getElementById('sum-avg');

  /* ─── State ──────────────────────────────────────────── */
  let rowCounter = 0; // 누적 행 번호 (삭제 후에도 증가)

  /* ─── Helpers ────────────────────────────────────────── */

  /**
   * 점수값을 0~100 범위로 보정하여 반환.
   * 범위를 벗어났으면 true, 아니면 false 를 두 번째 값으로 반환.
   */
  function clampScore(value) {
    const num = parseFloat(value);
    if (isNaN(num) || value === '') return { clamped: '', outOfRange: false };
    const valid = Math.min(100, Math.max(0, num));
    return { clamped: valid, outOfRange: valid !== num };
  }

  /** input 요소에 error 클래스를 붙였다가 600ms 후 제거 */
  function flashError(inputEl) {
    inputEl.classList.remove('error'); // 혹시 중첩 방지를 위해 먼저 제거
    // reflow 강제 (animation 재시작)
    void inputEl.offsetWidth;
    inputEl.classList.add('error');
    clearTimeout(inputEl._errorTimer);
    inputEl._errorTimer = setTimeout(() => {
      inputEl.classList.remove('error');
    }, 600);
  }

  /** 해당 행의 총점·평균을 계산하여 DOM 업데이트 */
  function calcRow(tr) {
    const inputs = tr.querySelectorAll('.input-score');
    let total = 0;
    let hasAnyValue = false;

    inputs.forEach((inp) => {
      const v = inp.value.trim();
      if (v !== '') {
        hasAnyValue = true;
        total += parseFloat(v) || 0;
      }
    });

    const avg = hasAnyValue ? total / inputs.length : 0;

    tr.querySelector('.td-total').textContent = hasAnyValue ? total : 0;
    tr.querySelector('.td-avg').textContent   = (hasAnyValue ? avg : 0).toFixed(2);
  }

  /** 현재 모든 학생 행을 순회하여 결산 행(tfoot) 업데이트 */
  function updateSummary() {
    const rows = tbody.querySelectorAll('tr.student-row');
    const count = rows.length;

    if (count === 0) {
      sumHtml.textContent  = '-';
      sumCss.textContent   = '-';
      sumJs.textContent    = '-';
      sumTotal.textContent = '-';
      sumAvg.textContent   = '-';
      return;
    }

    let totHtml = 0, totCss = 0, totJs = 0;

    rows.forEach((tr) => {
      const inputs = tr.querySelectorAll('.input-score');
      totHtml += parseFloat(inputs[0].value) || 0;
      totCss  += parseFloat(inputs[1].value) || 0;
      totJs   += parseFloat(inputs[2].value) || 0;
    });

    const avgHtml  = totHtml / count;
    const avgCss   = totCss  / count;
    const avgJs    = totJs   / count;
    const avgTotal = (totHtml + totCss + totJs) / count;
    const grandAvg = (totHtml + totCss + totJs) / (count * 3);

    sumHtml.textContent  = avgHtml.toFixed(2);
    sumCss.textContent   = avgCss.toFixed(2);
    sumJs.textContent    = avgJs.toFixed(2);
    sumTotal.textContent = avgTotal.toFixed(2);
    sumAvg.textContent   = grandAvg.toFixed(2);
  }

  /** 빈 tbody일 때 안내 행 표시, 아닐 때 제거 */
  function syncEmptyHint() {
    const existing = tbody.querySelector('.empty-hint');
    if (tbody.querySelectorAll('tr.student-row').length === 0) {
      if (!existing) {
        const hint = document.createElement('tr');
        hint.className = 'empty-hint';
        hint.innerHTML = '<td colspan="8">학생 추가 버튼을 눌러 첫 번째 학생을 추가하세요.</td>';
        tbody.appendChild(hint);
      }
    } else {
      if (existing) existing.remove();
    }
  }

  /** 전체 행 번호(No.) 재정렬 */
  function reindexRows() {
    tbody.querySelectorAll('tr.student-row').forEach((tr, idx) => {
      tr.querySelector('.td-no').textContent = idx + 1;
    });
  }

  /* ─── Row Factory ────────────────────────────────────── */

  /**
   * Scenario 1: 새 학생 행을 생성하여 tbody 맨 아래에 추가.
   * - 이름 필드 포커스
   * - 점수 필드 초기 비어있음
   * - 총점 / 평균 = 0
   */
  function addStudentRow() {
    rowCounter++;

    const tr = document.createElement('tr');
    tr.className   = 'student-row';
    tr.dataset.uid = rowCounter;

    tr.innerHTML = `
      <td class="td-no">${tbody.querySelectorAll('tr.student-row').length + 1}</td>
      <td><input class="input-name" type="text" placeholder="이름 입력" aria-label="학생 이름" /></td>
      <td><input class="input-score" type="number" placeholder="0~100" min="0" max="100" aria-label="HTML 점수" /></td>
      <td><input class="input-score" type="number" placeholder="0~100" min="0" max="100" aria-label="CSS 점수" /></td>
      <td><input class="input-score" type="number" placeholder="0~100" min="0" max="100" aria-label="JS 점수" /></td>
      <td class="td-total">0</td>
      <td class="td-avg">0.00</td>
      <td><button class="btn-delete" type="button" aria-label="행 삭제">삭제</button></td>
    `;

    /* 점수 입력 이벤트 (Scenario 2) */
    tr.querySelectorAll('.input-score').forEach((inp) => {
      inp.addEventListener('input', () => handleScoreInput(inp, tr));
    });

    /* 삭제 버튼 이벤트 (Scenario 3) */
    tr.querySelector('.btn-delete').addEventListener('click', () => {
      deleteRow(tr);
    });

    tbody.appendChild(tr);
    syncEmptyHint();

    /* 이름 필드에 포커스 */
    tr.querySelector('.input-name').focus();
  }

  /* ─── Event Handlers ─────────────────────────────────── */

  /**
   * Scenario 2: 점수 입력 처리
   *  - 0 미만 → 0, 100 초과 → 100 자동 보정
   *  - 보정 발생 시 error 클래스 flash
   *  - 총점·평균 즉시 재계산
   *  - 결산 행 동기화
   */
  function handleScoreInput(inp, tr) {
    const raw = inp.value;

    if (raw === '') {
      calcRow(tr);
      updateSummary();
      return;
    }

    const { clamped, outOfRange } = clampScore(raw);

    if (outOfRange) {
      inp.value = clamped;
      flashError(inp);
    }

    calcRow(tr);
    updateSummary();
  }

  /**
   * Scenario 3: 행 삭제
   *  - 해당 tr 즉시 제거
   *  - 번호 재정렬
   *  - 결산 행 재계산
   */
  function deleteRow(tr) {
    tr.remove();
    reindexRows();
    syncEmptyHint();
    updateSummary();
  }

  /* ─── Initialise ─────────────────────────────────────── */

  addBtn.addEventListener('click', addStudentRow);

  // 초기 빈 상태 힌트 표시
  syncEmptyHint();

})();
