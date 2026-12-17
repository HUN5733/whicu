/**
 * 위커(WhiCu) 발주서 중계 — 구글 Apps Script (무료)  v6 카카오톡 그림 발주서 (2026-12-17)
 * 위커 화면 → 이 스크립트 → ① 발주서 이미지를 내 드라이브 '위커 발주서 이미지' 폴더에 저장
 *                         ② 담당 영업사원 카카오톡 '나와의 채팅'으로 발주서 전송(카카오 나에게 보내기)
 *                         ③ 구글 시트 '위커 발주서 기록'에 한 줄 기록
 * 영업사원 연결(한 번만): 이 웹 앱 주소 + ?connect=이름 을 그 영업사원 폰/PC에서 열고 카카오 동의
 */
const KAKAO_KEY = '__KAKAO_REST_KEY__';            // 카카오 개발자 앱 REST API 키
const KAKAO_SECRET = '';                           // 클라이언트 시크릿을 켰다면 입력(끈 상태면 비움)
const REDIRECT = 'https://script.google.com/macros/s/AKfycbzwUvyQidgTS_v-zTKYjssGZExGarkso8awrDgT14P2J3TPoADIajRiH3B5GybZ29oY8g/exec';  // 이 웹 앱 주소(카카오 리다이렉트 URI에 같은 값 등록)

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    // ① 이미지 → 드라이브(링크가 있는 사람만 보기). 실패해도 계속
    let view = '', img = null;
    if (d.png) {
      try {
        const bytes = Utilities.base64Decode(d.png);
        const f = folder_().createFile(Utilities.newBlob(bytes, 'image/png', d.filename || '발주서.png'));
        try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e2) { console.log('공유 설정 실패 ' + e2); }
        view = 'https://hun5733.github.io/whicu/v.html?id=' + f.getId();   // 카카오에 등록된 도메인의 확대 보기 화면
        const u = i => bytes[i] & 255, be = i => ((u(i) << 24) | (u(i + 1) << 16) | (u(i + 2) << 8) | u(i + 3)) >>> 0;
        img = { url: 'https://lh3.googleusercontent.com/d/' + f.getId(), w: be(16), h: be(20) };   // PNG 머리글의 가로·세로
      } catch (e1) { console.log('드라이브 저장 실패 ' + e1); }
    }
    // ② 카카오톡 — 이미지가 있으면 발주서 그림 카드, 없으면 간단 글
    let sent = '';
    try { sent = kakaoSend_(d.rep, d.short || d.message || '', view); }   // 2026-12-17: PC 카톡은 그림 카드를 못 보여줌 → 글 + [발주서 크게 보기] catch (e4) { sent = 'kakao 실패 ' + e4; }
    if (img && !/ 200 /.test(sent)) { console.log('그림 카드 실패 → 글로 재전송: ' + sent); try { sent = kakaoSend_(d.rep, d.short || d.message || '', view); } catch (e5) { sent = 'kakao 실패 ' + e5; } }
    console.log(sent);
    // ③ 시트
    try { sheet_().appendRow([new Date(), d.rep, d.company || '', d.phoneText || '', d.message || '', view, sent]); } catch (e3) { console.log('시트 기록 실패 ' + e3); }
    return out_('ok');
  } catch (err) { console.log('error ' + err); return out_('error ' + err); }
}

// 카카오 '나에게 보내기' — 발주서 그림 카드(피드 템플릿). 글자 수 제한 걱정 없음 (2026-12-17)
function kakaoImage_(d, img, view) {
  const tok = token_(d.rep);
  if (!tok) return 'kakao 미연결: ' + d.rep;
  const sum = (String(d.short || '').split('\n').filter(x => /^계 /.test(x))[0] || '').replace(/^계 /, '');
  const link = view || 'https://hun5733.github.io/whicu/';
  const tpl = { object_type: 'feed',
    content: { title: ('[위커발주] ' + (d.company || '') + ' ' + (d.phoneText || '')).trim(), description: sum || '발주서를 눌러 크게 보세요',
      image_url: img.url, image_width: img.w, image_height: img.h, link: { web_url: link, mobile_web_url: link } },
    buttons: [{ title: '발주서 크게 보기', link: { web_url: link, mobile_web_url: link } }] };
  const r = UrlFetchApp.fetch('https://kapi.kakao.com/v2/api/talk/memo/default/send', {
    method: 'post', headers: { Authorization: 'Bearer ' + tok }, payload: { template_object: JSON.stringify(tpl) }, muteHttpExceptions: true });
  return 'kakao ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 200);
}

// 카카오 '나에게 보내기' — 텍스트 템플릿(본문 200자 제한) + [발주서 보기] 버튼
function kakaoSend_(rep, message, view) {
  const tok = token_(rep);
  if (!tok) return 'kakao 미연결: ' + rep;
  let text = String(message).replace(/─+/g, '—');
  if (text.length > 195) text = text.slice(0, 180) + '\n…(전체는 발주서 보기)';
  const link = view || 'https://hun5733.github.io/whicu/';
  const tpl = { object_type: 'text', text: text, link: { web_url: link, mobile_web_url: link }, button_title: view ? '발주서 크게 보기' : '위커 열기' };
  const r = UrlFetchApp.fetch('https://kapi.kakao.com/v2/api/talk/memo/default/send', {
    method: 'post', headers: { Authorization: 'Bearer ' + tok }, payload: { template_object: JSON.stringify(tpl) }, muteHttpExceptions: true });
  return 'kakao ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 200);
}

// 접근 토큰(필요하면 갱신)
function token_(rep) {
  const p = PropertiesService.getScriptProperties();
  const raw = p.getProperty('KAKAO_' + rep);
  if (!raw) return '';
  const t = JSON.parse(raw);
  if (t.access && t.exp > Date.now() + 60000) return t.access;
  const pl = { grant_type: 'refresh_token', client_id: KAKAO_KEY, refresh_token: t.refresh };
  if (KAKAO_SECRET) pl.client_secret = KAKAO_SECRET;
  const j = JSON.parse(UrlFetchApp.fetch('https://kauth.kakao.com/oauth/token', { method: 'post', payload: pl, muteHttpExceptions: true }).getContentText());
  if (!j.access_token) throw new Error('토큰 갱신 실패 ' + JSON.stringify(j));
  t.access = j.access_token; t.exp = Date.now() + (j.expires_in || 21599) * 1000;
  if (j.refresh_token) t.refresh = j.refresh_token;
  p.setProperty('KAKAO_' + rep, JSON.stringify(t));
  return t.access;
}

// 영업사원 연결: ?connect=이름 → 카카오 동의 화면 → 돌아오면(code, state) 토큰 저장
function doGet(e) {
  const q = (e && e.parameter) || {};
  if (q.connect) {
    const url = 'https://kauth.kakao.com/oauth/authorize?response_type=code&scope=talk_message&client_id=' + KAKAO_KEY +
      '&redirect_uri=' + encodeURIComponent(REDIRECT) + '&state=' + encodeURIComponent(q.connect);
    return HtmlService.createHtmlOutput('<p style="font:16px sans-serif;padding:24px"><a target="_top" href="' + url + '">카카오톡 연결하기 (누르세요)</a></p>');
  }
  if (q.code) {
    const pl = { grant_type: 'authorization_code', client_id: KAKAO_KEY, redirect_uri: REDIRECT, code: q.code };
    if (KAKAO_SECRET) pl.client_secret = KAKAO_SECRET;
    const j = JSON.parse(UrlFetchApp.fetch('https://kauth.kakao.com/oauth/token', { method: 'post', payload: pl, muteHttpExceptions: true }).getContentText());
    if (!j.access_token) return HtmlService.createHtmlOutput('연결 실패: ' + JSON.stringify(j));
    const rep = q.state || '송상훈';
    PropertiesService.getScriptProperties().setProperty('KAKAO_' + rep, JSON.stringify({ access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in || 21599) * 1000 }));
    const res = kakaoSend_(rep, '[위커] 카카오톡 연결이 완료되었습니다. 앞으로 위커 발주서가 여기로 옵니다.', '');
    return HtmlService.createHtmlOutput('<p style="font:18px sans-serif;padding:24px">✓ ' + rep + ' 카카오톡 연결 완료<br><small>' + res + '</small></p>');
  }
  return out_('WhiCu relay ok');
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
  sh.appendRow(['받은 시각', '담당', '업체', '연락처', '발주서 내용', '발주서 이미지', '전송 결과']);
  return sh;
}

function out_(s) { return ContentService.createTextOutput(s); }

/** 시험: 편집기에서 실행하면 카카오톡 '나와의 채팅'으로 시험 메시지 */
function 시험알림() {
  const r = doPost({ postData: { contents: JSON.stringify({ rep: '송상훈', message: '[위커 발주서] 시험\n업체: 시험\n1. HR 50X50X2.0T 6M 100본', company: '시험' }) } });
  console.log('결과: ' + r.getContent());
}
