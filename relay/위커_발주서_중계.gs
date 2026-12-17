/**
 * 위커(WhiCu) 발주서 중계 — 구글 Apps Script (무료)  v3 (2026-12-17)
 * 위커 화면 → 이 스크립트 → ① 발주서 이미지를 내 드라이브 '위커 발주서 이미지' 폴더에 저장
 *                         ② ntfy 알림 1건(글자 발주서 + 이미지 + [전화하기][발주서 보기])
 *                         ③ 구글 시트 '위커 발주서 기록'에 한 줄 기록
 * 담당자 추가: TOPICS에 '이름': 'ntfy 채널 이름' 한 줄씩 넣고 [배포 → 배포 관리 → 연필 → 버전: 새 버전 → 배포]
 */
const TOPICS = {
  '송상훈': 'whicu-shs-jegxz3y1se',
};

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const topic = TOPICS[d.rep];
    if (!topic) return out_('no rep');

    // ① 이미지 → 드라이브 (링크가 있는 사람만 보기)
    // (드라이브 저장이 실패해도 글자 발주서 알림은 반드시 보낸다)
    let img = '', view = '';
    if (d.png) {
      try {
        const blob = Utilities.newBlob(Utilities.base64Decode(d.png), 'image/png', d.filename || '발주서.png');
        const f = folder_().createFile(blob);
        try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e2) { console.log('공유 설정 실패 ' + e2); }
        img = 'https://drive.google.com/uc?export=view&id=' + f.getId();
        view = f.getUrl();
      } catch (e1) { console.log('드라이브 저장 실패 ' + e1); }
    }

    // ② ntfy 알림 1건
    const acts = [];
    if (d.phone) acts.push('view, 전화하기, tel:' + d.phone);
    if (view) acts.push('view, 발주서 보기, ' + view);
    let q = 'title=' + encodeURIComponent(d.title || '위커 발주서') + '&tags=package&priority=4';
    if (acts.length) q += '&actions=' + encodeURIComponent(acts.join('; '));
    if (img) q += '&attach=' + encodeURIComponent(img) + '&filename=' + encodeURIComponent(d.filename || '발주서.png') + '&click=' + encodeURIComponent(view);
    const r = UrlFetchApp.fetch('https://ntfy.sh/' + encodeURIComponent(topic) + '?' + q,
      { method: 'post', payload: String(d.message || ''), contentType: 'text/plain; charset=utf-8', muteHttpExceptions: true });
    console.log('ntfy ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 200));

    // ③ 시트 기록
    try { sheet_().appendRow([new Date(), d.rep, d.company || '', d.phoneText || '', d.message || '', view]); } catch (e3) { console.log('시트 기록 실패 ' + e3); }
    return out_('ok');
  } catch (err) {
    console.log('error ' + err);
    return out_('error ' + err);
  }
}

function folder_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder('위커 발주서 이미지');
  p.setProperty('FOLDER_ID', f.getId());
  return f;
}

function sheet_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('SHEET_ID');
  if (id) return SpreadsheetApp.openById(id).getSheets()[0];
  const ss = SpreadsheetApp.create('위커 발주서 기록');
  p.setProperty('SHEET_ID', ss.getId());
  const sh = ss.getSheets()[0];
  sh.appendRow(['받은 시각', '담당', '업체', '연락처', '발주서 내용', '발주서 이미지']);
  return sh;
}

function doGet() { return out_('WhiCu relay ok'); }
function out_(s) { return ContentService.createTextOutput(s); }

/** 권한 승인·시험용: 편집기에서 [실행]하면 드라이브 권한을 묻고, 폰에 이미지가 붙은 시험 알림이 갑니다. */
function 시험알림() {
  // 1x1 흰색 PNG
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';
  const r = doPost({ postData: { contents: JSON.stringify({ rep: '송상훈', title: '위커 중계 시험(이미지)', message: '구글 중계 시험입니다. [발주서 보기]를 눌러 보세요.', company: '시험', phone: '01041796905', png: png, filename: '시험.png' }) } });
  console.log('결과: ' + r.getContent());
}
