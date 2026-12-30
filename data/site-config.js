/* ============================================================
   全站設定檔 data/site-config.js
   - 創作者基本資料、分類清單與社群連結
   ============================================================ */

window.PORTFOLIO_CONFIG = {
  creator: {
    nameTC: '郭柏辰',
    nameEN: 'Bo-Chen Kuo',
    city: 'TAIPEI, TAIWAN',
    locationDetail: '台灣 台北 · Taipei, Taiwan (UTC+8)',
    timezone: 'Asia/Taipei',
    email: 'chris03208818@gmail.com',
    availability: '開放平面設計、書籍編排、視覺實驗與攝影合作洽談。歡迎直接來信交流。',
    availabilityShort: 'OPEN FOR COLLABORATION',
    responseTime: '工作日 24–48 小時內回覆',
  },

  heroDisciplines: [
    '平面與識別 Graphic Design',
    '編輯出版 Editorial Design',
    '紀實與棚拍 Photography',
    '實驗與媒材 Experimental',
  ],

  /* 作品分類篩選清單（方案 1，已將《忽》歸類至實驗與媒材） */
  categories: [
    { id: 'all', labelTC: '全部', labelEN: 'ALL' },
    { id: 'graphic', labelTC: '平面與識別', labelEN: 'GRAPHIC' },
    { id: 'editorial', labelTC: '編輯出版', labelEN: 'EDITORIAL' },
    { id: 'photography', labelTC: '攝影與紀實', labelEN: 'PHOTOGRAPHY' },
    { id: 'experimental', labelTC: '實驗與媒材', labelEN: 'EXPERIMENTAL' },
  ],

  /* 社群與檔案連結：保留 Instagram */
  socials: [
    { label: 'Instagram', handle: 'gb_cnn.23', url: 'https://instagram.com/gb_cnn.23', reserved: false },
  ],
};
