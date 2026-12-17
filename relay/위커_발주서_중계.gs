/**
 * 위커(WhiCu) 발주서 중계 — 구글 Apps Script (무료)
 * 위커 화면 → 이 스크립트 → ntfy 알림(담당 영업사원 폰) + 구글 시트에 발주 기록
 * ntfy.sh는 다른 웹사이트 화면에서 직접 보내는 것을 막기 때문에, 구글 서버가 대신 보낸다.
 *
 * 담당자 추가: 아래 TOPICS에 '이름': 'ntfy 채널 이름' 한 줄씩 넣고 [배포 → 배포 관리 → 수정 → 새 버전]
 */
const TOPICS = {
  '송상훈': 'whicu-shs-jegxz3y1se',
};

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const topic = TOPICS[d.rep];
    if (!topic) return out_('no rep');
    const base = 'https://ntfy.sh/' + encodeURIComponent(topic);

    // ① 글자 발주서 (+ 전화하기 버튼)
    const q1 = 'title=' + encodeURIComponent(d.title || '위커 발주서') + '&tags=package&priority=4' +
      (d.phone ? '&actions=' + encodeURIComponent('view, 전화하기, tel:' + d.phone) : '');
    UrlFetchApp.fetch(base + '?' + q1, { method: 'post', payload: String(d.message || ''), contentType: 'text/plain; charset=utf-8', muteHttpExceptions: true });

    // ② 발주서 이미지
    if (d.png) {
      const blob = Utilities.newBlob(Utilities.base64Decode(d.png), 'image/png', d.filename || '발주서.png');
      const q2 = 'title=' + encodeURIComponent('발주서 이미지 · ' + (d.company || '')) + '&tags=page_facing_up&filename=' + encodeURIComponent(d.filename || '발주서.png');
      UrlFetchApp.fetch(base + '?' + q2, { method: 'put', payload: blob.getBytes(), contentType: 'image/png', muteHttpExceptions: true });
    }

    // ③ 구글 시트에 기록 (처음 한 번 자동으로 '위커 발주서 기록' 시트를 만든다)
    const props = PropertiesService.getScriptProperties();
    let id = props.getProperty('SHEET_ID'), ss;
    if (id) ss = SpreadsheetApp.openById(id);
    else {
      ss = SpreadsheetApp.create('위커 발주서 기록');
      props.setProperty('SHEET_ID', ss.getId());
      ss.getSheets()[0].appendRow(['받은 시각', '담당', '업체', '연락처', '발주서 내용']);
    }
    ss.getSheets()[0].appendRow([new Date(), d.rep, d.company || '', d.phoneText || '', d.message || '']);
    return out_('ok');
  } catch (err) {
    return out_('error ' + err);
  }
}

function doGet() { return out_('WhiCu relay ok'); }
function out_(s) { return ContentService.createTextOutput(s); }

/** 설치 확인용: 편집기에서 이 함수를 한 번 [실행]하면 권한 승인 창이 뜨고, 폰에 시험 알림이 갑니다. */
function 시험알림() {
  doPost({ postData: { contents: JSON.stringify({ rep: '송상훈', title: '위커 중계 시험', message: '구글 중계 연결 시험입니다.', company: '시험' }) } });
}
