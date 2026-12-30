/* ============================================================
   創作者個人檔案 data/profile.js
   - 郭柏辰 Bo-Chen Kuo
   ============================================================ */

window.PORTFOLIO_PROFILE = {
  portrait: 'assets/works/deconstruct/deconstruct-01.jpg',
  statement: '在秩序與直覺之間，以克制的排版語彙與敏銳的觀察，記錄日常中被忽略的光影、材質與符號。',
  bio: [
    '郭柏辰（Bo-Chen Kuo），現就讀於世新大學圖文傳播學系二年級（現居台北）。創作橫跨平面設計、展覽視覺、編輯出版、紀實街拍、棚拍光影實驗與混合媒材研究。',
    '偏好以當代極簡與清楚的版面結構建立視覺邏輯，同時保留不對稱留白、實驗性字體解構與些許幽默的日常觀察，讓作品在理性與個人個性之間保持呼吸。',
    '此網站以純白與中性灰階作為中性畫布，讓每件作品以原始色彩與自身氛圍被純粹地看見，並保留後續持續新增作品（如《大安》攝影系列）的擴充彈性。',
  ],

  facts: [
    { label: '姓名 NAME', value: '郭柏辰 Bo-Chen Kuo' },
    { label: '就讀 SCHOOL', value: '世新大學 圖文傳播學系（二年級在學）' },
    { label: '據點 BASE', value: '台灣 台北 Taipei, Taiwan' },
    { label: '領域 FOCUS', value: '平面設計、編輯出版、攝影、實驗媒材' },
    { label: '聯絡 EMAIL', value: 'chris03208818@gmail.com' },
  ],

  /* 手風琴選單 */
  accordion: [
    {
      num: '01',
      titleTC: '創作領域與興趣',
      titleEN: 'DISCIPLINES',
      open: true,
      items: [
        { name: '平面與展覽視覺 Graphic & Exhibition', meta: 'Poster / Identity / Card / Album' },
        { name: '編輯與獨立出版 Editorial & Publication', meta: 'Magazine / Folding Zine / Calendar' },
        { name: '紀實街拍與棚拍攝影 Photography', meta: 'Documentary / Lighting Study' },
        { name: '實驗媒材與動態影像 Experimental', meta: 'Deconstruction / Mixed Media / Video' },
      ],
    },
    {
      num: '02',
      titleTC: '視覺方法與風格',
      titleEN: 'APPROACH',
      text: '習慣先建立清楚的版面層次與閱讀節奏，在克制的字級、比例與留白之間，保留適度的不對稱與直覺性的變化，讓視覺在秩序中維持個人的語氣。',
    },
    {
      num: '03',
      titleTC: '學業與創作歷程',
      titleEN: 'EDUCATION',
      items: [
        { name: '世新大學 圖文傳播學系（二年級在學）', meta: '2025 — PRESENT' },
        { name: '個人作品集檔案建置（Vol. 01）', meta: '2026' },
      ],
    },
    {
      num: '04',
      titleTC: '使用器材與軟體',
      titleEN: 'EQUIPMENT & TOOLS',
      text: '紀實攝影使用 Nikon D90 搭配 18–105mm f/3.5–5.6 鏡頭；隨手紀錄與實體翻拍使用 iPhone 14 / iPhone 17。影像與版面編排以 Adobe 系列（Photoshop / Illustrator / InDesign）為主。',
    },
    {
      num: '05',
      titleTC: '合作與交流方式',
      titleEN: 'COLLABORATION',
      text: '歡迎透過 Email（chris03208818@gmail.com）或 Instagram 聯繫討論平面設計、拍攝合作、展覽視覺或單純的創作交流，來信可簡短附上主題與預計時程。',
    },
  ],
};
