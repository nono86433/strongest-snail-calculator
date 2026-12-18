/**
 * 最強蝸牛公會數據管理系統 - 主邏輯應用程式
 */

class GuildApp {
  constructor() {
    // 支援網址靜默設定 Gemini Key (無感設定，不干擾畫面)
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const urlKey = urlParams.get('gemini_key');
      if (urlKey && urlKey.trim()) {
        localStorage.setItem('guild_gemini_key', urlKey.trim());
        if (window.guildOcr) window.guildOcr.setGeminiKey(urlKey.trim());
        console.log('[AI] 雲端金鑰已靜默更新');
      }
    } catch(e){}

    this.currentWeek = 1;
    this.weeksData = {}; // { 1: [members...], 2: [members...] }
    this.members = []; // 當前週的成員名單 (依公會長要求，初始為空)
    this.currentTab = 'main'; // 當前分頁：'main' | 'vanguard' | 'penalty'
    this.penalties = []; // 手動懲罰名單

    // 公式預設設定
    this.formulaConfig = {
      hpDivisor: 15,          // 防 = 血量 / 15 + 防禦
      atkMultiplier: 1.5,     // 攻 = 攻擊 * 1.5 + 追擊
      pickFormulaType: 'custom', // 選 = 攻 + 防 + 攻擊加成
      pickMultiplier: 1.0,
      roundAvgDecimals: 1     // 均保留小數點位數
    };

    this.sortColumn = 'calc_total'; // 預設依「總戰力」排序
    this.sortDirection = 'desc';   // 由大到小降冪排序
    this.searchQuery = '';

    this.pendingOcrResults = []; // 待校對的 OCR 結果
    this.currentOcrImage = null;
    this.activePendingIndex = 0; // 當前在校對對照表中選中的成員索引

    this.pendingExcelResults = []; // 待校對的 Excel 結果
    this.pendingExcelFileName = '';

    this.currentVerifyIndex = 0; // 當前在「成員截圖核對與資料校正」視窗中的成員索引
    this.currentVerifyMember = null;

    this.onlyStagnantFilter = false; // 是否僅篩選顯示超過 8 週未更新的成員
    this.stagnantThreshold = 8;     // 數據無變化之提醒週數門檻 (8 週)

    // 全公會公告欄位資料初始化
    this.currentGuildNoticeType = 'vanguard'; // 'vanguard' | 'recruit' | 'discipline' | 'custom'
    this.guildNoticeData = this.loadGuildNoticeData();
    this.isGuildNoticeCollapsed = false;

    // 動態物種懶人包初始化 (可自由新增、修改名稱、刪減、自動匹配 Icon)
    this.speciesList = this.loadSpeciesList();
    this.currentSpeciesId = (this.speciesList[0] && this.speciesList[0].id) || 'beetle';

    this.init();
  }

  init() {
    this.loadFromStorage();
    this.bindEvents();
    this.render();
    this.updateOcrEngineLabel();
  }

  /**
   * 計算特定會員的衍生指標：防、攻、選、總、均
   */
  calculateMetrics(member) {
    const hp = parseFloat(member.hp) || 0;
    const atk = parseFloat(member.atk) || 0;
    const def = parseFloat(member.def) || 0;
    const pursuit = parseFloat(member.pursuit) || 0;
    const leadership = parseFloat(member.leadership) || 0;

    // 1. 防 = 血量 / 15 + 防禦 (四捨五入取整)
    const calc_def = Math.round((hp / (this.formulaConfig.hpDivisor || 15)) + def);

    // 2. 攻 = 攻擊 * 1.5 + 追擊
    const calc_atk = Math.round((atk * (this.formulaConfig.atkMultiplier || 1.5)) + pursuit);

    // 3. 總 = 攻 + 防
    const calc_total = Number((calc_atk + (hp / 15 + def)).toFixed(1));

    // 4. 均 = 總 / 領導力 (保留1位小數)
    const calc_avg = leadership > 0 ? Number((calc_total / leadership).toFixed(this.formulaConfig.roundAvgDecimals || 1)) : 0;

    // 5. 選 = 預留加權指標 (若辨識時已有原值則保留，否則以公式估算)
    let calc_pick = member.calc_pick;
    if (calc_pick === undefined || calc_pick === null || isNaN(calc_pick)) {
      // 依目前反推，選約等於 總 + 攻擊*1.5 左右，或提供公會長配置
      calc_pick = Number((calc_total + atk * 1.5).toFixed(1));
    } else {
      calc_pick = Number(parseFloat(calc_pick).toFixed(1));
    }

    return {
      ...member,
      calc_def,
      calc_atk,
      calc_total,
      calc_avg,
      calc_pick
    };
  }

  /**
   * 重新計算當前週所有成員數據
   */
  recalculateAll() {
    this.members = this.members.map(m => this.calculateMetrics(m));
    this.saveToStorage();
    this.render();
  }

  /**
   * 從本地與後端載入資料
   */
  loadFromStorage() {
    // 讀取設定
    const savedConfig = localStorage.getItem('guild_formula_config');
    if (savedConfig) {
      try { this.formulaConfig = { ...this.formulaConfig, ...JSON.parse(savedConfig) }; } catch(e){}
    }

    // 讀取週次資料 (預設為空名單，讓公會長驗證圖片上傳抓取)
    const savedData = localStorage.getItem('guild_tracker_data');
    let hasLocalData = false;
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData);
        if (parsed && typeof parsed === 'object') {
          this.weeksData = parsed.weeks || { 1: [] };
          this.currentWeek = parsed.currentWeek || 1;
          if (!this.weeksData[this.currentWeek]) {
            const keys = Object.keys(this.weeksData).map(Number).sort((a, b) => a - b);
            this.currentWeek = keys[0] || 1;
          }
          this.members = this.weeksData[this.currentWeek] || [];
          this.penalties = Array.isArray(parsed.penalties) ? parsed.penalties : [];
          hasLocalData = true;
        }
      } catch (e) {
        console.error('讀取本地資料失敗:', e);
      }
    }

    if (!hasLocalData) {
      // 首次進入，建立第1週空列表
      this.weeksData = { 1: [] };
      this.currentWeek = 1;
      this.members = [];
      this.penalties = [];
    }

    // 嘗試向本地 Python 後端同步 (若有啟動)，若在 GitHub Pages 等純靜態環境則讀取 guild_data.json
    fetch('/api/data').then(res => {
      if (!res.ok) throw new Error('No backend');
      return res.json();
    }).then(data => {
      if (data && data.weeks) {
        this.weeksData = data.weeks;
        if (data.currentWeek && this.weeksData[data.currentWeek]) {
          this.currentWeek = data.currentWeek;
        } else if (!this.weeksData[this.currentWeek]) {
          const keys = Object.keys(this.weeksData).map(Number).sort((a, b) => a - b);
          this.currentWeek = keys[0] || 1;
        }
        this.members = this.weeksData[this.currentWeek] || [];
        if (Array.isArray(data.penalties)) {
          this.penalties = data.penalties;
        }
        try {
          localStorage.setItem('guild_tracker_data', JSON.stringify({
            currentWeek: this.currentWeek,
            weeks: this.weeksData,
            penalties: this.penalties
          }));
        } catch (e) {}
        this.render();
      }
    }).catch(() => {
      // 純靜態託管環境 (如 GitHub Pages)：
      // 只有在使用者首次進入且完全無本地快照 (!hasLocalData) 時，才載入初始配置
      // 絕不因 members 為空而擅自覆蓋使用者的清空/刪除操作！
      if (!hasLocalData) {
        fetch('guild_data.json').then(res => res.json()).then(data => {
          if (data && !localStorage.getItem('guild_tracker_data')) {
            this.weeksData = data.weeks || { 1: [] };
            this.currentWeek = data.currentWeek || 1;
            this.members = this.weeksData[this.currentWeek] || [];
            if (Array.isArray(data.penalties)) {
              this.penalties = data.penalties;
            }
            this.saveToStorage();
            this.render();
          }
        }).catch(() => {});
      }
    });
  }

  /**
   * 儲存至本地與伺服器
   */
  saveToStorage() {
    this.weeksData[this.currentWeek] = this.members;
    const payload = {
      currentWeek: this.currentWeek,
      weeks: this.weeksData,
      penalties: this.penalties
    };

    try {
      localStorage.setItem('guild_tracker_data', JSON.stringify(payload));
    } catch (err) {
      console.warn('localStorage 儲存空間已滿，正在精簡圖片數據後重新儲存...', err);
      try {
        // 若空間不足，將超過 50KB 的 base64 圖片移除，確保成員核心數據 100% 儲存成功
        const slimWeeks = {};
        for (const [w, mems] of Object.entries(this.weeksData)) {
          slimWeeks[w] = (mems || []).map(m => {
            const copy = { ...m };
            if (copy.imageUrl && copy.imageUrl.length > 50000 && copy.imageUrl.startsWith('data:')) {
              delete copy.imageUrl;
            }
            delete copy.sourceImage;
            return copy;
          });
        }
        const slimPayload = {
          currentWeek: this.currentWeek,
          weeks: slimWeeks,
          penalties: this.penalties
        };
        localStorage.setItem('guild_tracker_data', JSON.stringify(slimPayload));
      } catch (e2) {
        console.error('儲存至 localStorage 失敗:', e2);
      }
    }

    try {
      localStorage.setItem('guild_formula_config', JSON.stringify(this.formulaConfig));
    } catch (e) {}

    // 同步到 Python 伺服器 (若有啟動)
    fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch(() => {});
  }

  /**
   * 綁定全局事件
   */
  bindEvents() {
    // 搜尋框
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.trim().toLowerCase();
        this.renderTable();
      });
    }

    // 週次切換
    const weekSelect = document.getElementById('week-select');
    if (weekSelect) {
      weekSelect.addEventListener('change', (e) => {
        this.switchWeek(parseInt(e.target.value, 10));
      });
    }

    // 原因欄位輸入監聽，即時同步標籤高亮狀態
    const penaltyInputReason = document.getElementById('penalty-input-reason');
    if (penaltyInputReason) {
      penaltyInputReason.addEventListener('input', () => {
        this.syncTagButtonStyles('penalty-input-reason', 'penalty-form-tags');
      });
    }
    const modalPenaltyReason = document.getElementById('modal-penalty-reason');
    if (modalPenaltyReason) {
      modalPenaltyReason.addEventListener('input', () => {
        this.syncTagButtonStyles('modal-penalty-reason', 'modal-penalty-tags');
      });
    }

    // 全局剪貼簿貼上圖片支援 (Ctrl+V)
    window.addEventListener('paste', (e) => {
      const items = (e.clipboardData || e.originalEvent.clipboardData).items;
      for (let item of items) {
        if (item.type.indexOf('image') !== -1) {
          const file = item.getAsFile();
          const verifyModal = document.getElementById('member-verify-modal');
          if (verifyModal && !verifyModal.classList.contains('hidden')) {
            if (file) {
              this.handleVerifyImageFile([file]);
              break;
            }
          }
          this.handleImageUpload(file);
          break;
        }
      }
    });

    // 拖曳上傳支援 (支援直接丟入 Excel / CSV 表格或截圖)
    window.addEventListener('dragover', (e) => {
      e.preventDefault();
      document.body.classList.add('drag-active');
    });
    window.addEventListener('dragleave', (e) => {
      if (!e.relatedTarget) {
        document.body.classList.remove('drag-active');
      }
    });
    window.addEventListener('drop', (e) => {
      e.preventDefault();
      document.body.classList.remove('drag-active');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        const files = e.dataTransfer.files;
        const firstFile = files[0];
        const ext = ((firstFile && firstFile.name) || '').split('.').pop().toLowerCase();

        // 若丟入的是 Excel / CSV 檔案，直接導向 handleExcelUpload
        if (['xlsx', 'xls', 'csv'].includes(ext)) {
          this.handleExcelUpload(files);
          return;
        }

        const verifyModal = document.getElementById('member-verify-modal');
        if (verifyModal && !verifyModal.classList.contains('hidden')) {
          this.handleVerifyImageFile(files);
          return;
        }
        this.handleImageUpload(files);
      }
    });

    // 鍵盤方向鍵切換校對原圖與 ESC 關閉燈箱
    window.addEventListener('keydown', (e) => {
      const lightbox = document.getElementById('ocr-lightbox-modal');
      if (lightbox && !lightbox.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          this.closeLightbox();
          return;
        }
      }

      // 成員截圖核對校正彈窗快捷鍵
      const verifyModal = document.getElementById('member-verify-modal');
      if (verifyModal && !verifyModal.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          this.closeModal('member-verify-modal');
          return;
        }
        if (e.key === '[') {
          e.preventDefault();
          this.verifyPrevMember();
          return;
        }
        if (e.key === ']') {
          e.preventDefault();
          this.verifyNextMember();
          return;
        }
        if (!['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            this.verifyPrevMember();
            return;
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            this.verifyNextMember();
            return;
          }
        }
        return;
      }

      const ocrModal = document.getElementById('ocr-modal');
      const stepResult = document.getElementById('ocr-step-result');
      if (ocrModal && !ocrModal.classList.contains('hidden') && stepResult && !stepResult.classList.contains('hidden')) {
        if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          this.prevPendingMember();
        } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          this.nextPendingMember();
        }
      }
    });
  }

  /**
   * 切換週次
   */
  switchWeek(weekNum) {
    this.saveToStorage();
    this.currentWeek = weekNum;
    if (!this.weeksData[weekNum]) {
      this.weeksData[weekNum] = [];
    }
    this.members = this.weeksData[weekNum];
    this.saveToStorage();
    this.render();
  }

  /**
   * 新增下一週
   */
  addNewWeek(copyPrevious = false) {
    const newWeekNum = Math.max(...Object.keys(this.weeksData).map(Number), 0) + 1;
    if (copyPrevious && this.members.length > 0) {
      // 複製成員名冊
      this.weeksData[newWeekNum] = this.members.map(m => ({ ...m, id: 'm_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4) }));
    } else {
      this.weeksData[newWeekNum] = [];
    }
    this.switchWeek(newWeekNum);
    this.showToast(`已建立第 ${newWeekNum} 週名冊！`);
  }

  /**
   * 刪除當前週次
   */
  deleteCurrentWeek() {
    const targetWeek = this.currentWeek;

    // 【防呆機制】第一週為基礎基準週，絕對不能刪除！
    if (targetWeek === 1) {
      alert('【防呆保護】第 1 週為基礎基準週，無法刪除！\n若需重整第 1 週名單，可直接點擊「清空名單」或重新上傳截圖覆蓋。');
      return;
    }

    const weekKeys = Object.keys(this.weeksData).map(Number).sort((a, b) => a - b);
    if (weekKeys.length <= 1) {
      const memberCount = (this.members || []).length;
      const confirmMsg = memberCount > 0 
        ? `目前為第 ${targetWeek} 週（包含 ${memberCount} 位成員資料）。\n確定要刪除並徹底清除本週所有名冊資料嗎？\n清除後重新整理將不再復原，重新上傳圖片可記錄新資料。`
        : `目前第 ${targetWeek} 週已無成員資料。確定要重設本週名冊嗎？`;

      if (!confirm(confirmMsg)) return;

      this.weeksData = { [targetWeek]: [] };
      this.members = [];
      this.saveToStorage();
      this.render();
      this.showToast(`已徹底清除第 ${targetWeek} 週所有成員資料！`);
      return;
    }

    const memberCount = (this.weeksData[targetWeek] || []).length;
    const msg = `確定要刪除【第 ${targetWeek} 週】名冊嗎？\n該週包含 ${memberCount} 位成員數據，刪除後將無法復原！`;
    if (!confirm(msg)) return;

    delete this.weeksData[targetWeek];

    // 切換至剩餘的最接近週次
    const remainingWeeks = Object.keys(this.weeksData).map(Number).sort((a, b) => a - b);
    // 優先找比當前週小的前一週，若無則取第一週
    let nextWeek = remainingWeeks.filter(w => w < targetWeek).pop();
    if (!nextWeek) {
      nextWeek = remainingWeeks[0];
    }

    this.currentWeek = nextWeek;
    this.members = this.weeksData[nextWeek] || [];
    this.saveToStorage();
    this.render();
    this.showToast(`已成功刪除第 ${targetWeek} 週！已切換至第 ${nextWeek} 週。`);
  }

  /**
   * 表格排序
   */
  handleSort(column) {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'desc';
    }
    this.render();
  }

  /**
   * 處理圖片上傳（支援單張或多張 File / FileList）
   */
  /**
   * 彙整當前週與所有歷史週次的公會成員名冊（供 OCR 動態模糊比對與符號還原使用，最新週優先）
   */
  getKnownRosterMembers() {
    const map = new Map();
    const pushList = (list) => {
      if (!Array.isArray(list)) return;
      for (const item of list) {
        if (!item || !item.name) continue;
        const n = String(item.name).trim();
        if (!n) continue;
        if (!map.has(n)) {
          map.set(n, { name: n, leadership: Number(item.leadership) || 0 });
        }
      }
    };
    pushList(this.members);
    if (this.weeksData && typeof this.weeksData === 'object') {
      const weekKeys = Object.keys(this.weeksData)
        .map(k => Number(k))
        .filter(n => !isNaN(n))
        .sort((a, b) => b - a);
      for (const wk of weekKeys) {
        pushList(this.weeksData[wk]);
      }
    }
    return Array.from(map.values());
  }

  /**
   * 清理 OCR 暱稱並與現有公會名冊進行跨符號/模糊自動對應
   */
  applyRosterNameMatch(m, rosterCache = null) {
    if (!m) return;
    if (window.guildOcr && typeof window.guildOcr.cleanPlayerName === 'function') {
      m.name = window.guildOcr.cleanPlayerName(m.name || '');
    }
    if (m.name && window.guildOcr && typeof window.guildOcr.matchRosterName === 'function') {
      const roster = rosterCache || this.getKnownRosterMembers();
      if (roster.length > 0) {
        const matched = window.guildOcr.matchRosterName(m.name, roster, m.leadership);
        if (matched && matched.matched && matched.name && matched.name !== m.name) {
          m._rawOcrName = m.name;
          m._matchedByRoster = matched.reason || 'fuzzy';
          m.name = matched.name;
        }
      }
    }
  }

  async handleImageUpload(files) {
    if (!files) return;
    const fileList = files instanceof FileList || Array.isArray(files) ? Array.from(files) : [files];
    if (fileList.length === 0) return;

    this.openOcrModal();
    const statusText = document.getElementById('ocr-status-text');
    const progressBar = document.getElementById('ocr-progress-bar');
    const stepLoading = document.getElementById('ocr-step-loading');
    const stepResult = document.getElementById('ocr-step-result');

    stepLoading.classList.remove('hidden');
    stepResult.classList.add('hidden');

    this.pendingOcrResults = [];
    this.activePendingIndex = 0;
    let successCount = 0;
    const knownRoster = this.getKnownRosterMembers();

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      if (!file.type.startsWith('image/')) continue;

      const progressBase = (i / fileList.length) * 100;
      statusText.textContent = `[${i + 1}/${fileList.length}] 正在分析：${file.name}...`;
      progressBar.style.width = `${progressBase + 10}%`;

      const base64 = await this.readFileAsDataURL(file);
      this.currentOcrImage = base64; // 保留當前張

      try {
        const res = await window.guildOcr.recognize(base64, (pct, msg) => {
          progressBar.style.width = `${progressBase + (pct / fileList.length)}%`;
          statusText.textContent = `[${i + 1}/${fileList.length}] ${msg}`;
        }, file.name);

        if (res && res.success && res.members && res.members.length > 0) {
          for (let m of res.members) {
            this.applyRosterNameMatch(m, knownRoster);
            const calculated = this.calculateMetrics(m);
            calculated.imageUrl = res.imageUrl || ''; // 伺服器持久化路徑 (/uploads/...)
            calculated.sourceImage = base64; // 暫存 Base64 供當前視窗即時檢視
            calculated.fileName = res.fileName || file.name;
            calculated._ocrMode = res.mode || 'UNKNOWN'; // 記錄辨識引擎
            if (m._matchedByRoster) {
              calculated._matchedByRoster = m._matchedByRoster;
              calculated._rawOcrName = m._rawOcrName;
            }
            this.pendingOcrResults.push(calculated);
            successCount++;
          }
        } else {
          // 辨識不出確定數據時保留該截圖列並全欄位留空，讓使用者對照原圖手動填寫
          const emptyRow = this.calculateMetrics({ name: '', leadership: 0, hp: 0, atk: 0, def: 0, pursuit: 0 });
          emptyRow.imageUrl = '';
          emptyRow.sourceImage = base64;
          emptyRow.fileName = file.name;
          emptyRow._ocrMode = 'EMPTY';
          this.pendingOcrResults.push(emptyRow);
        }
      } catch (err) {
        console.error(`檔案 ${file.name} 辨識失敗:`, err);
        const emptyRow = this.calculateMetrics({ name: '', leadership: 0, hp: 0, atk: 0, def: 0, pursuit: 0 });
        emptyRow.imageUrl = '';
        emptyRow.sourceImage = base64;
        emptyRow.fileName = file.name;
        emptyRow._ocrMode = 'EMPTY';
        this.pendingOcrResults.push(emptyRow);
      }

      // 批次防併發保護：每張圖片間加入 350ms 平滑微延遲，避免短時間打爆 API 頻率限制
      if (i < fileList.length - 1) {
        await new Promise(r => setTimeout(r, 350));
      }
    }

    progressBar.style.width = '100%';
    if (this.pendingOcrResults.length > 0) {
      this.showOcrVerificationStep(false);
    } else {
      const isOnlineStatic = window.location.hostname.includes('github.io');
      let tip = '未能從上傳的圖片中解析出成員數據，請確認截圖是否清晰完整。';
      if (isOnlineStatic) {
        tip += '\n\n💡 操作建議：\n1. 請確認截圖為遊戲內清晰之「兵種演練上陣介面」或公會戰四圍底欄。\n2. 若在電腦本地使用，亦可執行資料夾內的 start.bat 並開啟 http://localhost:8000 使用本機 RapidOCR 引擎。';
      }
      alert(tip);
      this.closeModal('ocr-modal');
    }
  }

  /**
   * 設定 Gemini AI 視覺金鑰
   */
  promptGeminiApiKey() {
    const currentKey = localStorage.getItem('guild_gemini_key') || '';
    const newKey = prompt('請輸入 Google Gemini API Key（免本機伺服器，手機/網頁端皆享有 100% 雲端 AI 視覺高精準解析）：', currentKey);
    if (newKey !== null) {
      window.guildOcr.setGeminiKey(newKey);
      if (newKey.trim()) {
        this.showToast('✨ 已成功設定 Gemini AI 視覺辨識金鑰！');
      } else {
        this.showToast('已清除 Gemini API 金鑰');
      }
      this.updateOcrEngineLabel();
    }
  }

  /**
   * 更新 OCR 彈窗中的引擎標籤狀態
   */
  updateOcrEngineLabel() {
    const el = document.getElementById('ocr-engine-label');
    if (!el) return;
    const geminiKey = (localStorage.getItem('guild_gemini_key') || '').trim();
    if (geminiKey) {
      el.textContent = '✨ Gemini AI 雲端視覺 (高精度)';
      el.className = 'text-amber-300 font-semibold';
    } else {
      el.textContent = '自動適配 (本機 RapidOCR / 前端智慧 OCR)';
      el.className = 'text-slate-300';
    }
    const verEl = document.getElementById('ocr-version-badge');
    if (verEl && window.guildOcr && window.guildOcr.version) {
      verEl.textContent = `OCR ${window.guildOcr.version}`;
    }
  }

  readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  /**
   * 一鍵載入專案內附的測試截圖進行辨識測試 (Excel 表格截圖)
   */
  async loadSampleImageTest() {
    this.openOcrModal();
    try {
      const resp = await fetch('sample_table.png');
      const blob = await resp.blob();
      const reader = new FileReader();
      reader.onload = (e) => {
        this.currentOcrImage = e.target.result;
        this.runOcrProcess(this.currentOcrImage);
      };
      reader.readAsDataURL(blob);
    } catch (err) {
      alert('無法載入 sample_table.png: ' + err.message);
    }
  }

  /**
   * 一鍵載入「底欄固定欄位」截圖 (5392, 235M, 56.1M, 36.8M, 41.8M)
   */
  async loadBottomBarSampleTest() {
    this.openOcrModal();
    try {
      const resp = await fetch('sample_bottom_bar.png');
      const blob = await resp.blob();
      const reader = new FileReader();
      reader.onload = (e) => {
        this.currentOcrImage = e.target.result;
        this.handleImageUpload([new File([blob], "底欄固定數值截圖.png", { type: "image/png" })]);
      };
      reader.readAsDataURL(blob);
    } catch (err) {
      alert('無法載入 sample_bottom_bar.png: ' + err.message);
    }
  }

  /**
   * 一鍵載入「Europa」兵種上陣介面截圖進行辨識測試
   */
  async loadEuropaSampleImageTest() {
    this.openOcrModal();
    try {
      const resp = await fetch('sample_europa.png');
      const blob = await resp.blob();
      const reader = new FileReader();
      reader.onload = (e) => {
        this.currentOcrImage = e.target.result;
        this.handleImageUpload([new File([blob], "Europa_battle.png", { type: "image/png" })]);
      };
      reader.readAsDataURL(blob);
    } catch (err) {
      alert('無法載入 sample_europa.png: ' + err.message);
    }
  }

  /**
   * 一鍵載入「命不語」兵種上陣介面截圖進行辨識測試
   */
  async loadBattleSampleImageTest() {
    this.openOcrModal();
    try {
      const resp = await fetch('sample_battle.jpg');
      const blob = await resp.blob();
      const reader = new FileReader();
      reader.onload = (e) => {
        this.currentOcrImage = e.target.result;
        this.handleImageUpload([new File([blob], "命不語_battle.jpg", { type: "image/jpeg" })]);
      };
      reader.readAsDataURL(blob);
    } catch (err) {
      alert('無法載入 sample_battle.jpg: ' + err.message);
    }
  }

  /**
   * 執行 OCR 流程 (單圖)
   */
  async runOcrProcess(base64Image) {
    const statusText = document.getElementById('ocr-status-text');
    const progressBar = document.getElementById('ocr-progress-bar');
    const stepLoading = document.getElementById('ocr-step-loading');
    const stepResult = document.getElementById('ocr-step-result');

    stepLoading.classList.remove('hidden');
    stepResult.classList.add('hidden');

    try {
      const res = await window.guildOcr.recognize(base64Image, (percent, msg) => {
        if (progressBar) progressBar.style.width = `${percent}%`;
        if (statusText) statusText.textContent = msg;
      });

      if (res && res.success && res.members && res.members.length > 0) {
        const knownRoster = this.getKnownRosterMembers();
        this.pendingOcrResults = res.members.map(m => {
          this.applyRosterNameMatch(m, knownRoster);
          const item = this.calculateMetrics(m);
          item.sourceImage = base64Image;
          item.fileName = '截圖辨識';
          if (m._matchedByRoster) {
            item._matchedByRoster = m._matchedByRoster;
            item._rawOcrName = m._rawOcrName;
          }
          return item;
        });
        this.activePendingIndex = 0;
        this.showOcrVerificationStep(false);
      } else {
        alert('未能識別出成員資料，請確認截圖是否清晰，或嘗試手動輸入。');
        this.closeModal('ocr-modal');
      }
    } catch (err) {
      console.error(err);
      alert('辨識失敗: ' + err.message);
      this.closeModal('ocr-modal');
    }
  }

  /**
   * 顯示辨識校對抽屜
   */
  showOcrVerificationStep(preserveIndex = false) {
    const stepLoading = document.getElementById('ocr-step-loading');
    const stepResult = document.getElementById('ocr-step-result');
    stepLoading.classList.add('hidden');
    stepResult.classList.remove('hidden');

    // 若偵測到 Tesseract 辨識異常，顯示 Gemini Key 設定警告橫幅
    const warningEl = document.getElementById('ocr-tesseract-warning');
    if (warningEl) {
      if (this._pendingGeminiPrompt) {
        warningEl.classList.remove('hidden');
        this._pendingGeminiPrompt = false;
      } else {
        warningEl.classList.add('hidden');
      }
    }

    // 渲染校對總數（並標示有多少筆含未確定而留空的欄位）
    const suspectCount = this.pendingOcrResults.filter(m => !m.name || !m.leadership || !m.hp || !m.atk || !m.def || !m.pursuit).length;
    const countBadge = document.getElementById('ocr-detected-count');
    if (countBadge) {
      countBadge.textContent = suspectCount > 0
        ? `抓取到 ${this.pendingOcrResults.length} 筆資料（${suspectCount} 筆有留空待補欄位）`
        : `抓取到 ${this.pendingOcrResults.length} 筆會員資料`;
    }

    const totalCountEl = document.getElementById('ocr-total-count');
    if (totalCountEl) totalCountEl.textContent = this.pendingOcrResults.length;

    // 渲染校對列表 (未確定/辨識不到之欄位直接留空並以醒目框線提示，絕不填 0 或錯誤值)
    const tbody = document.getElementById('ocr-verify-tbody');
    tbody.innerHTML = this.pendingOcrResults.map((m, idx) => {
      const hasLead = Number(m.leadership) > 0;
      const hasHp = Number(m.hp) > 0;
      const hasAtk = Number(m.atk) > 0;
      const hasDef = Number(m.def) > 0;
      const hasPursuit = Number(m.pursuit) > 0;
      const isSuspect = (!m.name || !hasLead || !hasHp || !hasAtk || !hasDef || !hasPursuit);

      const blankCls = 'border-amber-500/80 bg-amber-950/40 text-amber-200 placeholder-amber-400/70';
      const nameClass = !m.name ? blankCls : 'border-slate-700 bg-slate-900 text-white';
      const leadClass = !hasLead ? blankCls : 'border-slate-700 bg-slate-900 text-cyan-300';
      const hpClass = !hasHp ? blankCls : 'border-slate-700 bg-slate-900 text-emerald-300';
      const atkClass = !hasAtk ? blankCls : 'border-slate-700 bg-slate-900 text-rose-300';
      const defClass = !hasDef ? blankCls : 'border-slate-700 bg-slate-900 text-amber-300';
      const pursuitClass = !hasPursuit ? blankCls : 'border-slate-700 bg-slate-900 text-purple-300';

      const defDisp = (hasHp && hasDef) ? m.calc_def : '<span class="text-slate-600">—</span>';
      const atkDisp = (hasAtk && hasPursuit) ? m.calc_atk : '<span class="text-slate-600">—</span>';
      const allStatsReady = hasHp && hasAtk && hasDef && hasPursuit;
      const pickDisp = allStatsReady ? m.calc_pick : '<span class="text-slate-600">—</span>';
      const totalDisp = allStatsReady ? m.calc_total : '<span class="text-slate-600">—</span>';
      const avgDisp = (allStatsReady && hasLead) ? m.calc_avg : '<span class="text-slate-600">—</span>';

      return `
      <tr id="ocr-row-${idx}" onclick="app.selectPendingMember(${idx})" class="border-b border-slate-700/80 hover:bg-slate-800/60 cursor-pointer transition">
        <td class="p-2 text-center text-slate-400 font-mono">
          ${idx + 1}
          ${isSuspect ? '<span title="此列有未能確定而留空的欄位，請對照左側截圖補填" class="inline-block w-1.5 h-1.5 rounded-full bg-amber-400 ml-0.5"></span>' : ''}
        </td>
        <td class="p-2">
          <div class="relative inline-block w-28">
            <input type="text" class="w-full border rounded px-2 py-1 font-medium focus:border-cyan-400 focus:outline-none ${m._matchedByRoster ? 'pr-6 border-emerald-600/80 bg-slate-900 text-white' : nameClass}" 
              value="${this.escapeHtml(m.name || '')}" placeholder="待填暱稱" ${m._matchedByRoster ? `title="已自動對應公會名冊（原辨識：${this.escapeHtml(m._rawOcrName || '')}）"` : ''} onclick="event.stopPropagation()" onchange="app.updatePendingMember(${idx}, 'name', this.value)">
            ${m._matchedByRoster ? `<span class="absolute right-1.5 top-1/2 -translate-y-1/2 text-[11px] text-emerald-400 pointer-events-none" title="已自動對應公會名冊（原辨識：${this.escapeHtml(m._rawOcrName || '')}）">✨</span>` : ''}
          </div>
        </td>
        <td class="p-2">
          <input type="number" class="w-20 border rounded px-2 py-1 text-right focus:border-cyan-400 focus:outline-none ${leadClass}" 
            value="${hasLead ? m.leadership : ''}" placeholder="待填" onclick="event.stopPropagation()" onchange="app.updatePendingMember(${idx}, 'leadership', this.value)">
        </td>
        <td class="p-2">
          <input type="number" class="w-24 border rounded px-2 py-1 text-right focus:border-cyan-400 focus:outline-none ${hpClass}" 
            value="${hasHp ? m.hp : ''}" placeholder="待填" onclick="event.stopPropagation()" onchange="app.updatePendingMember(${idx}, 'hp', this.value)">
        </td>
        <td class="p-2">
          <input type="number" class="w-24 border rounded px-2 py-1 text-right focus:border-cyan-400 focus:outline-none ${atkClass}" 
            value="${hasAtk ? m.atk : ''}" placeholder="待填" onclick="event.stopPropagation()" onchange="app.updatePendingMember(${idx}, 'atk', this.value)">
        </td>
        <td class="p-2">
          <input type="number" class="w-24 border rounded px-2 py-1 text-right focus:border-cyan-400 focus:outline-none ${defClass}" 
            value="${hasDef ? m.def : ''}" placeholder="待填" onclick="event.stopPropagation()" onchange="app.updatePendingMember(${idx}, 'def', this.value)">
        </td>
        <td class="p-2">
          <input type="number" class="w-24 border rounded px-2 py-1 text-right focus:border-cyan-400 focus:outline-none ${pursuitClass}" 
            value="${hasPursuit ? m.pursuit : ''}" placeholder="待填" onclick="event.stopPropagation()" onchange="app.updatePendingMember(${idx}, 'pursuit', this.value)">
        </td>
        <td class="p-2 text-right text-indigo-300 font-mono">${defDisp}</td>
        <td class="p-2 text-right text-orange-300 font-mono">${atkDisp}</td>
        <td class="p-2 text-right text-amber-300 font-mono">${pickDisp}</td>
        <td class="p-2 text-right text-cyan-300 font-mono">${totalDisp}</td>
        <td class="p-2 text-right text-cyan-400 font-bold font-mono">${avgDisp}</td>
        <td class="p-2 text-center">
          <button onclick="event.stopPropagation(); app.selectPendingMember(${idx});" class="text-cyan-400 hover:text-cyan-200 px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-mono">
            👁️ 原圖
          </button>
        </td>
        <td class="p-2 text-center">
          <button onclick="event.stopPropagation(); app.removePendingMember(${idx})" class="text-rose-400 hover:text-rose-300 p-1">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </td>
      </tr>
      `;
    }).join('');

    const targetIdx = preserveIndex ? this.activePendingIndex : 0;
    this.selectPendingMember(targetIdx);
  }

  /**
   * 點選特定成員以切換左側對照截圖
   */
  selectPendingMember(index) {
    if (!this.pendingOcrResults || this.pendingOcrResults.length === 0) return;
    if (index < 0) index = 0;
    if (index >= this.pendingOcrResults.length) index = this.pendingOcrResults.length - 1;

    this.activePendingIndex = index;
    const member = this.pendingOcrResults[index];

    // 更新索引指示與檔名
    const indexEl = document.getElementById('ocr-active-index');
    if (indexEl) indexEl.textContent = index + 1;
    const filenameEl = document.getElementById('ocr-active-filename');
    if (filenameEl) {
      filenameEl.textContent = member.fileName ? member.fileName : `截圖 #${index + 1}`;
      filenameEl.title = filenameEl.textContent;
    }

    // 更新左側原圖
    const previewImg = document.getElementById('ocr-preview-image');
    if (previewImg) {
      if (member.sourceImage) {
        previewImg.src = member.sourceImage;
      } else if (this.currentOcrImage) {
        previewImg.src = this.currentOcrImage;
      }
    }

    // 高亮右側選中行
    this.pendingOcrResults.forEach((_, i) => {
      const row = document.getElementById(`ocr-row-${i}`);
      if (row) {
        if (i === index) {
          row.classList.add('bg-cyan-950/70', 'ring-1', 'ring-cyan-500/80');
          row.classList.remove('hover:bg-slate-800/60');
          row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } else {
          row.classList.remove('bg-cyan-950/70', 'ring-1', 'ring-cyan-500/80');
          row.classList.add('hover:bg-slate-800/60');
        }
      }
    });
  }

  /**
   * 切換上一張截圖
   */
  prevPendingMember() {
    if (this.activePendingIndex > 0) {
      this.selectPendingMember(this.activePendingIndex - 1);
    }
  }

  /**
   * 切換下一張截圖
   */
  nextPendingMember() {
    if (this.activePendingIndex < this.pendingOcrResults.length - 1) {
      this.selectPendingMember(this.activePendingIndex + 1);
    }
  }

  /**
   * 放大檢視當前原圖 (Lightbox)
   */
  zoomActiveImage() {
    const member = this.pendingOcrResults[this.activePendingIndex];
    const imgSrc = member && member.sourceImage ? member.sourceImage : this.currentOcrImage;
    if (!imgSrc) return;

    const modal = document.getElementById('ocr-lightbox-modal');
    const zoomImg = document.getElementById('ocr-lightbox-image');
    const titleEl = document.getElementById('ocr-lightbox-title');

    if (zoomImg) zoomImg.src = imgSrc;
    if (titleEl) {
      const name = member ? (member.name || `第 ${this.activePendingIndex + 1} 筆`) : '';
      const fname = member && member.fileName ? ` (${member.fileName})` : '';
      titleEl.textContent = `原始截圖高解析對照 - ${name}${fname}`;
    }
    if (modal) modal.classList.remove('hidden');
  }

  /**
   * 關閉圖片放大檢視
   */
  closeLightbox() {
    const modal = document.getElementById('ocr-lightbox-modal');
    if (modal) modal.classList.add('hidden');
  }

  /**
   * 修改校對暫存中的數值
   */
  updatePendingMember(index, field, value) {
    if (!this.pendingOcrResults[index]) return;
    if (field === 'name') {
      this.pendingOcrResults[index].name = value;
    } else {
      this.pendingOcrResults[index][field] = parseFloat(value) || 0;
    }
    // 重新計算指標
    this.pendingOcrResults[index] = this.calculateMetrics(this.pendingOcrResults[index]);
    this.showOcrVerificationStep(true);
  }

  /**
   * 移除校對暫存中的某筆
   */
  removePendingMember(index) {
    this.pendingOcrResults.splice(index, 1);
    if (this.activePendingIndex >= this.pendingOcrResults.length) {
      this.activePendingIndex = Math.max(0, this.pendingOcrResults.length - 1);
    }
    this.showOcrVerificationStep(true);
  }

  /**
   * 確認套用 OCR 結果至公會名單（陸續存取與同名覆蓋）
   */
  applyOcrResults(mode = 'merge') {
    if (this.pendingOcrResults.length === 0) return;

    let updatedCount = 0;
    let addedCount = 0;

    for (let newM of this.pendingOcrResults) {
      // 剝除大體積的 Base64 sourceImage，但永久保留 imageUrl 與 fileName 供點選暱稱時核對
      const { sourceImage, ...cleanMember } = newM;

      let targetName = (cleanMember.name || '').trim();
      if (!targetName) {
        targetName = `蝸牛成員${this.members.length + 1}`;
      }
      const existingIdx = this.members.findIndex(m => (m.name || '').trim().toLowerCase() === targetName.toLowerCase());

      if (existingIdx !== -1) {
        // 同名成員：直接以新上傳的數值與截圖路徑覆蓋更新！
        this.members[existingIdx] = {
          ...this.members[existingIdx],
          ...cleanMember,
          name: targetName // 保持正確名稱
        };
        updatedCount++;
      } else {
        // 新成員：追加進公會名冊
        this.members.push({
          ...cleanMember,
          name: targetName,
          id: 'm_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5)
        });
        addedCount++;
      }
    }

    this.recalculateAll();
    this.closeModal('ocr-modal');

    let msg = `名冊更新完成！`;
    if (updatedCount > 0 && addedCount > 0) {
      msg = `已覆蓋更新 ${updatedCount} 位現有成員，並新增 ${addedCount} 位新成員！`;
    } else if (updatedCount > 0) {
      msg = `已成功覆蓋更新 ${updatedCount} 位成員之最新戰力數據！`;
    } else {
      msg = `已成功新增 ${addedCount} 位成員至名冊！`;
    }
  }

  /**
   * 新增空白成員
   */
  addNewMember() {
    const newMember = this.calculateMetrics({
      id: 'm_' + Date.now(),
      name: `蝸牛成員${this.members.length + 1}`,
      leadership: 4000,
      hp: 120000,
      atk: 25000,
      def: 20000,
      pursuit: 20000
    });
    this.members.unshift(newMember);
    this.saveToStorage();
    this.render();
    this.showToast('已新增成員，點擊各欄位可直接修改');
  }

  /**
   * 刪除成員
   */
  deleteMember(id) {
    if (confirm('確定要刪除這位成員嗎？')) {
      this.members = this.members.filter(m => m.id !== id);
      this.saveToStorage();
      this.render();
      this.showToast('已刪除成員');
    }
  }

  /**
   * 清空當前週所有成員
   */
  clearAllMembers() {
    if (this.members.length === 0) return;
    if (confirm(`確定要清空第 ${this.currentWeek} 週的所有成員資料嗎？此操作無法復原。`)) {
      this.members = [];
      this.saveToStorage();
      this.render();
      this.showToast('已清空名單');
    }
  }

  /**
   * 單元格即時編輯
   */
  updateMemberField(id, field, value) {
    const m = this.members.find(x => x.id === id);
    if (!m) return;
    if (field === 'name') {
      m.name = value.trim() || '未命名';
    } else {
      m[field] = parseFloat(value) || 0;
    }
    // 重新計算衍生欄位
    const updated = this.calculateMetrics(m);
    Object.assign(m, updated);
    this.saveToStorage();
    this.render();
  }

  /**
   * 匯出 Excel
   */
  exportExcel() {
    if (this.members.length === 0) {
      alert('目前沒有資料可匯出');
      return;
    }

    const exportRows = this.getSortedAndFilteredMembers().map((m, idx) => {
      const weekDiff = this.getMemberWeeklyPowerDiff(m);
      const stagInfo = this.getMemberStagnantInfo(m);
      return {
        "序號": idx + 1,
        "週戰力增減": weekDiff.isNew ? "NEW" : (weekDiff.diff > 0 ? `+${weekDiff.diff}` : `${weekDiff.diff}`),
        "更新狀態": stagInfo.isStagnant ? `⚠️ 停滯 ${stagInfo.stagnantWeeks} 週` : (stagInfo.stagnantWeeks > 0 ? `持平 ${stagInfo.stagnantWeeks} 週` : (weekDiff.isNew ? "NEW" : "已更新")),
        "遊戲暱稱": m.name,
        "領導力": m.leadership,
        "血量(K)": m.hp,
        "攻擊(K)": m.atk,
        "防禦(K)": m.def,
        "追擊(K)": m.pursuit,
        "防": m.calc_def,
        "攻": m.calc_atk,
        "選": m.calc_pick,
        "總": m.calc_total,
        "均": m.calc_avg
      };
    });

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `第${this.currentWeek}週統計`);
    XLSX.writeFile(wb, `最強蝸牛公會數據_第${this.currentWeek}週.xlsx`);
    this.showToast('已匯出 Excel 檔案！');
  }

  /**
   * 處理上傳 Excel 檔案 (.xlsx, .xls, .csv)
   */
  async handleExcelUpload(files) {
    if (!files || files.length === 0) return;
    const file = files[0];
    const fileName = file.name || '未命名檔案';
    const ext = fileName.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      alert('請選取有效的 Excel 檔案 (.xlsx, .xls) 或 CSV 檔案！');
      return;
    }

    this.showToast(`正在讀取並解析檔案【${fileName}】...`);

    try {
      if (typeof XLSX === 'undefined') {
        throw new Error('瀏覽器尚未載入 SheetJS (XLSX) 解析套件，請檢查網路連線或重新整理頁面！');
      }

      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      if (!workbook || !workbook.SheetNames || workbook.SheetNames.length === 0) {
        throw new Error('Excel 檔案內未找到任何工作表！');
      }

      // 讀取第一個工作表
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
      if (!rows || rows.length === 0) {
        throw new Error('選取的 Excel 工作表內容為空！');
      }

      const parsedMembers = this.parseExcelRows(rows);
      if (parsedMembers.length === 0) {
        throw new Error('未能從 Excel 中識別到有效成員數據，請確認檔案包含玩家暱稱與屬性數值！');
      }

      this.pendingExcelResults = parsedMembers;
      this.pendingExcelFileName = fileName;

      // 顯示預覽 Modal
      const filenameEl = document.getElementById('excel-import-filename');
      const badgeEl = document.getElementById('excel-import-count-badge');
      if (filenameEl) filenameEl.textContent = `檔案名稱：${fileName} (工作表: ${firstSheetName})`;
      if (badgeEl) badgeEl.textContent = `成功讀取 ${parsedMembers.length} 筆成員資料`;

      this.renderExcelImportTable();
      this.openModal('excel-import-modal');
      this.showToast(`成功解析 ${parsedMembers.length} 筆資料，請於視窗中校對！`);
    } catch (err) {
      console.error('Excel 解析異常:', err);
      alert('Excel 讀取失敗: ' + (err.message || String(err)));
    } finally {
      // 重設 input 允許重複選取相同檔名
      const inputEl = document.getElementById('excel-file-input');
      if (inputEl) inputEl.value = '';
    }
  }

  /**
   * 解析 Excel 二維行陣列為會員物件 (支援各種表頭別名、無表頭容錯與單位自適應)
   */
  parseExcelRows(rows) {
    if (!rows || rows.length === 0) return [];

    let headerRowIdx = -1;
    let colMap = { name: -1, leadership: -1, hp: -1, atk: -1, def: -1, pursuit: -1 };

    // 掃描前 15 行尋找表頭行
    for (let r = 0; r < Math.min(15, rows.length); r++) {
      const row = rows[r];
      if (!Array.isArray(row)) continue;

      let foundMatches = 0;
      let tempMap = { name: -1, leadership: -1, hp: -1, atk: -1, def: -1, pursuit: -1 };

      row.forEach((cell, colIdx) => {
        const text = String(cell || '').trim();
        if (!text) return;
        const clean = text.replace(/[\s\(\)（）_\[\]【】]/g, '').toUpperCase();

        // 排除明顯是序號/排名的欄位
        const isIndexCol = /^(序號|編號|NO|NUM|INDEX|RANK|排名|名次)$/i.test(clean);

        // 暱稱欄位 (更加寬鬆，匹配遊戲暱稱、成員名、玩家、姓名、ID 等)
        if (!isIndexCol && tempMap.name === -1) {
          if (/^(遊戲暱稱|暱稱|成員|玩家|名字|名稱|姓名|NAME|ID|帳號|會員|蝸牛|角色|隊員|成員名|玩家暱稱|遊戲名)$/i.test(clean) ||
              (clean.includes('暱稱') || clean.includes('成員') || clean.includes('玩家')) && !clean.includes('戰力') && !clean.includes('率')) {
            tempMap.name = colIdx;
            foundMatches++;
          }
        }

        // 領導力欄位
        if (tempMap.leadership === -1) {
          if (/^(領導力|領導|統帥|統率|領|LEADERSHIP|LEADER|LEAD|軍隊)$/i.test(clean) ||
              (clean.includes('領導') || clean.includes('統帥') || clean.includes('統率'))) {
            tempMap.leadership = colIdx;
            foundMatches++;
          }
        }

        // 血量欄位
        if (tempMap.hp === -1) {
          if (/^(血量|生命|HP|血量K|生命K|HPK|生命值|血|生命力|HEALTH)$/i.test(clean) ||
              (clean.includes('血量') || clean.includes('生命') || clean.includes('HP'))) {
            tempMap.hp = colIdx;
            foundMatches++;
          }
        }

        // 攻擊欄位
        if (tempMap.atk === -1) {
          if (/^(攻擊|物攻|ATK|攻擊K|物攻K|ATKK|攻擊力|攻|ATTACK)$/i.test(clean) ||
              (clean.includes('攻擊') || clean.includes('物攻') || clean === '攻' || clean.includes('ATK'))) {
            tempMap.atk = colIdx;
            foundMatches++;
          }
        }

        // 防禦欄位
        if (tempMap.def === -1) {
          if (/^(防禦|防御|物防|DEF|防禦K|防御K|物防K|DEFK|防禦力|防|DEFENSE)$/i.test(clean) ||
              (clean.includes('防禦') || clean.includes('防御') || clean.includes('物防') || clean === '防' || clean.includes('DEF'))) {
            tempMap.def = colIdx;
            foundMatches++;
          }
        }

        // 追擊欄位
        if (tempMap.pursuit === -1) {
          if (/^(追擊|追击|SPD|PURSUIT|追擊K|追击K|SPDK|追擊力|追|SPEED)$/i.test(clean) ||
              (clean.includes('追擊') || clean.includes('追击') || clean === '追' || clean.includes('SPD') || clean.includes('PURSUIT'))) {
            tempMap.pursuit = colIdx;
            foundMatches++;
          }
        }
      });

      // 只要匹配到暱稱 + 任一數值，或者匹配到至少 2 個關鍵表頭
      if (foundMatches >= 2 || (tempMap.name !== -1 && foundMatches >= 1)) {
        headerRowIdx = r;
        colMap = tempMap;
        break;
      }
    }

    // 若未識別到表頭（無表頭的純數據文件）
    if (headerRowIdx === -1) {
      // 檢查第一筆有效資料的第一欄是否為純數字序號 (例如 1, 2, 3...)
      const firstValidRow = rows.find(r => Array.isArray(r) && r.some(c => String(c).trim() !== ''));
      if (firstValidRow) {
        const firstCell = String(firstValidRow[0] || '').trim();
        const secondCell = String(firstValidRow[1] || '').trim();
        const isFirstCellNumber = /^\d+$/.test(firstCell) && parseInt(firstCell, 10) <= 200;
        const isSecondCellText = secondCell && isNaN(Number(secondCell));

        if (isFirstCellNumber && isSecondCellText) {
          // 第 0 欄是序號，第 1 欄是暱稱
          colMap = { name: 1, leadership: 2, hp: 3, atk: 4, def: 5, pursuit: 6 };
          headerRowIdx = -1;
        } else {
          // 第 0 欄直接是暱稱
          colMap = { name: 0, leadership: 1, hp: 2, atk: 3, def: 4, pursuit: 5 };
          headerRowIdx = -1;
        }
      } else {
        colMap = { name: 0, leadership: 1, hp: 2, atk: 3, def: 4, pursuit: 5 };
      }
    }

    const members = [];
    const dataStartRow = headerRowIdx + 1;

    for (let r = dataStartRow; r < rows.length; r++) {
      const row = rows[r];
      if (!Array.isArray(row) || row.length === 0) continue;

      let rawName = colMap.name !== -1 ? String(row[colMap.name] || '').trim() : '';
      if (!rawName || rawName === 'undefined' || rawName === 'null') continue;

      // 排除總計/合計/說明等非成員行
      if (/^(合計|總計|平均|總和|備註|說明|統計|總計數|AVERAGE|TOTAL)$/i.test(rawName)) continue;

      // 提取數值
      let leadership = colMap.leadership !== -1 ? this.parseExcelStatNumber(row[colMap.leadership]) : 0;
      let hp = colMap.hp !== -1 ? this.parseExcelStatNumber(row[colMap.hp]) : 0;
      let atk = colMap.atk !== -1 ? this.parseExcelStatNumber(row[colMap.atk]) : 0;
      let def = colMap.def !== -1 ? this.parseExcelStatNumber(row[colMap.def]) : 0;
      let pursuit = colMap.pursuit !== -1 ? this.parseExcelStatNumber(row[colMap.pursuit]) : 0;

      // 領導力若是 3540/3540 等格式
      if (typeof row[colMap.leadership] === 'string' && row[colMap.leadership].includes('/')) {
        const parts = row[colMap.leadership].split('/');
        leadership = parseInt(parts[0], 10) || leadership;
      }

      // 名字清洗（若包含開頭前綴符號或引號）
      let cleanName = rawName.replace(/^["'“”‘’+＋\-_#@\s]+|["'“”‘’\s]+$/g, '').trim();

      const memberObj = {
        name: cleanName || rawName,
        leadership,
        hp,
        atk,
        def,
        pursuit
      };

      const calculated = this.calculateMetrics(memberObj);
      members.push(calculated);
    }

    return members;
  }

  /**
   * 智慧轉換 Excel 儲存格數值為標準整數 (單位: K)
   */
  parseExcelStatNumber(val) {
    if (val === undefined || val === null || val === '') return 0;
    if (typeof val === 'number') {
      if (val > 1000000) return Math.round(val / 1000);
      return Math.round(val);
    }

    let s = String(val).trim().replace(/,/g, '');
    const isM = /[Mm]/.test(s);
    const cleanNum = s.replace(/[^\d.]/g, '');
    if (!cleanNum) return 0;
    let num = parseFloat(cleanNum);
    if (isNaN(num)) return 0;

    if (isM) {
      return Math.round(num * 1000);
    }
    if (num > 1000000) {
      return Math.round(num / 1000);
    }
    return Math.round(num);
  }

  /**
   * 渲染 Excel 匯入校對預覽清單
   */
  renderExcelImportTable() {
    const tbody = document.getElementById('excel-import-tbody');
    if (!tbody) return;

    if (!this.pendingExcelResults || this.pendingExcelResults.length === 0) {
      tbody.innerHTML = `<tr><td colspan="13" class="text-center py-12 text-slate-500">無有效成員資料，請重新選取檔案。</td></tr>`;
      return;
    }

    tbody.innerHTML = this.pendingExcelResults.map((m, idx) => {
      return `
        <tr class="hover:bg-slate-900 border-b border-slate-800/80 transition-colors">
          <td class="p-2 text-center font-mono text-slate-500">${idx + 1}</td>
          <td class="p-1">
            <input type="text" value="${this.escapeHtml(m.name)}" 
              onchange="app.updateExcelPendingField(${idx}, 'name', this.value)"
              class="w-full bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-white font-bold text-xs focus:border-cyan-400 focus:outline-none">
          </td>
          <td class="p-1">
            <input type="number" value="${m.leadership}" 
              onchange="app.updateExcelPendingField(${idx}, 'leadership', this.value)"
              class="w-full bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-right text-cyan-300 font-mono text-xs focus:border-cyan-400 focus:outline-none">
          </td>
          <td class="p-1">
            <input type="number" value="${m.hp}" 
              onchange="app.updateExcelPendingField(${idx}, 'hp', this.value)"
              class="w-full bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-right text-slate-200 font-mono text-xs focus:border-cyan-400 focus:outline-none">
          </td>
          <td class="p-1">
            <input type="number" value="${m.atk}" 
              onchange="app.updateExcelPendingField(${idx}, 'atk', this.value)"
              class="w-full bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-right text-slate-200 font-mono text-xs focus:border-cyan-400 focus:outline-none">
          </td>
          <td class="p-1">
            <input type="number" value="${m.def}" 
              onchange="app.updateExcelPendingField(${idx}, 'def', this.value)"
              class="w-full bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-right text-slate-200 font-mono text-xs focus:border-cyan-400 focus:outline-none">
          </td>
          <td class="p-1">
            <input type="number" value="${m.pursuit}" 
              onchange="app.updateExcelPendingField(${idx}, 'pursuit', this.value)"
              class="w-full bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-right text-slate-200 font-mono text-xs focus:border-cyan-400 focus:outline-none">
          </td>
          <td class="p-2 text-right font-mono text-indigo-300 font-semibold">${m.calc_def}</td>
          <td class="p-2 text-right font-mono text-orange-300 font-semibold">${m.calc_atk}</td>
          <td class="p-2 text-right font-mono text-amber-300 font-semibold">${m.calc_pick}</td>
          <td class="p-2 text-right font-mono text-cyan-300 font-bold">${m.calc_total}</td>
          <td class="p-2 text-right font-mono text-cyan-400 font-extrabold">${m.calc_avg}</td>
          <td class="p-1 text-center">
            <button onclick="app.removeExcelPendingRow(${idx})" class="p-1 text-slate-500 hover:text-rose-400 transition" title="移除此列">
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }

  /**
   * 更新 Excel 預覽清單中的特定欄位並即時重新計算
   */
  updateExcelPendingField(idx, field, val) {
    if (!this.pendingExcelResults || !this.pendingExcelResults[idx]) return;
    const item = this.pendingExcelResults[idx];
    if (field === 'name') {
      item.name = String(val).trim();
    } else {
      item[field] = parseFloat(val) || 0;
    }
    const recalced = this.calculateMetrics(item);
    this.pendingExcelResults[idx] = recalced;
    this.renderExcelImportTable();
  }

  /**
   * 移除 Excel 預覽清單中的特定行
   */
  removeExcelPendingRow(idx) {
    if (!this.pendingExcelResults) return;
    this.pendingExcelResults.splice(idx, 1);
    const badgeEl = document.getElementById('excel-import-count-badge');
    if (badgeEl) badgeEl.textContent = `成功讀取 ${this.pendingExcelResults.length} 筆`;
    this.renderExcelImportTable();
  }

  /**
   * 將 Excel 辨識數據寫入公會名冊 (支援 overwrite 完全覆蓋 與 merge 追加/更新)
   */
  applyExcelResults(mode = 'merge') {
    if (!this.pendingExcelResults || this.pendingExcelResults.length === 0) {
      alert('目前沒有待寫入的 Excel 資料！');
      return;
    }

    if (mode === 'overwrite') {
      if (!confirm(`確定要清除第 ${this.currentWeek} 週現有名單，改為這 ${this.pendingExcelResults.length} 位 Excel 成員嗎？`)) {
        return;
      }
      this.members = [...this.pendingExcelResults];
    } else {
      let updatedCount = 0;
      let newCount = 0;
      this.pendingExcelResults.forEach(newM => {
        const existIdx = this.members.findIndex(m => (m.name || '').toLowerCase() === (newM.name || '').toLowerCase());
        if (existIdx >= 0) {
          this.members[existIdx] = { ...this.members[existIdx], ...newM };
          updatedCount++;
        } else {
          this.members.push(newM);
          newCount++;
        }
      });
    }

    // 重算指標與更新
    this.members = this.members.map(m => this.calculateMetrics(m));
    this.saveToStorage();
    this.render();
    this.closeModal('excel-import-modal');
    this.showToast(`🎉 成功從 Excel 匯入 ${this.pendingExcelResults.length} 位成員資料！`);
    this.pendingExcelResults = [];
  }

  /**
   * 下載官方標準 Excel 匯入範本
   */
  downloadExcelTemplate() {
    const templateRows = [
      {
        "遊戲暱稱": "Europa",
        "領導力": 3751,
        "血量(K)": 107000,
        "攻擊(K)": 20600,
        "防禦(K)": 19200,
        "追擊(K)": 21300
      },
      {
        "遊戲暱稱": "命不語",
        "領導力": 3402,
        "血量(K)": 100000,
        "攻擊(K)": 21700,
        "防禦(K)": 16600,
        "追擊(K)": 23500
      },
      {
        "遊戲暱稱": "李老闆",
        "領導力": 3540,
        "血量(K)": 98100,
        "攻擊(K)": 22100,
        "防禦(K)": 17200,
        "追擊(K)": 19700
      },
      {
        "遊戲暱稱": "四歲",
        "領導力": 2940,
        "血量(K)": 64900,
        "攻擊(K)": 13300,
        "防禦(K)": 9370,
        "追擊(K)": 11700
      }
    ];

    const ws = XLSX.utils.json_to_sheet(templateRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "公會戰力名冊");
    XLSX.writeFile(wb, "最強蝸牛公會名冊_匯入範本.xlsx");
    this.showToast('已下載 Excel 匯入標準範本！');
  }

  /**
   * 匯出 Line / Discord 週報排版
   */
  copyReport() {
    if (this.members.length === 0) {
      alert('目前沒有資料可產生週報');
      return;
    }
    const sorted = [...this.members].sort((a, b) => (b.calc_total || 0) - (a.calc_total || 0));
    let text = `🐌【蝸牛之家 第 ${this.currentWeek} 週 公會戰力週報】🐌\n`;
    text += `📅 日期：${new Date().toLocaleDateString()}\n`;
    text += `👥 成員人數：${this.members.length} 人\n`;
    text += `📊 全員平均分：${(this.members.reduce((a, b) => a + (b.calc_avg || 0), 0) / (this.members.length || 1)).toFixed(1)}\n`;
    text += `────────────────────\n`;
    text += `【🏆 本週總戰力前 15 名】\n`;

    sorted.slice(0, 15).forEach((m, i) => {
      const medal = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : `${i+1}.`));
      text += `${medal} ${m.name} | 均:${m.calc_avg} | 總:${m.calc_total} | 攻:${m.calc_atk} | 防:${m.calc_def}\n`;
    });

    if (sorted.length > 15) {
      text += `...其餘 ${sorted.length - 15} 位成員已收錄於後台系統。\n`;
    }
    text += `────────────────────\n`;
    text += `各位公會戰鬥員請繼續加油！🐌💨`;

    navigator.clipboard.writeText(text).then(() => {
      this.showToast('公會週報已複製到剪貼簿，可直接貼到 Line / Discord！');
    }).catch(() => {
      prompt('請手動複製以下週報內容：', text);
    });
  }

  /**
   * 計算成員相較於上週的戰力浮動差異 (若為新成員則回傳 isNew: true)
   */
  getMemberWeeklyPowerDiff(m) {
    if (!m || !m.name) return { isNew: true, diff: 0, text: 'NEW' };
    const prevWeekNum = this.currentWeek - 1;
    if (prevWeekNum < 1) {
      return { isNew: true, diff: 0, text: 'NEW' };
    }
    const prevMembers = this.weeksData[prevWeekNum] || [];
    if (prevMembers.length === 0) {
      return { isNew: true, diff: 0, text: 'NEW' };
    }
    const prevMember = prevMembers.find(pm => (pm.name || '').trim().toLowerCase() === (m.name || '').trim().toLowerCase());
    if (!prevMember) {
      return { isNew: true, diff: 0, text: 'NEW' };
    }
    const curPower = Number(m.calc_total) || 0;
    const prevPower = Number(prevMember.calc_total) || 0;
    const diff = Math.round((curPower - prevPower) * 10) / 10;
    return { isNew: false, diff, text: diff > 0 ? `+${diff}` : `${diff}` };
  }

  /**
   * 計算成員數據連續未變更/持平週數 (超過 8 週自動警示提醒更新)
   */
  getMemberStagnantInfo(m) {
    if (!m || !m.name) return { stagnantWeeks: 0, isStagnant: false, label: '正常', lastChangedWeek: this.currentWeek };

    // 若成員物件已明確手動指定停滯週數，以此優先
    if (typeof m.stagnantWeeks === 'number' && m.stagnantWeeks > 0) {
      const sw = m.stagnantWeeks;
      const isStag = sw >= (this.stagnantThreshold || 8);
      return {
        stagnantWeeks: sw,
        isStagnant: isStag,
        label: isStag ? `⚠️ 停滯 ${sw} 週` : `持平 ${sw} 週`,
        lastChangedWeek: Math.max(1, this.currentWeek - sw)
      };
    }

    // 自動依歷史週次由近至遠回溯檢查
    const curWeek = this.currentWeek;
    const curPower = Number(m.calc_total) || 0;
    let count = 0;

    for (let w = curWeek - 1; w >= 1; w--) {
      const weekList = this.weeksData[w] || [];
      const pastM = weekList.find(p => (p.name || '').trim().toLowerCase() === (m.name || '').trim().toLowerCase());
      if (!pastM) {
        // 該歷史週次中無此人，連續記錄中斷
        break;
      }
      const pastPower = Number(pastM.calc_total) || 0;
      // 戰力總值與四圍屬性皆持平
      const isPowerEqual = Math.abs(curPower - pastPower) < 0.1;
      const isStatsEqual = Number(pastM.hp) === Number(m.hp) && 
                           Number(pastM.atk) === Number(m.atk) && 
                           Number(pastM.def) === Number(m.def) && 
                           Number(pastM.pursuit) === Number(m.pursuit);

      if (isPowerEqual && isStatsEqual) {
        count++;
      } else {
        // 數據發生變化，中斷連續持平
        break;
      }
    }

    const threshold = this.stagnantThreshold || 8;
    const isStagnant = count >= threshold;
    return {
      stagnantWeeks: count,
      isStagnant,
      label: isStagnant ? `⚠️ 停滯 ${count} 週` : (count > 0 ? `持平 ${count} 週` : '本週已更'),
      lastChangedWeek: Math.max(1, curWeek - count)
    };
  }

  /**
   * 取得過濾與排序後的成員
   */
  getSortedAndFilteredMembers() {
    let list = [...this.members];

    // 搜尋過濾
    if (this.searchQuery) {
      list = list.filter(m => (m.name || '').toLowerCase().includes(this.searchQuery));
    }

    // 僅看超過 8 週未更新過濾
    if (this.onlyStagnantFilter) {
      list = list.filter(m => this.getMemberStagnantInfo(m).isStagnant);
    }

    // 欄位排序
    list.sort((a, b) => {
      if (this.sortColumn === 'power_change') {
        const diffA = this.getMemberWeeklyPowerDiff(a);
        const diffB = this.getMemberWeeklyPowerDiff(b);
        const valA = diffA.isNew ? 99999999 : diffA.diff;
        const valB = diffB.isNew ? 99999999 : diffB.diff;
        return this.sortDirection === 'asc' ? valA - valB : valB - valA;
      }

      if (this.sortColumn === 'stagnant_weeks') {
        const swA = this.getMemberStagnantInfo(a).stagnantWeeks;
        const swB = this.getMemberStagnantInfo(b).stagnantWeeks;
        return this.sortDirection === 'asc' ? swA - swB : swB - swA;
      }

      let valA = a[this.sortColumn];
      let valB = b[this.sortColumn];

      if (typeof valA === 'string') {
        return this.sortDirection === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      valA = parseFloat(valA) || 0;
      valB = parseFloat(valB) || 0;
      return this.sortDirection === 'asc' ? valA - valB : valB - valA;
    });

    return list;
  }

  /**
   * 渲染整個應用
   */
  render() {
    this.renderHeaderStats();
    this.renderGuildNoticePanel();
    this.renderWeekSelector();
    this.renderTable();
    this.renderVanguardTable();
    this.renderPenaltyTable();
    this.updatePenaltyMemberDatalist();
    this.renderSpeciesSubTabs();
    if (this.currentTab === 'species') {
      this.renderSpeciesTab();
    }
  }

  /**
   * 渲染頂部指標
   */
  renderHeaderStats() {
    const totalMembers = this.members.length;
    const avgScore = totalMembers > 0 ? (this.members.reduce((a, b) => a + (b.calc_avg || 0), 0) / totalMembers).toFixed(1) : 0;
    const totalPower = totalMembers > 0 ? Math.round(this.members.reduce((a, b) => a + (b.calc_total || 0), 0)) : 0;
    // 依使用者需求：本週戰力 MVP 顯示「總戰力第一名」
    const topMember = totalMembers > 0 ? [...this.members].sort((a,b) => (b.calc_total || 0) - (a.calc_total || 0))[0] : null;

    // 計算超過 8 週未更新人數
    const stagnantCount = this.members.filter(m => this.getMemberStagnantInfo(m).isStagnant).length;

    document.getElementById('stat-member-count').textContent = totalMembers;
    document.getElementById('stat-avg-score').textContent = avgScore;
    document.getElementById('stat-total-power').textContent = totalPower.toLocaleString();
    document.getElementById('stat-mvp').textContent = topMember ? topMember.name : '暫無';

    const statStagEl = document.getElementById('stat-stagnant-count');
    if (statStagEl) statStagEl.textContent = stagnantCount;
    const filterStagEl = document.getElementById('filter-stagnant-count');
    if (filterStagEl) filterStagEl.textContent = stagnantCount;
  }

  /**
   * 渲染週次選單
   */
  renderWeekSelector() {
    const select = document.getElementById('week-select');
    if (!select) return;
    const weeks = Object.keys(this.weeksData).map(Number).sort((a, b) => a - b);
    select.innerHTML = weeks.map(w => `
      <option value="${w}" ${w === this.currentWeek ? 'selected' : ''}>第 ${w} 週</option>
    `).join('');

    // 防呆：更新「刪除本週」按鈕啟用/禁用狀態
    const delBtn = document.getElementById('btn-delete-week');
    if (delBtn) {
      if (this.currentWeek === 1) {
        delBtn.disabled = true;
        delBtn.classList.add('opacity-30', 'cursor-not-allowed');
        delBtn.classList.remove('hover:bg-rose-950/60', 'hover:text-rose-300');
        delBtn.title = '【防呆保護】第 1 週為基準週次，不可刪除';
      } else {
        delBtn.disabled = false;
        delBtn.classList.remove('opacity-30', 'cursor-not-allowed');
        delBtn.classList.add('hover:bg-rose-950/60', 'hover:text-rose-300');
        delBtn.title = `刪除第 ${this.currentWeek} 週名冊`;
      }
    }
  }

  /**
   * 取得懲罰標籤之樣式 Class
   */
  getPenaltyBadgeClass(pen) {
    if (!pen) return '';
    if (pen.status === '已銷假/補救') {
      return 'bg-slate-800/80 text-slate-400 border border-slate-700 line-through opacity-75';
    }
    const act = (pen.action || '').replace(/\s+/g, '');
    if (act.includes('取消敢死隊')) {
      return 'bg-rose-950 text-rose-200 border border-rose-600 ring-1 ring-rose-500/50';
    }
    if (act.includes('警告2')) {
      return 'bg-amber-950 text-orange-200 border border-orange-600';
    }
    return 'bg-amber-950/90 text-amber-300 border border-amber-700';
  }

  /**
   * 渲染主表格內容
   */
  renderTable() {
    const list = this.getSortedAndFilteredMembers();
    const tbody = document.getElementById('guild-tbody');
    const emptyState = document.getElementById('table-empty-state');
    const tableContainer = document.getElementById('table-container');

    if (list.length === 0) {
      if (this.searchQuery) {
        tbody.innerHTML = `<tr><td colspan="15" class="text-center py-12 text-slate-400">找不到包含「${this.escapeHtml(this.searchQuery)}」的成員</td></tr>`;
        emptyState.classList.add('hidden');
        tableContainer.classList.remove('hidden');
      } else {
        tableContainer.classList.add('hidden');
        emptyState.classList.remove('hidden');
      }
      return;
    }

    tableContainer.classList.remove('hidden');
    emptyState.classList.add('hidden');

    tbody.innerHTML = list.map((m, idx) => {
      const pen = this.penalties.find(p => (p.name || '').trim().toLowerCase() === (m.name || '').trim().toLowerCase());
      const weekDiff = this.getMemberWeeklyPowerDiff(m);
      const stagInfo = this.getMemberStagnantInfo(m);

      let diffHtml = '';
      if (weekDiff.isNew) {
        diffHtml = `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-950/90 text-emerald-300 border border-emerald-700/80 shadow-sm font-mono tracking-wider">NEW</span>`;
      } else if (weekDiff.diff > 0) {
        diffHtml = `<span class="text-emerald-400 font-mono font-bold text-xs inline-flex items-center gap-0.5" title="相較上週提升 ${weekDiff.diff.toLocaleString()} 戰力">▲+${weekDiff.diff.toLocaleString()}</span>`;
      } else if (weekDiff.diff < 0) {
        diffHtml = `<span class="text-rose-400 font-mono font-bold text-xs inline-flex items-center gap-0.5" title="相較上週下降 ${Math.abs(weekDiff.diff).toLocaleString()} 戰力">▼${weekDiff.diff.toLocaleString()}</span>`;
      } else {
        diffHtml = `<span class="text-slate-500 font-mono text-xs" title="戰力與上週持平">-</span>`;
      }

      // 新增欄位：更新狀態 HTML (超過 8 週無變化亮黃警示)
      let stagHtml = '';
      if (stagInfo.isStagnant) {
        stagHtml = `
          <button onclick="app.copySingleMemberReminder('${this.escapeHtml(m.name)}', ${stagInfo.stagnantWeeks})" 
            title="【警告】該成員數據已連續 ${stagInfo.stagnantWeeks} 週完全無變更！點擊複製個別催繳提醒" 
            class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-950 text-amber-300 border border-amber-600 ring-1 ring-amber-500/50 shadow-sm hover:scale-105 transition cursor-pointer">
            <span>⚠️</span>
            <span>停滯 ${stagInfo.stagnantWeeks} 週</span>
          </button>
        `;
      } else if (stagInfo.stagnantWeeks > 0) {
        stagHtml = `<span class="text-slate-400 font-mono text-xs" title="數據已連續持平 ${stagInfo.stagnantWeeks} 週">持平 ${stagInfo.stagnantWeeks} 週</span>`;
      } else if (weekDiff.isNew) {
        stagHtml = `<span class="text-cyan-400 font-mono text-xs font-bold">NEW</span>`;
      } else {
        stagHtml = `<span class="text-emerald-400 font-mono text-xs font-semibold" title="本週戰力有變更">✅ 已更新</span>`;
      }

      const safeId = encodeURIComponent(m.id || '');
      const safeName = encodeURIComponent(m.name || '');
      const rowHighlightClass = stagInfo.isStagnant ? 'bg-amber-950/15 border-amber-900/40' : 'border-slate-800';

      return `
      <tr class="hover:bg-slate-800/60 transition-colors border-b ${rowHighlightClass}">
        <td class="text-center py-1.5">
          ${diffHtml}
        </td>
        <td class="text-center py-1.5">
          ${stagHtml}
        </td>
        <td class="text-left font-medium text-white py-1.5">
          <div class="flex items-center space-x-1.5">
            <span class="text-xs text-slate-500 font-mono w-5 inline-block shrink-0">${idx + 1}</span>
            <span class="cursor-pointer hover:text-cyan-400 font-bold truncate max-w-[110px] flex items-center gap-1 group" title="點擊開啟截圖核對與資料校正：${this.escapeHtml(m.name)}" onclick="app.openMemberVerifyModal(${idx})">
              <span>${this.escapeHtml(m.name)}</span>
              ${stagInfo.isStagnant ? '<span class="text-amber-400 text-xs shrink-0" title="超過 8 週數據無變化，需提醒更新">⚠️</span>' : ''}
              <span class="text-[10px] text-slate-500 group-hover:text-cyan-400">🔍</span>
            </span>
          </div>
        </td>
        <td>
          <input type="number" class="w-12 bg-transparent text-right font-mono text-cyan-300 hover:bg-slate-800/80 focus:bg-slate-900 focus:border-cyan-400 border border-transparent rounded px-1 py-0.5 focus:outline-none"
            value="${m.leadership}" onchange="app.updateMemberField('${m.id}', 'leadership', this.value)">
        </td>
        <td>
          <input type="number" class="w-16 bg-transparent text-right font-mono text-emerald-300 hover:bg-slate-800/80 focus:bg-slate-900 focus:border-cyan-400 border border-transparent rounded px-1 py-0.5 focus:outline-none"
            value="${m.hp}" onchange="app.updateMemberField('${m.id}', 'hp', this.value)">
        </td>
        <td>
          <input type="number" class="w-16 bg-transparent text-right font-mono text-rose-300 hover:bg-slate-800/80 focus:bg-slate-900 focus:border-cyan-400 border border-transparent rounded px-1 py-0.5 focus:outline-none"
            value="${m.atk}" onchange="app.updateMemberField('${m.id}', 'atk', this.value)">
        </td>
        <td>
          <input type="number" class="w-16 bg-transparent text-right font-mono text-amber-300 hover:bg-slate-800/80 focus:bg-slate-900 focus:border-cyan-400 border border-transparent rounded px-1 py-0.5 focus:outline-none"
            value="${m.def}" onchange="app.updateMemberField('${m.id}', 'def', this.value)">
        </td>
        <td>
          <input type="number" class="w-16 bg-transparent text-right font-mono text-purple-300 hover:bg-slate-800/80 focus:bg-slate-900 focus:border-cyan-400 border border-transparent rounded px-1 py-0.5 focus:outline-none"
            value="${m.pursuit}" onchange="app.updateMemberField('${m.id}', 'pursuit', this.value)">
        </td>
        <td class="font-mono text-indigo-300 font-semibold bg-indigo-950/20">${(m.calc_def || 0).toLocaleString()}</td>
        <td class="font-mono text-orange-300 font-semibold bg-orange-950/20">${(m.calc_atk || 0).toLocaleString()}</td>
        <td class="font-mono text-amber-200 font-medium">${(m.calc_pick || 0).toLocaleString()}</td>
        <td class="font-mono text-cyan-200 font-bold bg-cyan-950/20">${(m.calc_total || 0).toLocaleString()}</td>
        <td class="font-mono font-extrabold text-cyan-400 text-sm bg-cyan-900/30">${Number(m.calc_avg || 0).toFixed(1)}</td>
        <td class="text-center">
          ${pen ? `
            <button onclick="app.openPenaltyModalByIndex(${idx})" title="點擊修改處分：${this.escapeHtml(pen.action)} [${this.escapeHtml(pen.reason)}] - 狀態:${pen.status}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${this.getPenaltyBadgeClass(pen)} hover:scale-105 transition shadow-sm cursor-pointer">
              <span>${pen.action === '取消敢死隊資格' ? '🚫' : '⚠️'}</span>
              <span class="truncate max-w-[70px]">${this.escapeHtml(pen.action)}</span>
            </button>
          ` : `
            <button onclick="app.openPenaltyModalByIndex(${idx})" title="在總表上直接登記處分與原因" class="text-slate-400 hover:text-rose-300 hover:bg-rose-950/40 border border-slate-700/80 px-2.5 py-0.5 rounded text-[11px] transition cursor-pointer font-medium hover:border-rose-600">
              + 登記
            </button>
          `}
        </td>
        <td class="text-center">
          <button onclick="app.deleteMember('${m.id}')" title="刪除成員" class="text-slate-500 hover:text-rose-400 p-0.5 transition-colors">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </td>
      </tr>
      `;
    }).join('');
  }

  /**
   * 依總表索引開啟成員懲罰彈窗 (絕對安全傳遞)
   */
  openPenaltyModalByIndex(idx) {
    const list = this.getSortedAndFilteredMembers();
    const m = list[idx];
    if (!m) return;
    this.openPenaltyModalForMember(m.id, m.name);
  }

  /**
   * 開啟成員截圖核對與資料校正彈窗
   */
  openMemberVerifyModal(idx) {
    const list = this.getSortedAndFilteredMembers();
    if (!list || list.length === 0) return;
    if (idx < 0) idx = 0;
    if (idx >= list.length) idx = list.length - 1;

    this.currentVerifyIndex = idx;
    const m = list[idx];
    this.currentVerifyMember = m;

    // 索引與成員數量顯示
    const curNumEl = document.getElementById('verify-cur-num');
    const totalNumEl = document.getElementById('verify-total-num');
    if (curNumEl) curNumEl.textContent = idx + 1;
    if (totalNumEl) totalNumEl.textContent = list.length;

    // 填入基礎表單數值
    const nameInput = document.getElementById('verify-input-name');
    const leadInput = document.getElementById('verify-input-leadership');
    const hpInput = document.getElementById('verify-input-hp');
    const atkInput = document.getElementById('verify-input-atk');
    const defInput = document.getElementById('verify-input-def');
    const pursuitInput = document.getElementById('verify-input-pursuit');

    if (nameInput) nameInput.value = m.name || '';
    if (leadInput) leadInput.value = m.leadership || 0;
    if (hpInput) hpInput.value = m.hp || 0;
    if (atkInput) atkInput.value = m.atk || 0;
    if (defInput) defInput.value = m.def || 0;
    if (pursuitInput) pursuitInput.value = m.pursuit || 0;

    // 填入截圖顯示
    const imgPreview = document.getElementById('verify-img-preview');
    const imgEmpty = document.getElementById('verify-img-empty');
    const filenameEl = document.getElementById('verify-img-filename');

    // 優先順序：m.imageUrl -> m.sourceImage -> pendingOcrResults 匹配
    let imgSrc = m.imageUrl || m.sourceImage || '';
    let fileName = m.fileName || '';

    if (!imgSrc && this.pendingOcrResults && this.pendingOcrResults.length > 0) {
      const matchPending = this.pendingOcrResults.find(p => (p.name || '').trim().toLowerCase() === (m.name || '').trim().toLowerCase());
      if (matchPending) {
        imgSrc = matchPending.imageUrl || matchPending.sourceImage || '';
        fileName = matchPending.fileName || '';
      }
    }

    if (imgSrc) {
      const safeSrc = (typeof imgSrc === 'string' && imgSrc.startsWith('/') && !imgSrc.startsWith('//') && !imgSrc.startsWith('data:')) ? imgSrc.slice(1) : imgSrc;
      if (imgPreview) {
        imgPreview.src = safeSrc;
        imgPreview.classList.remove('hidden');
      }
      if (imgEmpty) imgEmpty.classList.add('hidden');
      if (filenameEl) filenameEl.textContent = fileName || '已關聯截圖檔案';
    } else {
      if (imgPreview) {
        imgPreview.src = '';
        imgPreview.classList.add('hidden');
      }
      if (imgEmpty) imgEmpty.classList.remove('hidden');
      if (filenameEl) filenameEl.textContent = '尚未綁定截圖';
    }

    // 更新即時指標
    this.updateVerifyLiveMetrics();

    // 更新處分狀態
    const penaltyContainer = document.getElementById('verify-penalty-container');
    if (penaltyContainer) {
      const pen = this.penalties.find(p => (p.name || '').trim().toLowerCase() === (m.name || '').trim().toLowerCase());
      if (pen) {
        penaltyContainer.innerHTML = `
          <button type="button" onclick="app.openPenaltyModalForMember('${encodeURIComponent(m.id || '')}', '${encodeURIComponent(m.name || '')}')" class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${this.getPenaltyBadgeClass(pen)} hover:scale-105 transition shadow-sm cursor-pointer">
            <span>${pen.action === '取消敢死隊資格' ? '🚫' : '⚠️'}</span>
            <span>${this.escapeHtml(pen.action)} [${this.escapeHtml(pen.reason || '')}]</span>
          </button>
        `;
      } else {
        penaltyContainer.innerHTML = `
          <span class="text-slate-500 font-mono text-xs">尚無處分紀錄</span>
          <button type="button" onclick="app.openPenaltyModalForMember('${encodeURIComponent(m.id || '')}', '${encodeURIComponent(m.name || '')}')" class="text-slate-400 hover:text-rose-300 hover:bg-rose-950/40 border border-slate-700/80 px-2 py-0.5 rounded text-[11px] transition cursor-pointer font-medium ml-2">
            + 登記處分
          </button>
        `;
      }
    }

    const modal = document.getElementById('member-verify-modal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.style.display = 'flex';
    }
  }

  /**
   * 即時更新校對彈窗內的動態戰力衍生指標
   */
  updateVerifyLiveMetrics() {
    const lead = parseFloat(document.getElementById('verify-input-leadership')?.value) || 1;
    const hp = parseFloat(document.getElementById('verify-input-hp')?.value) || 0;
    const atk = parseFloat(document.getElementById('verify-input-atk')?.value) || 0;
    const def = parseFloat(document.getElementById('verify-input-def')?.value) || 0;
    const pursuit = parseFloat(document.getElementById('verify-input-pursuit')?.value) || 0;

    const calc = this.calculateMetrics({ leadership: lead, hp, atk, def, pursuit });

    const liveDef = document.getElementById('verify-live-def');
    const liveAtk = document.getElementById('verify-live-atk');
    const liveTotal = document.getElementById('verify-live-total');
    const liveAvg = document.getElementById('verify-live-avg');

    if (liveDef) liveDef.textContent = (calc.calc_def || 0).toLocaleString();
    if (liveAtk) liveAtk.textContent = (calc.calc_atk || 0).toLocaleString();
    if (liveTotal) liveTotal.textContent = (calc.calc_total || 0).toLocaleString();
    if (liveAvg) liveAvg.textContent = Number(calc.calc_avg || 0).toFixed(this.formulaConfig.roundAvgDecimals || 1);
  }

  /**
   * 儲存校正後的成員資料
   */
  saveVerifyMember(moveToNext = false) {
    if (!this.currentVerifyMember) return;
    const m = this.currentVerifyMember;

    const nameInput = document.getElementById('verify-input-name');
    const leadInput = document.getElementById('verify-input-leadership');
    const hpInput = document.getElementById('verify-input-hp');
    const atkInput = document.getElementById('verify-input-atk');
    const defInput = document.getElementById('verify-input-def');
    const pursuitInput = document.getElementById('verify-input-pursuit');

    const newName = nameInput ? nameInput.value.trim() : '';
    if (!newName) {
      alert('請填寫成員遊戲暱稱！');
      if (nameInput) nameInput.focus();
      return;
    }

    const oldName = m.name;
    const leadership = parseFloat(leadInput?.value) || 0;
    const hp = parseFloat(hpInput?.value) || 0;
    const atk = parseFloat(atkInput?.value) || 0;
    const def = parseFloat(defInput?.value) || 0;
    const pursuit = parseFloat(pursuitInput?.value) || 0;

    // 找到在 this.members 中的真實索引
    const idx = this.members.findIndex(mem => mem.id === m.id);
    if (idx !== -1) {
      const updated = this.calculateMetrics({
        ...this.members[idx],
        name: newName,
        leadership,
        hp,
        atk,
        def,
        pursuit
      });
      this.members[idx] = updated;
      this.currentVerifyMember = updated;
    }

    // 若改名且原先在懲罰名單中，同步更新受罰成員名稱
    if (oldName && newName !== oldName) {
      this.penalties.forEach(p => {
        if ((p.name || '').trim().toLowerCase() === oldName.trim().toLowerCase()) {
          p.name = newName;
        }
      });
    }

    this.saveToStorage();
    this.render();
    this.showToast(`已成功儲存【${newName}】之校對數據！`);

    if (moveToNext) {
      const list = this.getSortedAndFilteredMembers();
      const nextIdx = this.currentVerifyIndex + 1;
      if (nextIdx < list.length) {
        this.openMemberVerifyModal(nextIdx);
      } else {
        this.showToast('已完成全公會成員核對！');
        this.closeModal('member-verify-modal');
      }
    } else {
      this.openMemberVerifyModal(this.currentVerifyIndex);
    }
  }

  /**
   * 切換上一位成員
   */
  verifyPrevMember() {
    if (this.currentVerifyIndex > 0) {
      this.openMemberVerifyModal(this.currentVerifyIndex - 1);
    } else {
      this.showToast('已是名冊中的第一位成員！');
    }
  }

  /**
   * 切換下一位成員
   */
  verifyNextMember() {
    const list = this.getSortedAndFilteredMembers();
    if (this.currentVerifyIndex < list.length - 1) {
      this.openMemberVerifyModal(this.currentVerifyIndex + 1);
    } else {
      this.showToast('已是名冊中的最後一位成員！');
    }
  }

  /**
   * 放大檢視校對彈窗內的截圖
   */
  zoomVerifyImage() {
    if (!this.currentVerifyMember) return;
    const m = this.currentVerifyMember;
    let imgSrc = m.imageUrl || m.sourceImage;
    if (!imgSrc) {
      this.showToast('目前尚無關聯圖片可供放大');
      return;
    }
    const safeSrc = (typeof imgSrc === 'string' && imgSrc.startsWith('/') && !imgSrc.startsWith('//') && !imgSrc.startsWith('data:')) ? imgSrc.slice(1) : imgSrc;
    const modal = document.getElementById('ocr-lightbox-modal');
    const zoomImg = document.getElementById('ocr-lightbox-image');
    const titleEl = document.getElementById('ocr-lightbox-title');
    if (zoomImg) zoomImg.src = safeSrc;
    if (titleEl) {
      titleEl.textContent = `成員截圖高解析對照 - ${m.name || ''} ${m.fileName ? `(${m.fileName})` : ''}`;
    }
    if (modal) modal.classList.remove('hidden');
  }

  /**
   * 為當前成員手動上傳/更換截圖
   */
  async handleVerifyImageFile(files) {
    if (!files || files.length === 0 || !this.currentVerifyMember) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) {
      alert('請選取圖片檔案！');
      return;
    }

    try {
      this.showToast('正在上傳截圖檔案至伺服器...');
      const base64 = await this.readFileAsDataURL(file);
      
      // 傳送至後端儲存
      const resp = await fetch('/api/upload-member-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image_base64: base64,
          fileName: file.name,
          memberId: this.currentVerifyMember.id
        })
      });

      let imageUrl = base64;
      let savedFileName = file.name;
      if (resp.ok) {
        const json = await resp.json();
        if (json.imageUrl) {
          imageUrl = json.imageUrl;
          savedFileName = json.fileName || file.name;
        }
      }

      // 更新成員資料
      this.currentVerifyMember.imageUrl = imageUrl;
      this.currentVerifyMember.sourceImage = base64;
      this.currentVerifyMember.fileName = savedFileName;

      const idx = this.members.findIndex(m => m.id === this.currentVerifyMember.id);
      if (idx !== -1) {
        this.members[idx].imageUrl = imageUrl;
        this.members[idx].sourceImage = base64;
        this.members[idx].fileName = savedFileName;
      }

      this.saveToStorage();
      this.openMemberVerifyModal(this.currentVerifyIndex);
      this.showToast('截圖已成功與該成員綁定！');

    } catch (err) {
      console.error('上傳截圖失敗:', err);
      alert('上傳截圖失敗: ' + err.message);
    }
  }

  promptEditName(id, currentName) {
    const newName = prompt('請輸入新的成員暱稱：', currentName);
    if (newName && newName.trim() && newName.trim() !== currentName) {
      this.updateMemberField(id, 'name', newName.trim());
    }
  }

  /**
   * 切換分頁（公會成員總表 / 敢死隊員名單 / 懲罰名單 / 物種懶人包）
   */
  switchTab(tabName) {
    this.currentTab = tabName;
    const tabs = ['main', 'vanguard', 'penalty', 'species'];
    tabs.forEach(t => {
      const btn = document.getElementById(`tab-btn-${t}`);
      const view = document.getElementById(`view-${t}`);
      if (btn && view) {
        if (t === tabName) {
          view.classList.remove('hidden');
          if (t === 'main') {
            btn.className = 'tab-btn px-4 py-2 text-sm font-bold rounded-xl transition flex items-center gap-2 bg-cyan-950 text-cyan-300 border border-cyan-800 shadow-sm';
          } else if (t === 'vanguard') {
            btn.className = 'tab-btn px-4 py-2 text-sm font-bold rounded-xl transition flex items-center gap-2 bg-amber-950 text-amber-300 border border-amber-800 shadow-sm';
          } else if (t === 'penalty') {
            btn.className = 'tab-btn px-4 py-2 text-sm font-bold rounded-xl transition flex items-center gap-2 bg-rose-950 text-rose-300 border border-rose-800 shadow-sm';
          } else if (t === 'species') {
            btn.className = 'tab-btn px-4 py-2 text-sm font-bold rounded-xl transition flex items-center gap-2 bg-emerald-950 text-emerald-300 border border-emerald-800 shadow-sm';
          }
        } else {
          view.classList.add('hidden');
          btn.className = 'tab-btn px-4 py-2 text-sm font-bold rounded-xl transition flex items-center gap-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent';
        }
      }
    });

    if (tabName === 'vanguard') {
      this.renderVanguardTable();
    } else if (tabName === 'penalty') {
      this.renderPenaltyTable();
      this.updatePenaltyMemberDatalist();
      const pDate = document.getElementById('penalty-input-date');
      if (pDate && !pDate.value) {
        pDate.value = new Date().toISOString().split('T')[0];
      }
    } else if (tabName === 'species') {
      this.renderSpeciesTab();
    }
  }

  /**
   * 切換敢死隊看盤模式 (grid: 3x10直排看盤, table: 完整數據表格)
   */
  setVanguardMode(mode) {
    this.vanguardMode = mode;
    const gridView = document.getElementById('vanguard-grid-view');
    const tableView = document.getElementById('vanguard-table-view');
    const btnGrid = document.getElementById('btn-vanguard-mode-grid');
    const btnTable = document.getElementById('btn-vanguard-mode-table');

    if (mode === 'grid') {
      if (gridView) gridView.classList.remove('hidden');
      if (tableView) tableView.classList.add('hidden');
      if (btnGrid) btnGrid.className = 'px-2.5 py-1 rounded-md font-bold bg-amber-950 text-amber-300 border border-amber-800/80 transition';
      if (btnTable) btnTable.className = 'px-2.5 py-1 rounded-md text-slate-400 hover:text-white transition';
    } else {
      if (gridView) gridView.classList.add('hidden');
      if (tableView) tableView.classList.remove('hidden');
      if (btnTable) btnTable.className = 'px-2.5 py-1 rounded-md font-bold bg-amber-950 text-amber-300 border border-amber-800/80 transition';
      if (btnGrid) btnGrid.className = 'px-2.5 py-1 rounded-md text-slate-400 hover:text-white transition';
    }
  }

  /**
   * 檢查成員是否因處分被取消敢死隊資格 (處分為「取消敢死隊資格」且狀態為「執行中」)
   */
  isDisqualifiedFromVanguard(m) {
    if (!m || !m.name) return false;
    const pen = this.penalties.find(p => (p.name || '').trim().toLowerCase() === m.name.trim().toLowerCase());
    if (!pen) return false;
    const isCancel = (pen.action || '').replace(/\s+/g, '').includes('取消敢死隊');
    const isActive = (pen.status || '').trim() === '執行中' || (pen.status || '').trim() === '已執行';
    return isCancel && isActive;
  }

  /**
   * 渲染敢死隊員名單
   * 左邊為敢死隊員 30 人（分為 3 個直排，每排 10 人）
   * 右邊為候補 5 人（1 個直排）
   * 處分為「取消敢死隊資格」且狀態為「執行中」之成員將被剔除，由後續成員自動往後替補
   */
  renderVanguardTable() {
    const weekNumEl = document.getElementById('vanguard-week-num');
    if (weekNumEl) weekNumEl.textContent = this.currentWeek;

    // 依「總戰力」由大到小降冪排序
    const sorted = [...this.members].sort((a, b) => (b.calc_total || 0) - (a.calc_total || 0));

    // 依公會長規定：取消敢死隊資格且執行中者不能擔任敢死隊員，由後續戰力成員自動往後遞補
    const disqualifiedMembers = sorted.filter(m => this.isDisqualifiedFromVanguard(m));
    const eligibleMembers = sorted.filter(m => !this.isDisqualifiedFromVanguard(m));

    const mainTeam = eligibleMembers.slice(0, 30);
    const subTeam = eligibleMembers.slice(30, 35);
    const top35 = eligibleMembers.slice(0, 35);

    const mainPower = Math.round(mainTeam.reduce((sum, m) => sum + (m.calc_total || 0), 0));
    const subPower = Math.round(subTeam.reduce((sum, m) => sum + (m.calc_total || 0), 0));
    const avgPower = top35.length > 0 ? (top35.reduce((sum, m) => sum + (m.calc_total || 0), 0) / top35.length).toFixed(1) : 0;

    const mainPowerEl = document.getElementById('vanguard-main-power');
    const mainCountEl = document.getElementById('vanguard-main-count');
    const subPowerEl = document.getElementById('vanguard-sub-power');
    const subCountEl = document.getElementById('vanguard-sub-count');
    const avgPowerEl = document.getElementById('vanguard-avg-power');
    const totalCountEl = document.getElementById('vanguard-total-count');

    if (mainPowerEl) mainPowerEl.textContent = mainPower.toLocaleString();
    if (mainCountEl) mainCountEl.textContent = `${mainTeam.length} / 30 人`;
    if (subPowerEl) subPowerEl.textContent = subPower.toLocaleString();
    if (subCountEl) subCountEl.textContent = `${subTeam.length} / 5 人`;
    if (avgPowerEl) avgPowerEl.textContent = Number(avgPower).toLocaleString();
    if (totalCountEl) totalCountEl.textContent = `共 ${top35.length} 人`;

    // 處分替補狀態通知條
    const disqContainer = document.getElementById('vanguard-disqualified-container');
    if (disqContainer) {
      if (disqualifiedMembers.length > 0) {
        disqContainer.classList.remove('hidden');
        disqContainer.innerHTML = `
          <div class="bg-rose-950/70 border border-rose-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-lg">
            <div class="flex items-center gap-2">
              <span class="p-1.5 rounded-lg bg-rose-900 text-rose-300 text-base">🚫</span>
              <div>
                <h4 class="text-xs font-bold text-rose-200">敢死隊處分替補生效中</h4>
                <p class="text-[11px] text-rose-300/80">以下 ${disqualifiedMembers.length} 位成員因「取消敢死隊資格 (執行中)」已被移出名單，正選與候補名額已由後續成員自動遞補：</p>
              </div>
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${disqualifiedMembers.map(m => `
                <span class="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-rose-900/90 text-rose-100 border border-rose-600 font-mono">
                  <span class="line-through">${this.escapeHtml(m.name)}</span>
                  <span class="text-rose-300 font-bold">(${(m.calc_total || 0).toLocaleString()})</span>
                </span>
              `).join('')}
            </div>
          </div>
        `;
      } else {
        disqContainer.classList.add('hidden');
        disqContainer.innerHTML = '';
      }
    }

    // 輔助卡片渲染函式
    const renderCard = (m, rank) => {
      let medal = '';
      if (rank === 1) medal = '🥇 ';
      else if (rank === 2) medal = '🥈 ';
      else if (rank === 3) medal = '🥉 ';

      const isSub = rank > 30;
      const borderClass = isSub ? 'border-purple-900/50 hover:border-purple-500/70 bg-purple-950/20' : 'border-slate-800 hover:border-amber-500/70 bg-slate-900/80';
      const badgeClass = isSub ? 'bg-purple-950 text-purple-300 border-purple-800' : (rank <= 3 ? 'bg-amber-950 text-amber-300 border-amber-700 font-extrabold' : 'bg-slate-800 text-slate-300 border-slate-700');

      return `
        <div class="p-2 rounded-lg border ${borderClass} flex items-center justify-between transition shadow-sm hover:shadow-md">
          <div class="flex items-center gap-2 min-w-0 flex-1">
            <span class="text-[10px] font-mono px-1.5 py-0.5 rounded border ${badgeClass}">#${rank}</span>
            <span class="font-bold text-white text-xs truncate max-w-[105px]" title="${this.escapeHtml(m.name)}">
              ${medal}${this.escapeHtml(m.name)}
            </span>
          </div>
          <div class="text-right ml-2 shrink-0">
            <div class="text-xs font-mono font-extrabold text-cyan-300">${(m.calc_total || 0).toLocaleString()}</div>
            <div class="text-[10px] font-mono text-cyan-400/80">均:${(m.calc_avg || 0).toFixed(1)}</div>
          </div>
        </div>
      `;
    };

    // 1. 渲染直排看盤 (使用遞補後的正選名單與候補名單)
    const col1El = document.getElementById('vanguard-col-1');
    const col2El = document.getElementById('vanguard-col-2');
    const col3El = document.getElementById('vanguard-col-3');
    const colSubEl = document.getElementById('vanguard-col-sub');

    const col1Members = mainTeam.slice(0, 10);
    const col2Members = mainTeam.slice(10, 20);
    const col3Members = mainTeam.slice(20, 30);
    const colSubMembers = subTeam.slice(0, 5);

    if (col1El) {
      col1El.innerHTML = col1Members.length > 0 
        ? col1Members.map((m, i) => renderCard(m, i + 1)).join('')
        : '<div class="py-8 text-center text-slate-500 text-xs font-medium">尚無名額</div>';
    }
    if (col2El) {
      col2El.innerHTML = col2Members.length > 0 
        ? col2Members.map((m, i) => renderCard(m, i + 11)).join('')
        : '<div class="py-8 text-center text-slate-500 text-xs font-medium">尚無名額</div>';
    }
    if (col3El) {
      col3El.innerHTML = col3Members.length > 0 
        ? col3Members.map((m, i) => renderCard(m, i + 21)).join('')
        : '<div class="py-8 text-center text-slate-500 text-xs font-medium">尚無名額</div>';
    }
    if (colSubEl) {
      colSubEl.innerHTML = colSubMembers.length > 0 
        ? colSubMembers.map((m, i) => renderCard(m, i + 31)).join('')
        : '<div class="py-8 text-center text-slate-500 text-xs font-medium">尚無候補隊員</div>';
    }

    // 2. 渲染右側本週違規懲罰名單專欄 (便於一頁式截圖)
    const colPenaltiesEl = document.getElementById('vanguard-col-penalties');
    const penaltyBadgeEl = document.getElementById('vanguard-penalty-badge');

    if (penaltyBadgeEl) {
      penaltyBadgeEl.textContent = `${this.penalties.length} 人受罰`;
    }

    if (colPenaltiesEl) {
      if (this.penalties.length === 0) {
        colPenaltiesEl.innerHTML = `
          <div class="py-4 text-center text-emerald-400/90 text-xs font-medium space-y-1">
            <span class="text-base">✅</span>
            <p class="font-bold">本週全員合格</p>
            <p class="text-[10px] text-slate-500">尚無任何違規或懲罰處分紀錄</p>
          </div>
        `;
      } else {
        colPenaltiesEl.innerHTML = this.penalties.map((p) => {
          const isCancel = (p.action || '').replace(/\s+/g, '').includes('取消敢死隊');
          const isWarn2 = (p.action || '').includes('2');
          const badgeClass = isCancel 
            ? 'bg-rose-950 text-rose-300 border-rose-800' 
            : (isWarn2 ? 'bg-amber-950 text-amber-300 border-amber-800' : 'bg-yellow-950/80 text-yellow-300 border-yellow-800/80');

          return `
            <div class="p-2 rounded-lg border border-slate-800 bg-slate-900/90 hover:border-rose-700/60 transition shadow-sm space-y-1">
              <div class="flex items-center justify-between gap-1.5">
                <div class="flex items-center gap-1.5 min-w-0">
                  <span class="text-xs font-bold text-white truncate max-w-[100px]" title="${this.escapeHtml(p.name)}">
                    ${this.escapeHtml(p.name)}
                  </span>
                  <span class="text-[10px] px-1.5 py-0.5 rounded border font-semibold ${badgeClass} shrink-0">
                    ${this.escapeHtml(p.action)}
                  </span>
                </div>
                <span class="text-[10px] font-mono px-1.5 py-0.5 rounded ${p.status === '執行中' ? 'bg-rose-950/80 text-rose-300 border border-rose-800/50' : 'bg-slate-800 text-slate-400'} shrink-0">
                  ${this.escapeHtml(p.status || '執行中')}
                </span>
              </div>
              ${p.reason ? `
                <div class="flex flex-wrap gap-1 items-center pt-0.5">
                  ${p.reason.split('、').map(r => `
                    <span class="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                      ${this.escapeHtml(r.trim())}
                    </span>
                  `).join('')}
                  ${p.note ? `<span class="text-[9px] text-slate-400 italic truncate max-w-[120px]" title="${this.escapeHtml(p.note)}">(${this.escapeHtml(p.note)})</span>` : ''}
                </div>
              ` : ''}
            </div>
          `;
        }).join('');
      }
    }

    // 3. 渲染完整數據表格 (供切換檢視)
    const tbody = document.getElementById('vanguard-tbody');
    if (tbody) {
      if (top35.length === 0) {
        tbody.innerHTML = `<tr><td colspan="11" class="text-center py-12 text-slate-400">本週尚無合格成員資料，請先至「公會成員總表」上傳截圖或新增成員。</td></tr>`;
      } else {
        let html = top35.map((m, idx) => {
          const rank = idx + 1;
          const isMain = rank <= 30;
          const badge = isMain
            ? `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-950/80 text-amber-300 border border-amber-800">⚔️ 敢死隊員 #${rank}</span>`
            : `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-950/80 text-purple-300 border border-purple-800">🛡️ 候補隊員 #${rank - 30}</span>`;

          let medal = '';
          if (rank === 1) medal = '<span class="text-base mr-1">🥇</span>';
          else if (rank === 2) medal = '<span class="text-base mr-1">🥈</span>';
          else if (rank === 3) medal = '<span class="text-base mr-1">🥉</span>';

          const rowBg = isMain ? 'hover:bg-amber-950/20' : 'hover:bg-purple-950/20 bg-purple-950/10';
          const pen = this.penalties.find(p => (p.name || '').trim().toLowerCase() === (m.name || '').trim().toLowerCase());
          const penBadge = pen 
            ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${this.getPenaltyBadgeClass(pen)}">${this.escapeHtml(pen.action)}</span>`
            : `<span class="text-slate-500 font-mono text-xs">-</span>`;

          return `
            <tr class="${rowBg} transition-colors border-b border-slate-800 text-xs">
              <td class="text-center font-mono font-bold text-slate-400 py-2.5">${rank}</td>
              <td class="text-center">${badge}</td>
              <td class="text-left font-medium text-white flex items-center py-2.5">
                ${medal}<span class="${rank <= 3 ? 'text-amber-300 font-bold' : ''}">${this.escapeHtml(m.name)}</span>
              </td>
              <td class="text-right font-mono font-extrabold text-cyan-300 text-sm bg-cyan-950/20">${(m.calc_total || 0).toLocaleString()}</td>
              <td class="text-right font-mono font-bold text-cyan-400 bg-cyan-900/30">${(m.calc_avg || 0).toFixed(1)}</td>
              <td class="text-right font-mono text-cyan-200">${(m.leadership || 0).toLocaleString()}</td>
              <td class="text-right font-mono text-emerald-300">${(m.hp || 0).toLocaleString()}</td>
              <td class="text-right font-mono text-rose-300">${(m.atk || 0).toLocaleString()}</td>
              <td class="text-right font-mono text-amber-300">${(m.def || 0).toLocaleString()}</td>
              <td class="text-right font-mono text-purple-300">${(m.pursuit || 0).toLocaleString()}</td>
              <td class="text-center">${penBadge}</td>
            </tr>
          `;
        }).join('');

        if (disqualifiedMembers.length > 0) {
          html += `
            <tr class="bg-rose-950/40 border-t-2 border-rose-800/80">
              <td colspan="11" class="text-left text-xs font-bold text-rose-300 py-2.5 px-3">
                🚫 以下成員因處分「取消敢死隊資格 (執行中)」移出名單，名額已由上方戰力成員自動遞補：
              </td>
            </tr>
          `;
          html += disqualifiedMembers.map(m => `
            <tr class="bg-rose-950/10 text-slate-400 border-b border-rose-950/40 opacity-75 text-xs">
              <td class="text-center font-mono text-rose-400 font-bold">-</td>
              <td class="text-center">
                <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-950 text-rose-300 border border-rose-800">
                  🚫 已取消資格
                </span>
              </td>
              <td class="text-left font-medium text-rose-300/90 line-through py-2.5">
                ${this.escapeHtml(m.name)}
              </td>
              <td class="text-right font-mono font-bold text-rose-300">${(m.calc_total || 0).toLocaleString()}</td>
              <td class="text-right font-mono text-slate-400">${(m.calc_avg || 0).toFixed(1)}</td>
              <td class="text-right font-mono text-slate-400">${(m.leadership || 0).toLocaleString()}</td>
              <td class="text-right font-mono text-slate-400">${(m.hp || 0).toLocaleString()}</td>
              <td class="text-right font-mono text-slate-400">${(m.atk || 0).toLocaleString()}</td>
              <td class="text-right font-mono text-slate-400">${(m.def || 0).toLocaleString()}</td>
              <td class="text-right font-mono text-slate-400">${(m.pursuit || 0).toLocaleString()}</td>
              <td class="text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-950 text-rose-300 border border-rose-800">取消敢死隊資格</span></td>
            </tr>
          `).join('');
        }

        tbody.innerHTML = html;
      }
    }
  }

  /**
   * 一鍵複製敢死隊名單公告 (Line / Discord 格式)
   */
  copyVanguardReport() {
    if (this.members.length === 0) {
      alert('目前沒有成員資料可產生敢死隊名單');
      return;
    }
    const sorted = [...this.members].sort((a, b) => (b.calc_total || 0) - (a.calc_total || 0));
    const disqualified = sorted.filter(m => this.isDisqualifiedFromVanguard(m));
    const eligible = sorted.filter(m => !this.isDisqualifiedFromVanguard(m));

    const mainTeam = eligible.slice(0, 30);
    const subTeam = eligible.slice(30, 35);
    const mainPower = Math.round(mainTeam.reduce((sum, m) => sum + (m.calc_total || 0), 0));
    const subPower = Math.round(subTeam.reduce((sum, m) => sum + (m.calc_total || 0), 0));

    let text = `⚔️【蝸牛之家 第 ${this.currentWeek} 週 敢死隊選拔陣容】⚔️\n`;
    text += `📅 公告時間：${new Date().toLocaleDateString()}\n`;
    text += `📊 陣容指標：敢死隊 30 人 (戰力: ${mainPower.toLocaleString()}) | 候補 5 人 (戰力: ${subPower.toLocaleString()})\n`;
    if (disqualified.length > 0) {
      text += `🚫 處分替補：${disqualified.map(m => m.name).join('、')} (取消敢死隊資格執行中，名額已往後遞補)\n`;
    }
    text += `────────────────────\n`;
    text += `【⚔️ 敢死隊正選名單 (1～30名)】\n`;
    mainTeam.forEach((m, i) => {
      const medal = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : `${i + 1}.`));
      text += `${medal} ${m.name} | 總戰力:${m.calc_total} | 均:${m.calc_avg} | 攻:${m.calc_atk} | 防:${m.calc_def}\n`;
    });

    if (subTeam.length > 0) {
      text += `────────────────────\n`;
      text += `【🛡️ 候補隊員名單 (31～35名)】\n`;
      subTeam.forEach((m, i) => {
        text += `${i + 31}. ${m.name} | 總戰力:${m.calc_total} | 均:${m.calc_avg} | 攻:${m.calc_atk} | 防:${m.calc_def}\n`;
      });
    }

    if (this.penalties.length > 0) {
      text += `────────────────────\n`;
      text += `【⚖️ 本週違規懲罰名單】\n`;
      this.penalties.forEach((p, idx) => {
        text += `${idx + 1}. ${p.name} ｜ 處分: ${p.action} ｜ 原因: ${p.reason || '無'} ｜ 狀態: ${p.status || '執行中'}\n`;
      });
    }

    text += `────────────────────\n`;
    text += `請全體敢死隊員務必於週戰開始前完成兵種配置與上陣，準時出席！🐌💥`;

    navigator.clipboard.writeText(text).then(() => {
      this.showToast('敢死隊名單公告已複製到剪貼簿！');
    }).catch(() => {
      prompt('請手動複製以下名單內容：', text);
    });
  }

  /**
   * 渲染手動懲罰名單表格
   */
  renderPenaltyTable() {
    const countEl = document.getElementById('penalty-total-count');
    const badgeEl = document.getElementById('tab-penalty-badge');
    const tbody = document.getElementById('penalty-tbody');

    if (countEl) countEl.textContent = this.penalties.length;
    if (badgeEl) badgeEl.textContent = this.penalties.length;

    if (!tbody) return;

    if (this.penalties.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center py-12 text-slate-400">目前尚無懲罰紀錄。請使用上方表單登記違規或未達標成員。</td></tr>`;
      return;
    }

    tbody.innerHTML = this.penalties.map((p, idx) => {
      let statusClass = 'bg-slate-800 text-slate-300 border-slate-700';
      if (p.status === '執行中' || p.status === '已執行') {
        statusClass = 'bg-rose-950 text-rose-300 border-rose-800 font-bold';
      } else if (p.status === '已銷假/補救') {
        statusClass = 'bg-emerald-950 text-emerald-300 border-emerald-800';
      }

      let actionClass = 'text-amber-300';
      let actionIcon = '⚠️';
      const act = (p.action || '').replace(/\s+/g, '');
      if (act.includes('取消敢死隊')) {
        actionClass = 'text-rose-400 font-bold';
        actionIcon = '🚫';
      } else if (act.includes('警告2')) {
        actionClass = 'text-orange-300 font-bold';
      }

      return `
        <tr class="hover:bg-slate-800/60 transition-colors border-b border-slate-800 text-xs">
          <td class="text-center font-mono text-slate-500 py-3">${idx + 1}</td>
          <td class="text-left font-bold text-white cursor-pointer hover:text-cyan-400" onclick="app.openEditPenaltyModalById('${p.id}')" title="點擊編輯此處分">
            ${this.escapeHtml(p.name)}
          </td>
          <td class="text-left text-rose-200 cursor-pointer" onclick="app.openEditPenaltyModalById('${p.id}')" title="點擊編輯此處分">
            <span class="bg-rose-950/40 border border-rose-900/50 rounded px-2 py-0.5 text-xs inline-block">
              ${this.escapeHtml(p.reason)}
            </span>
          </td>
          <td class="text-left ${actionClass} cursor-pointer" onclick="app.openEditPenaltyModalById('${p.id}')" title="點擊調整處分內容">
            <span class="inline-flex items-center gap-1">${actionIcon} ${this.escapeHtml(p.action)}</span>
          </td>
          <td class="text-center font-mono text-slate-400">${this.escapeHtml(p.date || '-')}</td>
          <td class="text-center">
            <button onclick="app.togglePenaltyStatus('${p.id}')" title="點擊快速切換狀態 (未執行 ⟳ 執行中 ⟳ 已銷假)" class="px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition hover:opacity-80 ${statusClass}">
              ${this.escapeHtml(p.status)} ⟳
            </button>
          </td>
          <td class="text-center">
            <div class="flex items-center justify-center gap-1.5">
              <button onclick="app.openEditPenaltyModalById('${p.id}')" title="調整處分內容與原因" class="text-cyan-400 hover:text-white p-1 rounded bg-slate-800 hover:bg-slate-700 transition">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
              </button>
              <button onclick="app.deletePenaltyRecord('${p.id}')" title="刪除此筆紀錄" class="text-slate-500 hover:text-rose-400 p-1 rounded hover:bg-slate-800 transition">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  /**
   * 手動新增懲罰紀錄
   */
  addPenaltyRecord() {
    const nameInput = document.getElementById('penalty-input-name');
    const reasonInput = document.getElementById('penalty-input-reason');
    const actionInput = document.getElementById('penalty-input-action');
    const dateInput = document.getElementById('penalty-input-date');
    const statusInput = document.getElementById('penalty-input-status');

    const name = nameInput ? nameInput.value.trim() : '';
    const reason = reasonInput ? reasonInput.value.trim() : '';
    const action = actionInput ? actionInput.value : '警告1次';
    const date = dateInput && dateInput.value ? dateInput.value : new Date().toISOString().split('T')[0];
    const status = statusInput ? statusInput.value : '未執行';

    if (!name) {
      alert('請填寫受罰成員暱稱！');
      if (nameInput) nameInput.focus();
      return;
    }
    if (!reason) {
      alert('請填寫或勾選懲罰原因！');
      if (reasonInput) reasonInput.focus();
      return;
    }

    const existingIdx = this.penalties.findIndex(p => (p.name || '').trim().toLowerCase() === name.toLowerCase());
    if (existingIdx >= 0) {
      this.penalties[existingIdx] = {
        ...this.penalties[existingIdx],
        action,
        status,
        reason,
        date
      };
      this.showToast(`已更新【${name}】的處分內容：${action} (${status})！`);
    } else {
      const record = {
        id: 'pen_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        name,
        reason,
        action,
        date,
        status
      };
      this.penalties.unshift(record);
      this.showToast(`已成功登記【${name}】之處分：${action}！`);
    }

    this.saveToStorage();
    this.render();

    // 清空輸入欄位並重設標籤樣式
    if (nameInput) nameInput.value = '';
    if (reasonInput) {
      reasonInput.value = '';
      this.syncTagButtonStyles('penalty-input-reason', 'penalty-form-tags');
    }
  }

  /**
   * 刪除懲罰紀錄
   */
  deletePenaltyRecord(id) {
    if (confirm('確定要刪除這筆懲罰紀錄嗎？')) {
      this.penalties = this.penalties.filter(p => p.id !== id);
      this.saveToStorage();
      this.render();
      this.showToast('已刪除懲罰紀錄');
    }
  }

  /**
   * 切換懲罰狀態 (未執行 ⟳ 執行中 ⟳ 已銷假/補救)
   */
  togglePenaltyStatus(id) {
    const rec = this.penalties.find(p => p.id === id);
    if (!rec) return;
    const cycle = {
      '未執行': '執行中',
      '執行中': '已銷假/補救',
      '已執行': '已銷假/補救',
      '已銷假/補救': '未執行'
    };
    rec.status = cycle[rec.status] || '未執行';
    this.saveToStorage();
    this.render();
    this.showToast(`【${rec.name}】處分狀態更新為：${rec.status}`);
  }

  /**
   * 標籤多選切換 (可同時選擇多個原因標籤)
   */
  togglePenaltyTag(inputId, containerId, tag) {
    const input = document.getElementById(inputId);
    if (!input) return;

    let currentText = input.value.trim();
    let currentTags = currentText 
      ? currentText.split(/[、，,]+/).map(t => t.trim()).filter(Boolean)
      : [];

    const idx = currentTags.indexOf(tag);
    if (idx >= 0) {
      currentTags.splice(idx, 1);
    } else {
      currentTags.push(tag);
    }

    input.value = currentTags.join('、');
    this.syncTagButtonStyles(inputId, containerId);
    input.focus();
  }

  /**
   * 同步標籤按鈕高亮狀態
   */
  syncTagButtonStyles(inputId, containerId) {
    const input = document.getElementById(inputId);
    const container = document.getElementById(containerId);
    if (!input || !container) return;

    const currentText = input.value.trim();
    const currentTags = currentText 
      ? currentText.split(/[、，,]+/).map(t => t.trim()).filter(Boolean)
      : [];

    const buttons = container.querySelectorAll('button[data-tag]');
    buttons.forEach(btn => {
      const tag = btn.getAttribute('data-tag');
      if (currentTags.includes(tag)) {
        btn.className = 'reason-tag px-2.5 py-0.5 rounded text-[11px] font-bold bg-rose-900/90 text-rose-200 border border-rose-500 shadow-sm transition ring-1 ring-rose-400/40';
      } else {
        btn.className = 'reason-tag px-2.5 py-0.5 rounded text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition';
      }
    });
  }

  /**
   * 快速填入懲罰原因標籤 (相容保留)
   */
  quickFillPenaltyReason(reason) {
    this.togglePenaltyTag('penalty-input-reason', 'penalty-form-tags', reason);
  }

  /**
   * 一鍵複製懲罰名單公告 (Line / Discord 格式)
   */
  copyPenaltyReport() {
    if (this.penalties.length === 0) {
      alert('目前沒有懲罰紀錄可產生公告');
      return;
    }
    let text = `⚖️【蝸牛之家 公會懲罰名單公告】⚖️\n`;
    text += `📅 公告時間：${new Date().toLocaleDateString()}\n`;
    text += `👥 懲罰登記人數：共 ${this.penalties.length} 人\n`;
    text += `────────────────────\n`;
    this.penalties.forEach((p, idx) => {
      text += `${idx + 1}. 【${p.name}】\n`;
      text += `   • 處分內容：${p.action}\n`;
      text += `   • 懲罰原因：${p.reason}\n`;
      text += `   • 登記日期：${p.date || '無'}\n`;
      text += `   • 執行狀態：${p.status}\n`;
    });
    text += `────────────────────\n`;
    text += `公會戰為全體團結賽事，請各位成員共同遵守紀律！如有特殊理由請主動向幹部銷假。🐌`;

    navigator.clipboard.writeText(text).then(() => {
      this.showToast('懲罰名單公告已複製到剪貼簿！');
    }).catch(() => {
      prompt('請手動複製以下懲罰內容：', text);
    });
  }

  /**
   * 更新懲罰名單成員自動完成選單
   */
  updatePenaltyMemberDatalist() {
    const datalist = document.getElementById('penalty-member-datalist');
    if (datalist) {
      const names = [...new Set(this.members.map(m => m.name).filter(Boolean))];
      datalist.innerHTML = names.map(n => `<option value="${this.escapeHtml(n)}">`).join('');
    }
  }

  /* ============================================================
   * 全公會公告欄位模組 (敢死隊提醒、公會招募令、戰備紀律、自訂公告)
   * ============================================================ */

  /**
   * 取得預設全公會公告範本
   */
  getDefaultGuildNoticeData() {
    return {
      vanguard: {
        title: '🎯【敢死隊戰備提醒與指引】',
        content: `【敢死隊出擊與演練提醒】
1. 敢死隊正選 30 人與候補 5 人名冊已依本週戰力最新數據更新完畢。
2. 請正選隊員於週五晚間前至「兵種演練」設定好本週最強輸出陣容。
3. 跨服王開打時間：週六晚間 20:00 統一吹集結號，聽幹部口令集火輸出。
4. 若本週臨時無法出席，請務必提前向副會長或長老報備，以便候補隊員即時遞補上陣！

🐌 敢死先鋒，衝鋒陷陣！全體加油！💪`
      },
      recruit: {
        title: '📢【公會對外招生招募令】',
        content: `【🐌 蝸牛之家 公會招生招募令 🐌】

🌟 公會特色：
• 氛圍融洽，幹部認真，每週固定提供專屬戰力統計與物種作戰懶人包！
• 跨服物種戰穩定前排，每週鑽石、資源分紅領好領滿！
• 設有專屬敢死隊培育梯隊，新手老手皆有發揮舞台！

📌 招募條件：
1. 每日活躍打卡、物種戰挖礦搬磚不摸魚。
2. 能加入 LINE / Discord 公會群組，重要作戰聽指揮。
3. 戰力無強制門檻，歡迎長期活躍、熱愛蝸牛的朋友！

💌 意者請私訊公會長或長老，名額有限，先到先得！✨`
      },
      discipline: {
        title: '📜【公會常規與戰備紀律手冊】',
        content: `【🐌 蝸牛之家 全體公約與作戰紀律】

1. 【日常紀律】
• 連續超過 3 天未登入且未事先請假者，將依規降為編外成員。
• 每日記得完成公會簽到與互助加速氣泡。

2. 【物種戰紀律】
• 週五 05:00 ～ 週一 04:59 為物種戰期間，全員需完成個人搬磚任務。
• 敢死隊成員無故缺席王戰者，將登記入懲罰名單並取消下週敢死隊資格。

3. 【數據更新】
• 請成員定期上傳演練截圖更新數據，連續 8 週無變化者將列入催繳清單。

團結一心，共創榮耀！感謝各位隊員的配合與付出！🐌✨`
      },
      custom: {
        title: '✏️【本週公會特別通知】',
        content: `【本週公會重要行事曆與臨時通知】

請公會長或幹部在此輸入自訂文字內容。
支援直接點擊「編輯公告」修改，並可一鍵複製至 LINE 群組或遊戲聊天頻道！`
      }
    };
  }

  /**
   * 載入全公會公告資料
   */
  loadGuildNoticeData() {
    const defaults = this.getDefaultGuildNoticeData();
    try {
      const saved = localStorage.getItem('guild_notice_data');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return { ...defaults, ...parsed };
        }
      }
    } catch (e) {
      console.warn('載入公會公告資料失敗:', e);
    }
    return defaults;
  }

  /**
   * 儲存全公會公告資料
   */
  saveGuildNoticeData() {
    try {
      localStorage.setItem('guild_notice_data', JSON.stringify(this.guildNoticeData));
    } catch (e) {
      console.error('儲存公會公告資料失敗:', e);
    }
  }

  /**
   * 渲染公會公告面板
   */
  renderGuildNoticePanel() {
    const type = this.currentGuildNoticeType || 'vanguard';
    const data = this.guildNoticeData[type] || this.guildNoticeData.vanguard;

    // 1. 更新類型標籤狀態
    const typeNames = {
      vanguard: '🎯 敢死隊指引',
      recruit: '📢 公會招募令',
      discipline: '📜 戰備紀律',
      custom: '✏️ 自訂公告'
    };
    const tagEl = document.getElementById('guild-notice-active-tag');
    if (tagEl) tagEl.textContent = typeNames[type] || '公會公告';

    const tabs = ['vanguard', 'recruit', 'discipline', 'custom'];
    tabs.forEach(t => {
      const btn = document.getElementById(`notice-tab-${t}`);
      if (btn) {
        if (t === type) {
          btn.className = 'px-2.5 py-1 rounded-lg text-xs font-bold transition bg-indigo-950 text-indigo-300 border border-indigo-700 shadow-sm';
        } else {
          btn.className = 'px-2.5 py-1 rounded-lg text-xs font-bold transition text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-transparent';
        }
      }
    });

    // 2. 更新檢視模式內容
    const titleEl = document.getElementById('guild-notice-view-title');
    const contentEl = document.getElementById('guild-notice-view-content');
    if (titleEl) titleEl.textContent = data.title || '無標題';
    if (contentEl) contentEl.textContent = data.content || '無內容';

    // 3. 更新編輯模式欄位
    const inputTitle = document.getElementById('guild-notice-input-title');
    const inputContent = document.getElementById('guild-notice-input-content');
    if (inputTitle) inputTitle.value = data.title || '';
    if (inputContent) inputContent.value = data.content || '';
  }

  /**
   * 切換公會公告類型 (敢死隊/招生/紀律/自訂)
   */
  switchGuildNoticeType(type) {
    if (!this.guildNoticeData[type]) return;
    this.currentGuildNoticeType = type;
    this.renderGuildNoticePanel();
  }

  /**
   * 切換公告檢視與編輯模式
   */
  toggleEditGuildNotice() {
    const viewBox = document.getElementById('guild-notice-view-box');
    const editBox = document.getElementById('guild-notice-edit-box');
    const btn = document.getElementById('btn-toggle-edit-notice');
    if (!viewBox || !editBox) return;

    const isEditing = !editBox.classList.contains('hidden');
    if (isEditing) {
      editBox.classList.add('hidden');
      viewBox.classList.remove('hidden');
      if (btn) btn.innerHTML = '✏️ 編輯公告';
    } else {
      // 確保展開
      const body = document.getElementById('guild-notice-body');
      if (body && body.classList.contains('hidden')) {
        this.toggleCollapseGuildNotice();
      }
      viewBox.classList.add('hidden');
      editBox.classList.remove('hidden');
      if (btn) btn.innerHTML = '✕ 取消編輯';
      const inputTitle = document.getElementById('guild-notice-input-title');
      if (inputTitle) inputTitle.focus();
    }
  }

  /**
   * 儲存編輯後的公告內容
   */
  saveGuildNoticeFromEdit() {
    const type = this.currentGuildNoticeType;
    const inputTitle = document.getElementById('guild-notice-input-title');
    const inputContent = document.getElementById('guild-notice-input-content');

    const title = inputTitle ? inputTitle.value.trim() : '';
    const content = inputContent ? inputContent.value.trim() : '';

    this.guildNoticeData[type] = {
      title: title || '公會公告',
      content: content || ''
    };

    this.saveGuildNoticeData();
    this.renderGuildNoticePanel();
    this.toggleEditGuildNotice();
    this.showToast('✅ 公告內容已儲存！');
  }

  /**
   * 恢復當前公告為官方範本
   */
  resetCurrentGuildNoticeToDefault() {
    const type = this.currentGuildNoticeType;
    const defaults = this.getDefaultGuildNoticeData();
    if (confirm('確定要載入此類別的官方推薦公告範本嗎？現有自訂內容將被覆蓋。')) {
      if (defaults[type]) {
        this.guildNoticeData[type] = { ...defaults[type] };
        this.saveGuildNoticeData();
        this.renderGuildNoticePanel();
        this.showToast('已載入推薦公告範本！');
      }
    }
  }

  /**
   * 折疊 / 展開公告欄位
   */
  toggleCollapseGuildNotice() {
    const body = document.getElementById('guild-notice-body');
    const btn = document.getElementById('btn-collapse-notice');
    if (!body) return;

    this.isGuildNoticeCollapsed = !this.isGuildNoticeCollapsed;
    if (this.isGuildNoticeCollapsed) {
      body.classList.add('hidden');
      if (btn) btn.innerHTML = '▸ 展開';
    } else {
      body.classList.remove('hidden');
      if (btn) btn.innerHTML = '▾ 折疊';
    }
  }

  /**
   * 一鍵複製全公會公告內容 (適合 Line / Discord)
   */
  copyGuildNotice() {
    const type = this.currentGuildNoticeType;
    const data = this.guildNoticeData[type] || { title: '', content: '' };
    const title = (data.title || '').trim();
    const content = (data.content || '').trim();

    if (!title && !content) {
      alert('目前公告內容為空！');
      return;
    }

    const fullNotice = `${title}\n${'━'.repeat(24)}\n${content}`;
    navigator.clipboard.writeText(fullNotice).then(() => {
      this.showToast('📋 公告內容已成功複製到剪貼簿！');
    }).catch(() => {
      prompt('請手動複製公告文字：', fullNotice);
    });
  }

  /* ============================================================
   * 動態物種懶人包模組 (自由新增、修改名稱、刪減、自動匹配 Icon、一鍵複製)
   * ============================================================ */

  /**
   * 自動依物種名稱智能偵測並匹配 Emoji 圖標
   */
  detectSpeciesIcon(name) {
    if (!name || typeof name !== 'string') return '🧬';
    const s = name.trim().toLowerCase();

    // 關鍵字模式匹配
    if (/蜣螂|糞金龜|金龜|屎殼郎|甲蟲|甲壳|甲殼|甲/.test(s)) return '🪲';
    if (/金魚|錦鯉|魚|水族|水系|鯊|鯨/.test(s)) return '🐠';
    if (/北極貝|貝|蚌|扇貝|蛤|螺|海鮮/.test(s)) return '🐚';
    if (/倉鼠|鼠|松鼠|豚鼠|老鼠|土撥鼠/.test(s)) return '🐹';
    if (/螳螂|刀客|雙刀|螳/.test(s)) return '🦗';
    if (/蜜蜂|蜂|黃蜂|虎頭蜂|熊蜂/.test(s)) return '🐝';
    if (/蜘蛛|蜘蛛俠|蛛|織網/.test(s)) return '🕷️';
    if (/蠍|毒蠍|蠍子/.test(s)) return '🦂';
    if (/蟹|螃蟹|帝王蟹|青蟹/.test(s)) return '🦀';
    if (/蝶|蝴蝶|飛蛾|蛾/.test(s)) return '🦋';
    if (/蟻|螞蟻|工蟻|兵蟻|蟻后/.test(s)) return '🐜';
    if (/龍|巨龍|神龍|黑龍|火龍|幼龍/.test(s)) return '🐉';
    if (/鷹|雕|鳥|飛禽|烏鴉|隼/.test(s)) return '🦅';
    if (/蛇|毒蛇|蟒|巨蟒/.test(s)) return '🐍';
    if (/機械|機器|科技|晶片|鋼鐵|高達/.test(s)) return '🤖';
    if (/天使|神聖|光系|光芒|羽翼/.test(s)) return '👼';
    if (/惡魔|魔鬼|地獄|暗黑|暗系/.test(s)) return '😈';
    if (/活屍|殭屍|喪屍|亡靈|骷髏/.test(s)) return '🧟';
    if (/異種|異形|外星|變異/.test(s)) return '👽';
    if (/蝸牛|蝸|黃金蝸牛/.test(s)) return '🐌';

    return '🧬';
  }

  /**
   * 取得預設物種清單 (預設五大物種週)
   */
  getDefaultSpeciesList() {
    return [
      {
        id: 'beetle',
        name: '蜣螂週',
        icon: '🪲',
        title: '【蝸牛之家】🪲 蜣螂週物種戰作戰指令與重點懶人包',
        content: `【本週物種】🪲 蜣螂（地下防空洞）
【活動時間】本週五 05:00 ～ 下週一 04:59

【核心克制與兵種推薦】
1. 兵種克制：優先配置【異種】兵種，針對毒抗與甲殼有增傷優勢
2. 屬性重點：蜣螂具備高防毒與腐蝕酸液，前排部隊務必注意防禦續航
3. 敢死隊成員：請統一演練最強【異種】輸出陣型，確保第一梯次爆發

【採集與挖礦分配】
• 1～10 號隊員：優先清理毒氣防空洞與前線障礙物
• 11～30 號隊員：專注挖掘物種寶箱、黏土礦脈與科技晶片
• 候補隊員：隨時替補採集點，並清理外圍殘存毒蟲

【打王與任務注意事項】
• 每日免費鑽地次數請務必打滿，勿浪費體力
• 週六晚間 20:00 統一開打公會王，請聽語音與指令不要提早開打
• 遇到求助氣泡請全體成員互相點擊加速，互利共贏

🐌 蝸牛之家全員齊心協力，本週全力衝刺！🪲💪`
      },
      {
        id: 'goldfish',
        name: '金魚週',
        icon: '🐠',
        title: '【蝸牛之家】🐠 金魚週物種戰作戰指令與重點懶人包',
        content: `【本週物種】🐠 金魚（水族霸主）
【活動時間】本週五 05:00 ～ 下週一 04:59

【核心克制與兵種推薦】
1. 兵種克制：優先配置【活屍】兵種，針對水系生命體有額外壓制
2. 屬性重點：金魚王生命極厚且帶有水流護盾，需依靠高攻擊與破甲貫穿
3. 敢死隊成員：以活屍為主力、副選巨龍，維持穩定破盾輸出

【採集與挖礦分配】
• 珍珠貝採集點優先佔領，珍珠為本週兌換核心物資的重要資源
• 遇到暴風雨水域請指派高追擊成員前往探測與開採
• 每日記得定時領取魚餌與水下探測設備，加速地圖推進

【打王與任務注意事項】
• 週日 21:00 前全員需完成個人物種戰備任務 20 次
• 敢死隊 30 人打王時務必注意技能配合與輪替順序
• 未能準時出席跨服戰者請提前向幹部報備請假

🐌 水族爭霸，蝸牛必勝！大家衝刺第一名！🌊💪`
      },
      {
        id: 'clam',
        name: '北極貝週',
        icon: '🐚',
        title: '【蝸牛之家】🐚 北極貝週物種戰作戰指令與重點懶人包',
        content: `【本週物種】🐚 北極貝（極地甲殼）
【活動時間】本週五 05:00 ～ 下週一 04:59

【核心克制與兵種推薦】
1. 兵種克制：優先配置【機械 / 天使】兵種，以高穿甲貫穿厚重冰殼
2. 屬性重點：極地冰甲具有高防禦與反震傷害，需靠破甲與真實傷害
3. 敢死隊成員：機械兵種優先，確保單回合貫穿破甲傷害達標

【採集與挖礦分配】
• 冰川礦坑深度較深，請隊員攜帶足夠鎬頭與破冰防寒裝備
• 冰晶核心採集點為公會科技關鍵，各組隊長指派專人採滿
• 嚴禁在未標記之深層冰裂縫單獨冒進，避免部隊凍傷減員

【打王與任務注意事項】
• 王具備冰凍控制，開打前請檢查耐寒抗性與符文搭配
• 週六 20:30 全體集合破除冰壁防禦陣，聽指令集火打王
• 戰力達標成員請於週日前更新最新戰力數據以利統計

🐌 破冰前行，勇奪佳績！北極貝週全員衝鋒！❄️💪`
      },
      {
        id: 'hamster',
        name: '倉鼠週',
        icon: '🐹',
        title: '【蝸牛之家】🐹 倉鼠週物種戰作戰指令與重點懶人包',
        content: `【本週物種】🐹 倉鼠（地道糧倉）
【活動時間】本週五 05:00 ～ 下週一 04:59

【核心克制與兵種推薦】
1. 兵種克制：優先配置【惡魔】兵種，針對敏捷速度型對手有壓制優勢
2. 屬性重點：倉鼠閃避率與追擊極高，命中率、暴擊與追擊屬性為首選
3. 敢死隊成員：以惡魔 + 異種混編，提高命中與暴擊率

【採集與挖礦分配】
• 本週核心在於【糧倉爭奪】，所有穀物儲備點必須佔好佔滿
• 倉鼠地道交錯複雜，注意清理伏兵，避免採集部隊受阻
• 每日定時收割葵花籽與堅果物資，運回公會大本營

【打王與任務注意事項】
• 倉鼠王會偷取資源，擊殺速度越快公會損失越少
• 週五開局即刻壓制周邊地洞，週六全力攻打主巢
• 敢死隊員請確認陣容演練已儲存至最新版本

🐌 搶空糧倉，打爆倉鼠！公會夥伴們衝呀！🌰💪`
      },
      {
        id: 'mantis',
        name: '螳螂週',
        icon: '🦗',
        title: '【蝸牛之家】🦗 螳螂週物種戰作戰指令與重點懶人包',
        content: `【本週物種】🦗 螳螂（密林刀客）
【活動時間】本週五 05:00 ～ 下週一 04:59

【核心克制與兵種推薦】
1. 兵種克制：優先配置【天使 / 巨龍】兵種，能有效抵擋連斬傷害
2. 屬性重點：螳螂攻擊力超高且具備先手連斬，前排防禦與回血必不可少
3. 敢死隊成員：巨龍兵種為主，天使為輔，以高防高均分承受第一波爆發

【採集與挖礦分配】
• 叢林隱蔽點眾多，採集隊伍務必結伴，防止被落單刀客偷襲
• 露水與枯葉標本採集請交由高機動性成員完成
• 優先攻佔密林制高點以取得視野優勢

【打王與任務注意事項】
• 螳螂刀王具備斬殺機制，殘血隊員請先由後方替補接手
• 週六 20:00 準時吹響集結號角，敢死隊第一波衝鋒
• 全員記得打卡簽到，領取物種戰每週分紅

🐌 刀刃無情，蝸牛有心！螳螂週全員出擊！⚔️💪`
      }
    ];
  }

  /**
   * 載入動態物種清單
   */
  loadSpeciesList() {
    const defaults = this.getDefaultSpeciesList();
    try {
      const saved = localStorage.getItem('guild_species_list');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
      // 相容舊版 guild_species_announcements 轉移
      const oldSaved = localStorage.getItem('guild_species_announcements');
      if (oldSaved) {
        const oldObj = JSON.parse(oldSaved);
        if (oldObj && typeof oldObj === 'object') {
          return defaults.map(sp => {
            if (oldObj[sp.id]) {
              return {
                ...sp,
                title: oldObj[sp.id].title || sp.title,
                content: oldObj[sp.id].content || sp.content
              };
            }
            return sp;
          });
        }
      }
    } catch (e) {
      console.warn('載入物種清單失敗，使用預設值:', e);
    }
    return defaults;
  }

  /**
   * 儲存動態物種清單
   */
  saveSpeciesList() {
    try {
      localStorage.setItem('guild_species_list', JSON.stringify(this.speciesList));
      const statusEl = document.getElementById('species-save-status');
      if (statusEl) {
        statusEl.textContent = '● 已自動儲存';
        statusEl.className = 'text-emerald-400 font-mono';
      }
    } catch (e) {
      console.error('儲存物種清單失敗:', e);
    }
  }

  /**
   * 渲染物種子分頁按鈕清單 (動態渲染)
   */
  renderSpeciesSubTabs() {
    const container = document.getElementById('species-subtabs-container');
    if (!container) return;

    if (!this.speciesList || this.speciesList.length === 0) {
      this.speciesList = this.getDefaultSpeciesList();
    }

    // 確保當前 ID 有效
    const currentItem = this.speciesList.find(s => s.id === this.currentSpeciesId) || this.speciesList[0];
    this.currentSpeciesId = currentItem.id;

    container.innerHTML = this.speciesList.map((sp, idx) => {
      const isActive = sp.id === this.currentSpeciesId;
      const btnClass = isActive
        ? 'px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 bg-emerald-950 text-emerald-300 border border-emerald-600 shadow-md ring-1 ring-emerald-500/50'
        : 'px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 border border-transparent';

      return `
        <button onclick="app.switchSpeciesSubTab('${sp.id}')" id="species-tab-btn-${sp.id}" class="${btnClass}">
          <span class="text-base">${sp.icon || '🧬'}</span>
          <span>${this.escapeHtml(sp.name)}</span>
        </button>
      `;
    }).join('');
  }

  /**
   * 切換物種子分頁
   */
  switchSpeciesSubTab(speciesId) {
    // 切換前先儲存當前輸入內容
    const curItem = this.speciesList.find(s => s.id === this.currentSpeciesId);
    if (curItem) {
      const inputTitle = document.getElementById('species-input-title');
      const inputContent = document.getElementById('species-input-content');
      if (inputTitle) curItem.title = inputTitle.value;
      if (inputContent) curItem.content = inputContent.value;
      this.saveSpeciesList();
    }

    this.currentSpeciesId = speciesId;
    this.renderSpeciesSubTabs();
    this.renderSpeciesTab();
  }

  /**
   * 渲染物種懶人包內容 (標題、內文、Icon、卡片標題)
   */
  renderSpeciesTab() {
    const item = this.speciesList.find(s => s.id === this.currentSpeciesId) || this.speciesList[0];
    if (!item) return;

    // 1. 更新卡片圖標與標題
    const iconEl = document.getElementById('species-badge-icon');
    const titleCardEl = document.getElementById('species-card-title');
    const badgeEl = document.getElementById('species-current-badge');
    const idx = this.speciesList.findIndex(s => s.id === item.id);

    if (iconEl) iconEl.textContent = item.icon || '🧬';
    if (titleCardEl) titleCardEl.innerHTML = `<span>${this.escapeHtml(item.name)} - 公告自訂編輯區</span>`;
    if (badgeEl) badgeEl.textContent = `第 ${idx + 1} 週物種`;

    // 2. 填充輸入欄位
    const inputTitle = document.getElementById('species-input-title');
    const inputContent = document.getElementById('species-input-content');
    if (inputTitle) inputTitle.value = item.title || '';
    if (inputContent) inputContent.value = item.content || '';

    // 3. 更新即時社群預覽框
    this.updateSpeciesLivePreview();
  }

  /**
   * 即時輸入更新與自動儲存
   */
  handleSpeciesInput() {
    const item = this.speciesList.find(s => s.id === this.currentSpeciesId);
    if (!item) return;

    const inputTitle = document.getElementById('species-input-title');
    const inputContent = document.getElementById('species-input-content');
    const statusEl = document.getElementById('species-save-status');

    if (inputTitle) item.title = inputTitle.value;
    if (inputContent) item.content = inputContent.value;

    if (statusEl) {
      statusEl.textContent = '○ 儲存中...';
      statusEl.className = 'text-amber-400 font-mono';
    }

    this.updateSpeciesLivePreview();

    // 防抖自動儲存
    clearTimeout(this._speciesAutoSaveTimer);
    this._speciesAutoSaveTimer = setTimeout(() => {
      this.saveSpeciesList();
    }, 400);
  }

  /**
   * 更新右側即時發布預覽效果
   */
  updateSpeciesLivePreview() {
    const previewEl = document.getElementById('species-live-preview');
    if (!previewEl) return;

    const item = this.speciesList.find(s => s.id === this.currentSpeciesId);
    if (!item) {
      previewEl.innerHTML = '<span class="text-slate-500 italic">尚無物種資料</span>';
      return;
    }

    const title = (item.title || '').trim();
    const content = (item.content || '').trim();

    if (!title && !content) {
      previewEl.innerHTML = '<span class="text-slate-500 italic">尚無內容，請在左側輸入公告標題與內文...</span>';
      return;
    }

    let fullText = '';
    if (title) {
      fullText += `${title}\n${'━'.repeat(24)}\n`;
    }
    if (content) {
      fullText += content;
    }

    previewEl.textContent = fullText;
  }

  /**
   * 在內文游標處插入常用文字段落標籤
   */
  insertSpeciesSnippet(text) {
    const textarea = document.getElementById('species-input-content');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;

    textarea.value = val.substring(0, start) + text + val.substring(end);
    textarea.selectionStart = textarea.selectionEnd = start + text.length;
    textarea.focus();

    this.handleSpeciesInput();
  }

  /**
   * 一鍵複製當前物種公告內文 (整合標題與內文)
   */
  copyCurrentSpeciesReport() {
    const item = this.speciesList.find(s => s.id === this.currentSpeciesId);
    if (!item) return;

    const title = (item.title || '').trim();
    const content = (item.content || '').trim();

    if (!title && !content) {
      alert(`【${item.name}】目前尚無任何文字內容可複製！`);
      return;
    }

    let report = '';
    if (title) {
      report += `${title}\n${'━'.repeat(24)}\n`;
    }
    if (content) {
      report += content;
    }

    navigator.clipboard.writeText(report).then(() => {
      this.showToast(`📋 已成功複製【${item.name}】公告內文至剪貼簿！`);
    }).catch(() => {
      prompt(`請手動複製【${item.name}】公告內容：`, report);
    });
  }

  /**
   * 清空當前物種內文
   */
  clearCurrentSpeciesContent() {
    const item = this.speciesList.find(s => s.id === this.currentSpeciesId);
    if (!item) return;

    if (confirm(`確定要清空【${item.name}】的輸入文字嗎？`)) {
      item.title = '';
      item.content = '';
      this.saveSpeciesList();
      this.renderSpeciesTab();
      this.showToast(`已清空【${item.name}】內容`);
    }
  }

  /**
   * 載入官方標準物種預設範本
   */
  resetSpeciesToDefaultTemplate() {
    const item = this.speciesList.find(s => s.id === this.currentSpeciesId);
    if (!item) return;

    if (confirm(`確定要將【${item.name}】的內容重設為官方推薦預設範本嗎？現有自訂內容將被覆蓋。`)) {
      const defaults = this.getDefaultSpeciesList();
      const match = defaults.find(d => d.id === item.id) || defaults.find(d => d.name === item.name) || defaults[0];
      if (match) {
        item.title = match.title;
        item.content = match.content;
        this.saveSpeciesList();
        this.renderSpeciesTab();
        this.showToast(`已成功載入【${item.name}】預設範本！`);
      }
    }
  }

  /**
   * 開啟「新增物種」彈窗
   */
  openAddSpeciesModal() {
    const titleEl = document.getElementById('modal-species-title');
    const nameInput = document.getElementById('modal-species-name');
    const iconInput = document.getElementById('modal-species-icon');
    const previewEl = document.getElementById('modal-species-icon-preview');
    const idInput = document.getElementById('modal-species-id');
    const isEditInput = document.getElementById('modal-species-is-edit');
    const headerIconEl = document.getElementById('modal-species-header-icon');

    if (titleEl) titleEl.textContent = '➕ 新增物種週';
    if (headerIconEl) headerIconEl.textContent = '🧬';
    if (nameInput) nameInput.value = '';
    if (iconInput) iconInput.value = '🧬';
    if (previewEl) previewEl.textContent = '🧬';
    if (idInput) idInput.value = 'sp_' + Date.now();
    if (isEditInput) isEditInput.value = '0';

    this.openModal('species-edit-modal');
    if (nameInput) setTimeout(() => nameInput.focus(), 100);
  }

  /**
   * 開啟「編輯/重新命名物種」彈窗
   */
  openEditSpeciesModal() {
    const item = this.speciesList.find(s => s.id === this.currentSpeciesId);
    if (!item) return;

    const titleEl = document.getElementById('modal-species-title');
    const nameInput = document.getElementById('modal-species-name');
    const iconInput = document.getElementById('modal-species-icon');
    const previewEl = document.getElementById('modal-species-icon-preview');
    const idInput = document.getElementById('modal-species-id');
    const isEditInput = document.getElementById('modal-species-is-edit');
    const headerIconEl = document.getElementById('modal-species-header-icon');

    if (titleEl) titleEl.textContent = `✏️ 編輯物種：${item.name}`;
    if (headerIconEl) headerIconEl.textContent = item.icon || '🧬';
    if (nameInput) nameInput.value = item.name;
    if (iconInput) iconInput.value = item.icon || '🧬';
    if (previewEl) previewEl.textContent = item.icon || '🧬';
    if (idInput) idInput.value = item.id;
    if (isEditInput) isEditInput.value = '1';

    this.openModal('species-edit-modal');
    if (nameInput) setTimeout(() => nameInput.focus(), 100);
  }

  /**
   * 物種彈窗名稱輸入時自動匹配 Icon
   */
  handleSpeciesNameModalInput(val) {
    const autoIcon = this.detectSpeciesIcon(val);
    const iconInput = document.getElementById('modal-species-icon');
    const previewEl = document.getElementById('modal-species-icon-preview');
    if (iconInput) iconInput.value = autoIcon;
    if (previewEl) previewEl.textContent = autoIcon;
  }

  /**
   * 手動選取推薦 Emoji 圖標
   */
  setSpeciesModalIcon(emoji) {
    const iconInput = document.getElementById('modal-species-icon');
    const previewEl = document.getElementById('modal-species-icon-preview');
    if (iconInput) iconInput.value = emoji;
    if (previewEl) previewEl.textContent = emoji;
  }

  /**
   * 儲存彈窗中的物種 (新增或更新)
   */
  saveSpeciesMetaFromModal() {
    const nameInput = document.getElementById('modal-species-name');
    const iconInput = document.getElementById('modal-species-icon');
    const idInput = document.getElementById('modal-species-id');
    const isEditInput = document.getElementById('modal-species-is-edit');

    const name = nameInput ? nameInput.value.trim() : '';
    if (!name) {
      alert('請輸入物種名稱！');
      return;
    }

    const icon = iconInput ? (iconInput.value || this.detectSpeciesIcon(name)) : this.detectSpeciesIcon(name);
    const isEdit = isEditInput ? isEditInput.value === '1' : false;
    const id = (idInput && idInput.value) ? idInput.value : ('sp_' + Date.now());

    if (isEdit) {
      const idx = this.speciesList.findIndex(s => s.id === id);
      if (idx !== -1) {
        this.speciesList[idx].name = name;
        this.speciesList[idx].icon = icon;
        // 若標題仍是預設格式，同步更新標題
        if (!this.speciesList[idx].title || this.speciesList[idx].title.includes('物種戰作戰指令')) {
          this.speciesList[idx].title = `【蝸牛之家】${icon} ${name}物種戰作戰指令與重點懶人包`;
        }
        this.showToast(`已成功修改物種為【${icon} ${name}】！`);
      }
    } else {
      const newSpecies = {
        id,
        name,
        icon,
        title: `【蝸牛之家】${icon} ${name}物種戰作戰指令與重點懶人包`,
        content: `【本週物種】${icon} ${name}\n【活動時間】本週五 05:00 ～ 下週一 04:59\n\n【核心克制與兵種推薦】\n1. 兵種克制：請依本週目標配置克制兵種\n2. 屬性重點：前排防禦與回血續航\n3. 敢死隊成員：請至兵種演練上傳最新陣型\n\n【採集與打王注意事項】\n• 每日物種任務與採集挖礦請積極完成\n• 週六晚間統一集合打王\n\n🐌 蝸牛之家全員出擊，全力衝刺！💪`
      };
      this.speciesList.push(newSpecies);
      this.currentSpeciesId = id;
      this.showToast(`已成功新增物種【${icon} ${name}】！`);
    }

    this.saveSpeciesList();
    this.closeModal('species-edit-modal');
    this.renderSpeciesSubTabs();
    this.renderSpeciesTab();
  }

  /**
   * 刪除當前物種
   */
  deleteCurrentSpecies() {
    if (this.speciesList.length <= 1) {
      alert('【防呆保護】公會至少需保留 1 個物種懶人包，無法刪除！');
      return;
    }

    const curItem = this.speciesList.find(s => s.id === this.currentSpeciesId);
    if (!curItem) return;

    if (confirm(`確定要刪除物種【${curItem.icon} ${curItem.name}】嗎？刪除後該物種的所有公告內容將被移除。`)) {
      this.speciesList = this.speciesList.filter(s => s.id !== curItem.id);
      this.currentSpeciesId = this.speciesList[0].id;
      this.saveSpeciesList();
      this.renderSpeciesSubTabs();
      this.renderSpeciesTab();
      this.showToast(`已成功刪除物種【${curItem.name}】！`);
    }
  }

  /**
   * 依懲罰紀錄 ID 開啟編輯彈窗
   */
  openEditPenaltyModalById(penaltyId) {
    const pen = this.penalties.find(p => p.id === penaltyId);
    if (!pen) return;
    this.openPenaltyModalForMember(null, pen.name);
  }

  /**
   * 從總表直接開啟成員快速懲罰/處分設定彈窗 (或從懲罰清單點擊編輯)
   */
  openPenaltyModalForMember(targetId, targetName) {
    const id = targetId ? decodeURIComponent(targetId) : '';
    const name = targetName ? decodeURIComponent(targetName) : '';

    let member = null;
    if (id) {
      member = this.members.find(m => m.id === id);
    }
    if (!member && name) {
      member = this.members.find(m => (m.name || '').trim().toLowerCase() === name.trim().toLowerCase());
    }
    if (!member && id) {
      member = this.members.find(m => (m.name || '').trim().toLowerCase() === id.trim().toLowerCase());
    }
    const memberName = member ? member.name : (name || id);
    if (!memberName) {
      alert('請先選擇或輸入成員暱稱！');
      return;
    }

    const nameEl = document.getElementById('modal-penalty-name');
    const actionEl = document.getElementById('modal-penalty-action');
    const statusEl = document.getElementById('modal-penalty-status');
    const reasonEl = document.getElementById('modal-penalty-reason');
    const dateEl = document.getElementById('modal-penalty-date');
    const deleteBtn = document.getElementById('modal-penalty-delete-btn');

    if (nameEl) nameEl.value = memberName;

    // 檢查該成員是否已有登記處分
    const existing = this.penalties.find(p => (p.name || '').trim().toLowerCase() === memberName.trim().toLowerCase());
    if (existing) {
      const act = (existing.action || '').replace(/\s+/g, '');
      if (actionEl) {
        if (act.includes('取消敢死隊')) actionEl.value = '取消敢死隊資格';
        else if (act.includes('警告2')) actionEl.value = '警告2次';
        else actionEl.value = '警告1次';
      }

      const st = (existing.status || '').trim();
      if (statusEl) {
        if (st === '已銷假/補救') statusEl.value = '已銷假/補救';
        else if (st === '未執行') statusEl.value = '未執行';
        else statusEl.value = '執行中';
      }

      if (reasonEl) reasonEl.value = existing.reason || '';
      if (dateEl) dateEl.value = existing.date || new Date().toISOString().split('T')[0];
      if (deleteBtn) deleteBtn.classList.remove('hidden');
    } else {
      if (actionEl) actionEl.value = '警告1次';
      if (statusEl) statusEl.value = '執行中'; // 預設處分登記即刻生效執行中
      if (reasonEl) reasonEl.value = '';
      if (dateEl) dateEl.value = new Date().toISOString().split('T')[0];
      if (deleteBtn) deleteBtn.classList.add('hidden');
    }

    this.syncTagButtonStyles('modal-penalty-reason', 'modal-penalty-tags');

    const modal = document.getElementById('penalty-modal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.style.display = 'flex';
    }
  }

  /**
   * 彈窗快速填入懲罰原因標籤 (相容保留)
   */
  quickFillModalPenaltyReason(reason) {
    this.togglePenaltyTag('modal-penalty-reason', 'modal-penalty-tags', reason);
  }

  /**
   * 從彈窗儲存處分 (新增或更新，允許隨時調整處分內容，即時同步至懲罰名單)
   */
  savePenaltyFromModal() {
    const nameEl = document.getElementById('modal-penalty-name');
    const actionEl = document.getElementById('modal-penalty-action');
    const statusEl = document.getElementById('modal-penalty-status');
    const reasonEl = document.getElementById('modal-penalty-reason');
    const dateEl = document.getElementById('modal-penalty-date');

    const name = nameEl ? nameEl.value.trim() : '';
    const action = actionEl ? actionEl.value : '警告1次';
    const status = statusEl ? statusEl.value : '執行中';
    const reason = reasonEl ? reasonEl.value.trim() : '';
    const date = dateEl && dateEl.value ? dateEl.value : new Date().toISOString().split('T')[0];

    if (!name) {
      alert('無效的成員暱稱！');
      return;
    }

    const finalReason = reason || '未達公會戰標準';

    const existingIdx = this.penalties.findIndex(p => (p.name || '').trim().toLowerCase() === name.toLowerCase());
    if (existingIdx >= 0) {
      this.penalties[existingIdx] = {
        ...this.penalties[existingIdx],
        action,
        status,
        reason: finalReason,
        date
      };
      this.showToast(`已更新【${name}】的處分內容：${action} (${status})！`);
    } else {
      const record = {
        id: 'pen_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        name,
        reason: finalReason,
        action,
        date,
        status
      };
      this.penalties.unshift(record);
      this.showToast(`已成功為【${name}】登記處分：${action}！`);
    }

    this.saveToStorage();
    this.closeModal('penalty-modal');
    this.render();
  }

  /**
   * 從彈窗解除當前成員之處分
   */
  deletePenaltyForCurrentModal() {
    const nameEl = document.getElementById('modal-penalty-name');
    const name = nameEl ? nameEl.value.trim() : '';
    if (!name) return;

    if (confirm(`確定要解除【${name}】的處分紀錄嗎？`)) {
      this.penalties = this.penalties.filter(p => (p.name || '').trim().toLowerCase() !== name.toLowerCase());
      this.saveToStorage();
      this.closeModal('penalty-modal');
      this.render();
      this.showToast(`已解除【${name}】的處分！`);
    }
  }

  // 模態彈窗輔助函式
  openModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
      modal.classList.remove('hidden');
      modal.style.display = 'flex';
    }
  }

  /**
   * 切換「僅顯示超過8週未更新成員」快捷篩選
   */
  toggleStagnantFilter() {
    this.onlyStagnantFilter = !this.onlyStagnantFilter;
    const btn = document.getElementById('btn-filter-stagnant');
    if (btn) {
      if (this.onlyStagnantFilter) {
        btn.className = 'px-2.5 py-1.5 rounded-lg bg-amber-900/90 text-amber-200 border border-amber-500 text-xs font-bold flex items-center gap-1.5 transition shadow-sm ring-1 ring-amber-400/50';
      } else {
        btn.className = 'px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition';
      }
    }
    this.renderTable();
    if (this.onlyStagnantFilter) {
      const count = this.members.filter(m => this.getMemberStagnantInfo(m).isStagnant).length;
      this.showToast(`已過濾顯示：共 ${count} 位超過 8 週數據未更新成員`);
    } else {
      this.showToast('已取消過濾，顯示全體成員名單');
    }
  }

  /**
   * 開啟超過 8 週久未更新成員催繳彈窗
   */
  openStagnantModal() {
    const stagnantList = this.members
      .map(m => ({ member: m, info: this.getMemberStagnantInfo(m) }))
      .filter(item => item.info.isStagnant)
      .sort((a, b) => b.info.stagnantWeeks - a.info.stagnantWeeks);

    const badgeEl = document.getElementById('stagnant-modal-badge');
    const weekEl = document.getElementById('stagnant-modal-current-week');
    const tbody = document.getElementById('stagnant-modal-tbody');

    if (badgeEl) badgeEl.textContent = `共 ${stagnantList.length} 人`;
    if (weekEl) weekEl.textContent = this.currentWeek;

    if (tbody) {
      if (stagnantList.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="5" class="py-12 text-center text-slate-400 space-y-2">
              <span class="text-3xl block">🎉</span>
              <p class="font-bold text-emerald-400 text-sm">全員戰力數據皆正常更新！</p>
              <p class="text-xs text-slate-500">當前第 ${this.currentWeek} 週名單中，沒有任何超過 8 週數據完全未變更的成員。</p>
            </td>
          </tr>
        `;
      } else {
        tbody.innerHTML = stagnantList.map((item, idx) => {
          const m = item.member;
          const info = item.info;
          return `
            <tr class="hover:bg-slate-800/60 border-b border-slate-800 transition">
              <td class="p-2.5 text-center text-slate-500 font-mono">${idx + 1}</td>
              <td class="p-2.5 text-left font-bold text-white flex items-center gap-1.5">
                <span class="text-amber-400">⚠️</span>
                <span>${this.escapeHtml(m.name)}</span>
              </td>
              <td class="p-2.5 text-right font-mono text-cyan-300 font-bold">${(m.calc_total || 0).toLocaleString()}</td>
              <td class="p-2.5 text-center">
                <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-amber-950 text-amber-300 border border-amber-600 font-mono">
                  連續 ${info.stagnantWeeks} 週
                </span>
              </td>
              <td class="p-2.5 text-center">
                <button onclick="app.copySingleMemberReminder('${this.escapeHtml(m.name)}', ${info.stagnantWeeks})" 
                  class="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-amber-200 border border-slate-700 text-xs font-medium flex items-center gap-1 mx-auto transition" title="複製此成員的提醒文字">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
                  複製提醒
                </button>
              </td>
            </tr>
          `;
        }).join('');
      }
    }

    this.openModal('stagnant-modal');
  }

  /**
   * 複製單一成員催繳提醒文字
   */
  copySingleMemberReminder(name, weeks) {
    const text = `【蝸牛之家 戰力更新提醒】🐌\n@${name} 您好！您在公會名冊中的戰力數據已連續 ${weeks} 週完全未更新。\n請於本週提交最新兵種演練截圖，以利公會長統計本週敢死隊名單，辛苦了！✨`;
    navigator.clipboard.writeText(text).then(() => {
      this.showToast(`已複製【${name}】的催繳提醒至剪貼簿！`);
    }).catch(() => {
      prompt('請手動複製提醒文字：', text);
    });
  }

  /**
   * 一鍵複製全體久未更新成員催繳公告
   */
  copyAllStagnantReport() {
    const stagnantList = this.members
      .map(m => ({ member: m, info: this.getMemberStagnantInfo(m) }))
      .filter(item => item.info.isStagnant)
      .sort((a, b) => b.info.stagnantWeeks - a.info.stagnantWeeks);

    if (stagnantList.length === 0) {
      alert('目前沒有超過 8 週未更新的成員！');
      return;
    }

    let text = `📢【蝸牛之家 公會戰力久未更新催繳名單】📢\n`;
    text += `📅 當前週次：第 ${this.currentWeek} 週\n`;
    text += `⚠️ 久未更新人數：共 ${stagnantList.length} 人 (超過 8 週無數據變更)\n`;
    text += `────────────────────\n`;
    stagnantList.forEach((item, idx) => {
      text += `${idx + 1}. 【${item.member.name}】（連續停滯 ${item.info.stagnantWeeks} 週，目前戰力：${(item.member.calc_total || 0).toLocaleString()}）\n`;
    });
    text += `────────────────────\n`;
    text += `💡 以上隊員請盡速於群組或系統上傳最新演練截圖進行更新，以免影響敢死隊員選拔與週戰分配！感謝大家配合！🐌💪`;

    navigator.clipboard.writeText(text).then(() => {
      this.showToast('久未更新催繳公告已成功複製到剪貼簿！');
    }).catch(() => {
      prompt('請手動複製公告：', text);
    });
  }

  openOcrModal() {
    this.updateOcrEngineLabel();
    this.openModal('ocr-modal');
  }

  openFormulaModal() {
    document.getElementById('input-formula-hp-div').value = this.formulaConfig.hpDivisor;
    document.getElementById('input-formula-atk-mult').value = this.formulaConfig.atkMultiplier;
    document.getElementById('input-formula-decimals').value = this.formulaConfig.roundAvgDecimals;
    const modal = document.getElementById('formula-modal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.style.display = 'flex';
    }
  }

  saveFormulaConfig() {
    this.formulaConfig.hpDivisor = parseFloat(document.getElementById('input-formula-hp-div').value) || 15;
    this.formulaConfig.atkMultiplier = parseFloat(document.getElementById('input-formula-atk-mult').value) || 1.5;
    this.formulaConfig.roundAvgDecimals = parseInt(document.getElementById('input-formula-decimals').value, 10) || 1;
    this.closeModal('formula-modal');
    this.recalculateAll();
    this.showToast('公式設定已更新並完成全表格重新計算！');
  }

  closeModal(id) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.add('hidden');
      el.style.display = 'none';
    }
  }

  showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove('opacity-0', 'translate-y-4');
    toast.classList.add('opacity-100', 'translate-y-0');
    setTimeout(() => {
      toast.classList.remove('opacity-100', 'translate-y-0');
      toast.classList.add('opacity-0', 'translate-y-4');
    }, 3000);
  }

  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}

window.app = new GuildApp();
