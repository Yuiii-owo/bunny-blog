// Translate only the workbench's own controls, never the editor values or article rows.
const codes=['zh-CN','en','ja','zh-TW','ko'];
const labels=['简体中文','English','日本語','繁體中文','한국어'];
const rows=`文章管理|Posts|記事管理|文章管理|글 관리
站点设置|Site settings|サイト設定|網站設定|사이트 설정
粒子图形|Particle studio|粒子図形|粒子圖形|입자 그래픽
访问博客　↗|View blog ↗|ブログを開く ↗|檢視部落格 ↗|블로그 보기 ↗
构建静态站|Build site|ビルド|建置網站|사이트 빌드
保存全部|Save all|すべて保存|全部儲存|모두 저장
已同步到本地|Saved locally|保存済み|已儲存至本機|로컬 저장됨
有未保存的更改|Unsaved changes|未保存の変更|尚未儲存|저장 안 됨
保存中…|Saving…|保存中…|儲存中…|저장 중…
已保存，静态站位于 public/|Saved to public/|public/ に保存しました|已儲存至 public/|public/에 저장됨
构建完成 · public/|Built · public/|ビルド完了 · public/|建置完成 · public/|빌드 완료 · public/
＋ 新建文章|＋ New post|＋ 新規記事|＋ 新增文章|＋ 새 글
搜索标题、分类或正文|Search posts|記事を検索|搜尋文章|글 검색
全部文章|All posts|すべての記事|全部文章|모든 글
← 全部文章|← All posts|← 記事一覧|← 全部文章|← 전체 글
已发布|Published|公開済み|已發佈|게시됨
草稿|Draft|下書き|草稿|초안
暂无匹配的文章|No results|該当なし|沒有符合的文章|검색 결과 없음
移出文章库|Remove post|一覧から外す|移除文章|글 제거
移除译文|Remove translation|翻訳を削除|移除譯文|번역 삭제
导出 Markdown|Export Markdown|Markdown 出力|匯出 Markdown|Markdown 내보내기
切换为发布|Publish|公開する|設為發佈|게시하기
切换为草稿|Unpublish|下書きに戻す|設為草稿|초안으로 변경
文章标题|Title|タイトル|文章標題|글 제목
链接标识|Slug|スラッグ|網址代稱|슬러그
发布日期|Date|公開日|發佈日期|게시일
分类|Category|カテゴリ|分類|분류
阅读分钟数 · 留空自动估算|Reading time (optional)|読了時間（分・任意）|閱讀分鐘數（選填）|읽기 시간 (분, 선택)
摘要 · 留空自动提取|Summary (optional)|概要（任意）|摘要（選填）|요약 (선택)
导入正文|Import text|本文を読み込む|匯入內文|본문 가져오기
插入图片|Insert image|画像を挿入|插入圖片|이미지 삽입
阅读预览|Preview|プレビュー|閱讀預覽|미리 보기
保存全部后生效|Save all to apply|保存後に反映|全部儲存後生效|모두 저장 후 적용
基本信息|General|基本設定|基本資訊|기본 정보
站点名|Site name|サイト名|網站名稱|사이트 이름
作者|Author|著者|作者|작성자
正式网址 · 含部署子目录，供 RSS 和站点地图使用|Site URL for RSS and sitemap|RSS とサイトマップ用の URL|供 RSS 與網站地圖使用的網址|RSS 및 사이트맵 URL
首页|Home|ホーム|首頁|홈
第一行|First line|1 行目|第一行|첫째 줄
第二行|Second line|2 行目|第二行|둘째 줄
英文眉题|Kicker|肩見出し|英文眉題|머리말
副标题|Subtitle|サブタイトル|副標題|부제목
重组速度|Recovery speed|復元速度|重組速度|복원 속도
慢|Slow|遅い|慢|느림
中|Normal|標準|中|보통
快|Fast|速い|快|빠름
栏目与个人资料|Pages and profile|ページとプロフィール|欄目與個人資料|페이지 및 프로필
文章页标题|Posts heading|記事一覧の見出し|文章頁標題|글 목록 제목
活动页标题|Activity heading|投稿記録の見出し|活動頁標題|활동 제목
关于页标题|About heading|紹介ページの見出し|關於頁標題|소개 제목
资料卡标题|Profile heading|カードの見出し|資料卡標題|프로필 제목
个人简介|Bio|自己紹介|個人簡介|소개글
主题色|Theme|テーマ|主題色|테마
背景|Background|背景|背景|배경
正文|Text|本文|內文|본문
主色|Primary|メイン|主色|기본색
强调|Accent|強調|強調|강조
次要文字|Secondary text|補足テキスト|次要文字|보조 텍스트
边框|Border|枠線|邊框|테두리
注释|Muted|注釈|註解|주석
辅助色|Secondary|サブカラー|輔助色|보조색
字节阵列|Byte array|バイト配列|位元組陣列|바이트 배열
三叶结|Trefoil|三葉結び|三葉結|세잎매듭
芯片|Chip|チップ|晶片|칩
图片 / SVG|Image / SVG|画像 / SVG|圖片 / SVG|이미지 / SVG
文字|Text|文字|文字|텍스트
参数曲线|Curve|曲線|參數曲線|곡선
三维模型|3D model|3D モデル|3D 模型|3D 모델
手绘|Sketch|手描き|手繪|손그림
＋ 添加图形|＋ Add shape|＋ 図形を追加|＋ 新增圖形|＋ 모양 추가
实时预览|Live preview|ライブ表示|即時預覽|실시간 미리 보기
设为首项|Make first|先頭に移動|設為首項|맨 앞으로
移除|Remove|削除|移除|제거
图形名称|Shape name|図形名|圖形名稱|모양 이름
颜色|Color|色|顏色|색상
恢复多色|Reset palette|配色を戻す|還原多色|색상 복원
密度|Density|密度|密度|밀도
缩放|Scale|倍率|縮放|배율
数字大小|Digit size|数字サイズ|數字大小|숫자 크기
旋转速度|Rotation|回転速度|旋轉速度|회전 속도
空间深度|Depth|奥行き|空間深度|깊이
字体|Font|書体|字型|글꼴
采样方式|Sampling|サンプリング|取樣方式|샘플링
原图彩色|Original colors|元の色|原圖彩色|원본 색상
亮部|Highlights|明部|亮部|밝은 부분
暗部|Shadows|暗部|暗部|어두운 부분
轮廓|Edges|輪郭|輪廓|윤곽
不透明区域|Opacity|不透明領域|不透明區域|불투명 영역
切换为单色|Monochrome|単色にする|切換為單色|단색
恢复原图色|Original colors|元の色に戻す|還原原圖色|원래 색상
应用公式|Apply|適用|套用公式|적용
清空画板|Clear|消去|清空畫板|지우기
绘制后松开指针应用|Release to apply|指を離して適用|放開指標套用|놓으면 적용
第一项用作首页默认图形。拖动右侧滑块后可在预览区测试鼠标效果。|The first shape appears on the home page. Test pointer effects in the preview.|先頭の図形がホームに表示されます。プレビューで動きを確認できます。|首項為首頁預設圖形。在預覽區測試滑鼠效果。|첫 모양이 홈에 표시됩니다. 미리 보기에서 마우스 효과를 확인하세요.
导航|Navigation|ナビゲーション|導覽|메뉴
研究方向|Three research areas|研究分野（3 項目）|研究方向|연구 분야 3개
个采样点|samples|サンプル|個取樣點|샘플
篇|posts|件|篇|개
字|characters|文字|字|자`.split('\n').map(row=>row.split('|'));
const menu=document.createElement('select');
menu.id='workbench-lang';
menu.ariaLabel='Interface language';
for(const [i,code] of codes.entries())menu.add(new Option(labels[i],code));
document.querySelector('aside nav').after(menu);
try{menu.value=localStorage.getItem('bunny-admin-lang')||'zh-CN'}catch{}
const originals=new WeakMap();
function translate(){
  const col=menu.selectedIndex;
  document.documentElement.lang=menu.value;
  document.title='Bunny Blog · '+rows[0][col];
  const map=new Map(rows.map(row=>[row[0],row[col]]));
  function local(s){
    if(!col)return s;
    if(s.startsWith('导航 ·'))return map.get('导航')+' (4 · |)';
    if(s.startsWith('研究方向 ·'))return map.get('研究方向')+' (3 · |)';
    if(map.has(s.trim()))return map.get(s.trim());
    return s.replace(/^(草稿|已发布) · /,(_,v)=>map.get(v)+' · ').replace(/(\d+) (个采样点|篇|字)$/,(m,n,v)=>n+' '+map.get(v));
  }
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const node=walker.currentNode;
    if(node.parentElement.closest('textarea,script,.post b,.post small,#shapes,#content-lang,#workbench-lang,#font'))continue;
    if(!originals.has(node))originals.set(node,node.data);
    const next=local(originals.get(node));
    if(node.data!==next)node.data=next;
  }
  const filter=document.querySelector('#filter');
  if(filter)filter.placeholder=map.get('搜索标题、分类或正文');
}
menu.onchange=()=>{try{localStorage.setItem('bunny-admin-lang',menu.value)}catch{}translate()};
new MutationObserver(translate).observe(document.body,{childList:true,subtree:true});
translate();
