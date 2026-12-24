// 연세부동산 무료 도구 바로가기 — 모든 도구 화면 아래에 같은 6개 버튼을 붙입니다.
// 도구를 더하거나 주소를 바꿀 때는 이 파일의 TOOLS만 고치면 모든 화면에 반영됩니다.
(function () {
  var BASE = 'https://dorengs.github.io/apgujeong/';
  var TOOLS = [
    ['', '실거래 전광판', '평형별 최고가·최근 거래'],
    ['boyuse/', '보유세 계산기', '재산세·종부세'],
    ['yangdose/', '양도세 계산기', '팔 때 세금'],
    ['gongsi/', '공시가격 조회', '동·호수로 연도별'],
    ['jaechohwan/', '재초환 계산기', '재건축 부담금'],
    ['view/', '한강 조망 체험', '재건축 후 동·호별 뷰']
  ];

  function here() {
    var p = location.pathname.replace(/index\.html$/, '');
    var m = p.match(/\/apgujeong\/(.*)$/);
    return m ? m[1] : null;
  }

  function build() {
    if (document.getElementById('ystn')) return;
    var cur = here();
    var css = document.createElement('style');
    css.textContent =
      '#ystn{max-width:1120px;margin:28px auto 32px;padding:0 16px;box-sizing:border-box;font-family:"IBM Plex Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif}' +
      '#ystn .ystn-box{background:#46372A;border-radius:14px;padding:18px 18px 16px;color:#F3EAD9}' +
      '#ystn h2{margin:0 0 12px;font-size:15px;font-weight:700;letter-spacing:.02em;color:#F3EAD9}' +
      '#ystn h2 span{font-size:12px;font-weight:400;color:#d9c9ad;margin-left:8px}' +
      '#ystn .ystn-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}' +
      '#ystn a,#ystn .ystn-cur{display:block;border-radius:11px;padding:11px 12px;text-decoration:none;line-height:1.35}' +
      '#ystn a{background:#F3EAD9;color:#46372A;transition:transform .15s,background .15s}' +
      '#ystn a:hover{background:#FAF4EA;transform:translateY(-2px)}' +
      '#ystn .ystn-cur{background:transparent;border:1.5px solid #C9A66B;color:#F3EAD9}' +
      '#ystn b{display:block;font-size:14px}' +
      '#ystn small{display:block;font-size:11.5px;opacity:.75;margin-top:2px}' +
      '#ystn .ystn-tel{margin:12px 0 0;font-size:12.5px;color:#d9c9ad}' +
      '#ystn .ystn-tel a{display:inline;white-space:nowrap;background:none;padding:0;color:#C9A66B;font-weight:700}' +
      '@media (max-width:560px){#ystn .ystn-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}';
    document.head.appendChild(css);

    var sec = document.createElement('section');
    sec.id = 'ystn';
    sec.setAttribute('aria-label', '연세부동산 무료 도구 바로가기');
    var html = '<div class="ystn-box"><h2>연세부동산 무료 도구<span>압구정 집, 숫자로 확인하세요</span></h2><div class="ystn-grid">';
    TOOLS.forEach(function (t) {
      if (t[0] === cur) {
        html += '<div class="ystn-cur" aria-current="page"><b>' + t[1] + '</b><small>지금 보는 도구</small></div>';
      } else {
        html += '<a href="' + BASE + t[0] + '"><b>' + t[1] + '</b><small>' + t[2] + '</small></a>';
      }
    });
    html += '</div><p class="ystn-tel">압구정동 현대아파트 전문 연세부동산중개법인(주) · <a href="tel:025423400">02-542-3400</a></p></div>';
    sec.innerHTML = html;
    document.body.appendChild(sec);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();

// 챗GPT 광고 전환 측정 — 홈페이지(yonseirealty.co.kr)와 같은 OpenAI 픽셀을 도구 화면에도 붙이고,
// 전화번호(tel:)를 누르면 구글 태그에는 call_click, OpenAI에는 phone_call_click(전환 "홈페이지 전화 클릭")을 보냅니다.
(function () {
  if (!window.oaiq) {
    !function(w,d,s,u){if(w.oaiq)return;var q=function(){q.q.push(arguments)};q.q=[];w.oaiq=q;var j=d.createElement(s);j.async=1;j.src=u;var f=d.getElementsByTagName(s)[0];f.parentNode.insertBefore(j,f);}(window,document,"script","https://bzrcdn.openai.com/sdk/oaiq.min.js");
    oaiq("init", { pixelId: "4GU3hbuCPd6cqoAPqzMwnd", debug: true });
  }
  if (window.__ystnCallTrack) return;
  window.__ystnCallTrack = true;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"]');
    if (!a) return;
    var page = (location.pathname.match(/\/apgujeong\/([^\/]*)/) || [])[1] || 'board';
    if (typeof gtag === 'function') gtag('event', 'call_click', { call_from: 'tool_' + page });
    oaiq('measure', 'custom', { type: 'custom' }, { custom_event_name: 'phone_call_click' });
  });
})();
