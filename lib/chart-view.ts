const KEY = 'saju-chart-details';

/** 만세력의 자세히 보기를 펼쳐 두었는지 */
export function loadDetailsOpen(): boolean {
  try {
    return localStorage.getItem(KEY) === 'open';
  } catch {
    return false;
  }
}

export function saveDetailsOpen(isOpen: boolean): void {
  try {
    if (isOpen) localStorage.setItem(KEY, 'open');
    else localStorage.removeItem(KEY);
  } catch {
    // 저장할 수 없으면 이번 화면에만 적용한다.
  }
}
