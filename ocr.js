/**
 * 最強蝸牛公會數據統計 - 圖片 OCR 與智能數據萃取模組
 * 純動態辨識，絕不預設任何寫死名單，上傳多少張就辨識多少位成員！
 */

// 遊戲原生字型極速字模（領導力 12x16 連通字元 + 四圍 7 狀態文法 Viterbi DP 16px 高字模）
const GAME_FONT_TEMPLATES_HEX = {"th":16,"stat":{"0":{"w":9,"h":"000829464b39150300042854595756391301134a522b213b4f2d082a57310602154945123f531901000739521e4a4c0e0000043054265047090000032a552953460900000228572a54480a00000229582b544b0c0000032c582b514e1001000532572748541a0100083a562234582b030111484e171950491c1431563b0a08335955515a4c1c02010d304a4e421d0400"},"1":{"w":5,"h":"0003254832031f525f45234e5e6046454e3f5a45251f1e574504031857460000175746000018584700001858470000185846000018584700001858470001195846000119584500011957460001114435"},"2":{"w":9,"h":"03173a4d4d3a1503001947585253583f120123422b151a3d542e05070d0400031f4f3f0b00000000011548420d00000000011a4b3c0a000000000429502d05000000011041491802000000072e4f2d09020000031e4a3c110302000113404419040101000b384a2107010001072d49290a02000000224e41170b0a0a0903455d57464243433d1c3b4f4c47454646401f"},"3":{"w":9,"h":"082446524e330c0000264e58575c59310700283b261b2f574f1600080a02010b44572101000000000841572102000001031c4f4a160200091e2c444f290901011a49575d4e1f0400000e2f3c475744160000030a0d14385839020000020204195250050000000000104d540801010000011a534f0918160d0b1339563b09354743414751472008223d454543351f0f06"},"4":{"w":9,"h":"00000000123e3b0a00000000032a5b5311000000000b3c6054100000000324475b53130000000d3a43555417000002203b2b4a501601000e363115404c160103243f200b41501901133c35110b45551c012c4c2a0f11495620024359443638555f431841595550535f63562c18292d2c375a5b3417050d110e164b531e08020305020b434e1903010001000429381402"},"5":{"w":9,"h":"204953545455461600345b59514f5143140037552d110e100d03003e5118010000000000434f14010000000000465631211f11030000435f5d5a5a4c270700233b3a3b495c532201020505040d385d410200000000011855500300000000000f4d54040000000000104d52040101000001225845031a190e0c1a44592b033c514d4c5359421102234450524b34150501"},"6":{"w":9,"h":"0000061f3d4c4c380c00062d535854503d0e0225554b2a1a150d020f4a511d05010000002459350500000000003a59240f1a1b110400495b40495556472306516257463d43574b1d55613b1109123c583557581b020004215341535414000001184f454a591b000002195144355e3103000429573a1853511f0c19485423062c57564c5258370b010a2a474f4a320f02"},"7":{"w":9,"h":"4556565757575655354354535251535b5f3b0c13131313183c582c0000000000093d4f1a00000000021850410c000000000430562a03000000000e484e16000000000221573b0700000000073a5824010000000114514b100000000003295a3605000000000a42531c01000000011955420a0000000004325a2903010000000d4a511301010000001041320600000000"},"8":{"w":9,"h":"00093050564d2d0900052d5b5e595c532904124f5b2e19325649121d5a480b01114a52191a58480b00124d50160d4a5925092858430d02265a534052542504000e4c636262450e01062c58524659562a0723584e190a2853521f475c230200062c5a3a55510f0100021852445255140100031e54403e5e37110d183f582f184b5b5350565a421202153a4d514b341202"},"9":{"w":9,"h":"000b3352564b26050009385b5d595e552704245a52261830595118425e2d0300073a5d33525817000001205a4656551200000215554e545817000001175751465f30040108346052265b5731273c59635008345a605f584e5f4c00061e3132202b5b410000010102042f5c2e00010100011149531901050506123e5a2f060b36414350593d0c010c43575548290a0100"},"M":{"w":11,"h":"023d4819010002204b3a0203505e2b02000435604c02035061330300063b614d020351613705000a40614c020351603d0c011245604c0203515e4416021d475e4d0203515b46200325465a4d020351584227072b40574d02035156382e103135554d020350532e3521372b534d02035052243a343a21524c020350501b3f4b3a1a514c02034f4f143d5a3416514c0203504e10345b2a13504c0203504e0f2a552012504b02033d3b091836100b3b3802"},".":{"w":3,"h":"00000000000000000000000000000000000000000000000000000000000000000000000005060130360d4d551a384115"}},"lead":{"0":"00000421485150441d030000000221525d505460521d01000009426151232d5b623c0600000c49624d16205763470a00010d4c635018205763490c01010f51645118205764490c01011153645218205763490c010111526452171f57644a0c010110516452171e5763490c01010f4f6451171f5763490c01010f4d6351171f5763480c01010e4e6350171f5763480c01010e4d634f18205763460b01010a3e5e512c355c6035080101061c495a5457604a17060101060a21465051471e090601","1":"00000000000c374f2601000000000006193f5e61310100000000033057616460300100000000011e415a63603101000000000001083b62613102000000000000012d61613101000000000000012b62613202000000000000012b61613101000000000000012b62613101000000000000012b61613101000000000000012b61613101000000000000012b61603102000000000000012b616031020000000000000029615f2f010000000000000129616030010000000000000020524f25010000","2":"000001183e4d4d320f00000000000d465b474c5a3e0900000001295d4d1218535b22000000043d6347080d5062320100000541614407135563380200000222361e042a5f613101000000010301084363591b000000000000001b57634809000000000000063f625f2f020000000000011b5762450c000000000000053b615a1f010000000000001753624309000000000000063b61561c010000000000011b5563480e030200000000043a61645c463d310c0000000330505153535344120000","3":"000008314d525345220400000001235a604b4d605116000000053c625418215d5e2701000009465f480a185b61300300000522311e031b5c5f2b0200000102030209315f53170100000000000d3e5862480d0100000000000b385663571d01000000020303082f5f603102000004273828071c5b613c05000008455e4a0d1a5a613f0600000743604a0c195a61400600000843614c0d185a613d060000053660561d245c5e2f04000002184b5b4c4f5d4814020000010416394c4e3b15040200","4":"000000001b4f5858440c000000000003356164644d0c00000000000a496363634a0a000000000012516162634a0a00000000012350515e63480a00000000073f44355a614509000000001352301a5660440a0000000123561d0e5161440a000000063b4d0f0d516144090000000f504c141c58624e1300000012555c484c61635f3604000012566363636463634c0900000b3c4746526163603d050000010507071d555f4c17000000000000000e4f5e420a000000000000000a404f34070000","5":"0007314d5150535645110100010b47635e43393d310c0100010a47634a0d030403010000010b48634707020401000000010b47625325303d21030000010c47625d44505f511c0100010c466156252e58603e050001082b3f310b1d5562470800010407090601165362470a01000305070400114f62480a010004203323030e4c62470a010008405940060d4b62480a010008415b42070e4c62460a0100083d5f4e171e4e5c39080101051f525d4b4d57471a0501010408274b504f4420080401","6":"0000041f4450514c2f090000000220505a4d505e5a2d050000073b5e5320224c5b420d01000d46614f11051f32260d0201104b62531906090c0a070101114b625c3d37372609010001114c625e4745535127020001124c62572828516040070001124b62531c1a4c61480d01011149615115124860491001011049614e12104860491102011049624f110f48614a1102010f47614f111048614a1102010c3b5e5420225061450f02010921505c4a4b5b552b0c0201090f294746474629100a02","7":"0000204d535354544a1800000000285d626263635b2000000000265a5e5f62635c1f000000000e272b3351635a1d00000000000101043060571600000000000000012b605411000000000000000233614e0c00000000000000063e603f060000000000000011505e2b0100000000000000205d5c1f00000000000000012b615918000000000000000234624f0d000000000000000540613e05000000000000000e4f603102000000000000001f5c5e2500000000000000001c514b1600000000","8":"000004234c5655431901000000001c555e484b5f4c12000000023562571c245d5f2f02000005426353121b5c613703000006466354121c5c613503000005406355121d5c5f2f02000001285c59242c5d5318000000001553625657624508000000012a5d614f50615419000000054263551c215960360300000647634f0c1356623e0400000646634f0c1456623e040000064663500e1658623d040000054263561c235c6133020000022958604f5260521a0000000006234453513c1d040000","9":"000007294b52513f1702000000032b59605259604a150000000b4a635522335e5f330300000e51634a0c175563470700000e51634a0a1251634a0900000e51634c0b114f624a0800000e51634b0c104d614a0900000e50634d101951614a0900000c4c63582d3c5f624a09000004325c60515662624909000000092c3c2e375861470800000001070804174f61480800000421332203124f6244070000073e5e4c161f555d2f0300000122545d494d5c49130000000004244a524f3b17020000","/":"000000000000114934030000000000000001245b330200000000000000053c5e2500000000000000000e515b1d000000000000000015564c0e00000000000000001f563504000000000000000436582501000000000000000e4e541800000000000000001d59420800000000000000022f5d330200000000000000053d5a2201000000000000000d4d511200000000000000001d59460900000000000000022f5e350300000000000000053e5c25010000000000000006394111000000000000"}};

class GuildOcrProcessor {
  constructor() {
    this.version = 'v3.1';
    // 由使用者自行於瀏覽器 localStorage 設定 Gemini API Key（不內建任何金鑰）
    this.geminiApiKey = '';
    try {
      this.geminiApiKey = (localStorage.getItem('guild_gemini_key') || '').trim();
    } catch (e) {}

    // 快取 Tesseract.js v5 Worker，避免重複下載語言包並正確套用白名單與 PSM 參數
    this._workers = {};
    this._workerPromises = {};
    this._fontTemplates = null;
  }

  /**
   * 延遲解包遊戲字型模板（正規化零均值單位向量，供毫秒級 NCC 匹配）
   */
  getGameFontTemplates() {
    if (this._fontTemplates) return this._fontTemplates;
    const decodeHex = (hexStr) => {
      const len = hexStr.length >> 1;
      const raw = new Float32Array(len);
      let sum = 0;
      for (let i = 0; i < len; i++) {
        const v = parseInt(hexStr.substr(i * 2, 2), 16) / 100.0;
        raw[i] = v;
        sum += v;
      }
      const mean = sum / Math.max(1, len);
      const norm = new Float32Array(len);
      let sq = 0;
      for (let i = 0; i < len; i++) {
        const d = raw[i] - mean;
        norm[i] = d;
        sq += d * d;
      }
      const inv = 1.0 / (Math.sqrt(sq) + 1e-6);
      for (let i = 0; i < len; i++) norm[i] *= inv;
      return { raw, norm, mass: sum };
    };

    const stat = {};
    for (const [ch, obj] of Object.entries(GAME_FONT_TEMPLATES_HEX.stat)) {
      stat[ch] = { w: obj.w, ...decodeHex(obj.h) };
    }
    const lead = {};
    for (const [ch, hex] of Object.entries(GAME_FONT_TEMPLATES_HEX.lead)) {
      lead[ch] = decodeHex(hex);
    }
    this._fontTemplates = { th: GAME_FONT_TEMPLATES_HEX.th, stat, lead };
    return this._fontTemplates;
  }

  /**
   * 雙線性縮放灰階浮點陣列 (srcH x srcW -> dstH x dstW)
   */
  bilinearResizeGrid(src, srcW, srcH, dstW, dstH) {
    const dst = new Float32Array(dstW * dstH);
    const scaleX = srcW / dstW;
    const scaleY = srcH / dstH;
    for (let y = 0; y < dstH; y++) {
      const fy = (y + 0.5) * scaleY - 0.5;
      const y0 = Math.max(0, Math.min(srcH - 1, Math.floor(fy)));
      const y1 = Math.max(0, Math.min(srcH - 1, y0 + 1));
      const wy = Math.max(0, Math.min(1, fy - y0));
      const row0 = y0 * srcW;
      const row1 = y1 * srcW;
      const dstRow = y * dstW;
      for (let x = 0; x < dstW; x++) {
        const fx = (x + 0.5) * scaleX - 0.5;
        const x0 = Math.max(0, Math.min(srcW - 1, Math.floor(fx)));
        const x1 = Math.max(0, Math.min(srcW - 1, x0 + 1));
        const wx = Math.max(0, Math.min(1, fx - x0));
        const v00 = src[row0 + x0], v10 = src[row0 + x1];
        const v01 = src[row1 + x0], v11 = src[row1 + x1];
        const top = v00 + (v10 - v00) * wx;
        const bot = v01 + (v11 - v01) * wx;
        dst[dstRow + x] = top + (bot - top) * wy;
      }
    }
    return dst;
  }

  /**
   * 擷取白字灰底區域為浮點墨水圖 (0=白底, 1=純黑字墨水)，並自動清除水平/右側面板框線
   */
  extractRawInkGrid(img, sx, sy, sw, sh, isLeadership = false, contrastOffset = 0) {
    const scale = 3.5;
    const cx1 = Math.max(0, Math.floor(sx));
    const cy1 = Math.max(0, Math.floor(sy));
    const cx2 = Math.min(img.width, Math.ceil(sx + sw));
    const cy2 = Math.min(img.height, Math.ceil(sy + sh));
    const cw = Math.max(1, cx2 - cx1);
    const ch = Math.max(1, cy2 - cy1);
    const outW = Math.max(1, Math.round(cw * scale));
    const outH = Math.max(1, Math.round(ch * scale));

    const work = document.createElement('canvas');
    work.width = outW;
    work.height = outH;
    const wctx = work.getContext('2d');
    wctx.imageSmoothingEnabled = true;
    wctx.imageSmoothingQuality = 'high';
    wctx.drawImage(img, cx1, cy1, cw, ch, 0, 0, outW, outH);

    const d = wctx.getImageData(0, 0, outW, outH).data;
    const n = outW * outH;
    const lums = new Float32Array(n);
    const sampleStep = Math.max(1, Math.floor(n / 1500));
    const samples = [];
    for (let p = 0; p < n; p++) {
      const i = p * 4;
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      lums[p] = lum;
      if (p % sampleStep === 0) samples.push(lum);
    }
    samples.sort((a, b) => a - b);
    const pct = isLeadership ? 0.50 : 0.40;
    const bgLum = samples.length ? samples[Math.floor(samples.length * pct)] : 145;
    const low = (isLeadership ? Math.max(155, bgLum + 18) : (bgLum + 12)) + contrastOffset;
    const high = (isLeadership ? Math.max(215, low + 45) : Math.max(bgLum + 44, 196)) + contrastOffset;
    const span = Math.max(10, high - low);
    const maxSat = isLeadership ? 55 : 52;

    const ink = new Float32Array(n);
    for (let p = 0; p < n; p++) {
      const i = p * 4;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (sat <= maxSat) {
        const lum = lums[p];
        if (lum >= high) ink[p] = 1.0;
        else if (lum > low) ink[p] = (lum - low) / span;
      }
    }

    if (!isLeadership) {
      const edgeH = Math.max(3, Math.floor(outH * 0.18));
      const wipeRow = (y) => {
        const ro = y * outW;
        let x = 0;
        while (x < outW) {
          if (ink[ro + x] <= 0.25) { x++; continue; }
          let xe = x;
          while (xe < outW && ink[ro + xe] > 0.25) xe++;
          if ((xe - x) > outW * 0.16) {
            for (let k = x; k < xe; k++) ink[ro + k] = 0;
          }
          x = xe;
        }
      };
      for (let y = 0; y < edgeH; y++) wipeRow(y);
      for (let y = outH - edgeH; y < outH; y++) wipeRow(y);

      // 清除右側邊緣垂直面板框線
      const xStartR = Math.floor(outW * 0.90);
      for (let x = xStartR; x < outW; x++) {
        let cnt = 0;
        for (let y = 0; y < outH; y++) {
          if (ink[y * outW + x] > 0.25) cnt++;
        }
        if (cnt > outH * 0.50) {
          for (let y = 0; y < outH; y++) ink[y * outW + x] = 0;
        }
      }
    }
    return { ink, w: outW, h: outH };
  }

  /**
   * 4-連通元件分割（精準定位文字高度與各字元外框）
   */
  segmentCleanGlyphs(ink, W, H, isLeadership = false) {
    const thresh = isLeadership ? 0.35 : 0.30;
    const visited = new Uint8Array(W * H);
    const comps = [];
    const stackX = new Int32Array(W * H);
    const stackY = new Int32Array(W * H);

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const idx = y * W + x;
        if (ink[idx] > thresh && !visited[idx]) {
          visited[idx] = 1;
          let sp = 0;
          stackX[sp] = x; stackY[sp] = y; sp++;
          let x1 = x, x2 = x, y1 = y, y2 = y, area = 0;
          while (sp > 0) {
            sp--;
            const cx = stackX[sp], cy = stackY[sp];
            area++;
            if (cx < x1) x1 = cx;
            if (cx > x2) x2 = cx;
            if (cy < y1) y1 = cy;
            if (cy > y2) y2 = cy;
            if (cy > 0) {
              const ni = (cy - 1) * W + cx;
              if (ink[ni] > thresh && !visited[ni]) { visited[ni] = 1; stackX[sp] = cx; stackY[sp] = cy - 1; sp++; }
            }
            if (cy + 1 < H) {
              const ni = (cy + 1) * W + cx;
              if (ink[ni] > thresh && !visited[ni]) { visited[ni] = 1; stackX[sp] = cx; stackY[sp] = cy + 1; sp++; }
            }
            if (cx > 0) {
              const ni = cy * W + (cx - 1);
              if (ink[ni] > thresh && !visited[ni]) { visited[ni] = 1; stackX[sp] = cx - 1; stackY[sp] = cy; sp++; }
            }
            if (cx + 1 < W) {
              const ni = cy * W + (cx + 1);
              if (ink[ni] > thresh && !visited[ni]) { visited[ni] = 1; stackX[sp] = cx + 1; stackY[sp] = cy; sp++; }
            }
          }
          comps.push({ x1, y1, x2, y2, bw: x2 - x1 + 1, bh: y2 - y1 + 1, area });
        }
      }
    }

    const tall = comps.filter(c => c.bh >= H * 0.32 && c.bh <= H * 0.92 && c.bw <= H * 1.6 && c.area >= 16);
    if (!tall.length) return { glyphs: [], medH: 0, yTop: 0, yBot: 0 };

    const medianOf = (arr) => {
      const s = [...arr].sort((a, b) => a - b);
      const mid = Math.floor(s.length / 2);
      return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
    };

    const medH = medianOf(tall.map(c => c.bh));
    const medCy = medianOf(tall.map(c => (c.y1 + c.y2) / 2));
    const yTop = Math.round(medianOf(tall.map(c => c.y1)));
    const yBot = Math.round(medianOf(tall.map(c => c.y2)));

    const chars = [];
    for (const c of comps) {
      const cy = (c.y1 + c.y2) / 2;
      if (c.bh >= medH * 0.65 && c.bh <= medH * 1.30 && Math.abs(cy - medCy) <= medH * 0.35) {
        if (c.bw > medH * 1.5 && c.area / Math.max(1, c.bw * c.bh) > 0.65) continue;
        chars.push(c);
      }
    }
    if (!chars.length) return { glyphs: [], medH, yTop, yBot };
    chars.sort((a, b) => a.x1 - b.x1);
    while (chars.length >= 2 && (chars[chars.length - 1].x1 - chars[chars.length - 2].x2) > medH * 1.15) chars.pop();
    while (chars.length >= 2 && (chars[1].x1 - chars[0].x2) > medH * 1.15) chars.shift();
    return { glyphs: chars, medH, yTop, yBot };
  }

  /**
   * 遊戲原生字型極速辨識領導力 (12x16 歸一化字模 NCC 匹配，杜絕 5/2、7/1 誤認，耗時 < 2ms)
   */
  recognizeLeadershipGameFont(img, sx, sy, sw, sh) {
    try {
      const { ink, w: W, h: H } = this.extractRawInkGrid(img, sx, sy, sw, sh, true);
      const { glyphs, medH } = this.segmentCleanGlyphs(ink, W, H, true);
      if (!glyphs.length || medH < 6) return 0;

      const tmps = this.getGameFontTemplates().lead;
      let str = '';
      let minSc = 1.0;

      for (const g of glyphs) {
        const bw = g.x2 - g.x1 + 1;
        const bh = g.y2 - g.y1 + 1;
        const boxH = Math.max(bh, Math.round(medH));
        const boxW = Math.max(bw, Math.round(boxH * 0.78));
        const canvas = new Float32Array(boxW * boxH);
        const oy = Math.floor((boxH - bh) / 2);
        const ox = Math.floor((boxW - bw) / 2);
        for (let yy = 0; yy < bh; yy++) {
          const srcRow = (g.y1 + yy) * W + g.x1;
          const dstRow = (oy + yy) * boxW + ox;
          for (let xx = 0; xx < bw; xx++) canvas[dstRow + xx] = ink[srcRow + xx];
        }
        const vec = this.bilinearResizeGrid(canvas, boxW, boxH, 12, 16);
        let sum = 0;
        for (let i = 0; i < 192; i++) sum += vec[i];
        const mean = sum / 192;
        let sq = 0;
        for (let i = 0; i < 192; i++) {
          vec[i] -= mean;
          sq += vec[i] * vec[i];
        }
        const inv = 1.0 / (Math.sqrt(sq) + 1e-6);
        for (let i = 0; i < 192; i++) vec[i] *= inv;

        let bestCh = '';
        let bestSc = -1;
        for (const [ch, t] of Object.entries(tmps)) {
          let dot = 0;
          for (let i = 0; i < 192; i++) dot += vec[i] * t.norm[i];
          if (dot > bestSc) {
            bestSc = dot;
            bestCh = ch;
          }
        }
        str += bestCh;
        if (bestSc < minSc) minSc = bestSc;
      }

      if (str.includes('/')) {
        const parts = str.split('/');
        if (parts.length === 2 && /^\d{4}$/.test(parts[0]) && /^\d{4}$/.test(parts[1])) {
          const a = parseInt(parts[0], 10);
          const b = parseInt(parts[1], 10);
          if (a === b && a >= 1000 && a <= 9999 && minSc >= 0.62) return a;
          if (a < b && a >= 1000 && a <= 9999 && a >= b * 0.4 && minSc >= 0.72) return a;
        }
      }
      return 0;
    } catch (e) {
      console.warn('[GameFont Lead fallback]', e);
      return 0;
    }
  }

  /**
   * 遊戲原生字型 7 狀態文法 Viterbi DP 辨識單格四圍屬性（完美處理黏連 4M/2M/5M、極小點號、弱對比追擊，耗時 < 3ms）
   */
  recognizeStatGameFont(img, sx, sy, sw, sh, contrastOffset = 0) {
    const empty = { value: 0, certain: false, hasUnit: false, confidence: 0 };
    try {
      const { ink, w: W, h: H } = this.extractRawInkGrid(img, sx, sy, sw, sh, false, contrastOffset);
      const { glyphs, yTop, yBot } = this.segmentCleanGlyphs(ink, W, H, false);
      if (!glyphs.length || yBot <= yTop + 4) return empty;

      const textH = yBot - yTop + 1;
      const xMinOk = Math.max(0, glyphs[0].x1 - Math.floor(textH * 1.4));
      const xMaxOk = Math.min(W, glyphs[glyphs.length - 1].x2 + Math.floor(textH * 0.6));
      let x0 = -1, x1 = -1;
      for (let x = xMinOk; x < xMaxOk; x++) {
        let colMax = 0;
        for (let y = yTop; y <= yBot; y++) {
          const v = ink[y * W + x];
          if (v > colMax) colMax = v;
        }
        if (colMax > 0.18) {
          if (x0 === -1) x0 = x;
          x1 = x + 1;
        }
      }
      if (x0 === -1 || x1 <= x0 + 2) return empty;

      const subW = x1 - x0;
      const sub = new Float32Array(subW * textH);
      const nz = [];
      for (let y = 0; y < textH; y++) {
        const srcRow = (yTop + y) * W + x0;
        const dstRow = y * subW;
        for (let x = 0; x < subW; x++) {
          const v = ink[srcRow + x];
          sub[dstRow + x] = v;
          if (v > 0.10) nz.push(v);
        }
      }
      if (nz.length > 0) {
        nz.sort((a, b) => a - b);
        const pk = nz[Math.floor(nz.length * 0.92)];
        if (pk > 0.15) {
          for (let i = 0; i < sub.length; i++) sub[i] = Math.min(1.0, sub[i] / pk);
        }
      }

      const { th: TH, stat: tmps } = this.getGameFontTemplates();
      const nw = Math.max(4, Math.round(subW * (TH / textH)));
      const resized = this.bilinearResizeGrid(sub, subW, textH, nw, TH);
      const padX = 2;
      const SW = nw + padX * 2;
      const s = new Float32Array(SW * TH);
      for (let y = 0; y < TH; y++) {
        for (let x = 0; x < nw; x++) s[y * SW + (x + padX)] = resized[y * nw + x];
      }

      const colInk = new Float32Array(SW);
      const prefInk = new Float32Array(SW + 1);
      for (let x = 0; x < SW; x++) {
        let sum = 0;
        for (let y = 0; y < TH; y++) sum += s[y * SW + x];
        colInk[x] = sum;
        prefInk[x + 1] = prefInk[x] + sum;
      }

      const NEG_INF = -1e9;
      const nccTable = {};
      for (const [ch, t] of Object.entries(tmps)) {
        const tw = t.w;
        const arrSc = new Float32Array(SW + 1);
        arrSc.fill(NEG_INF);
        const len = tw * TH;
        const patch = new Float32Array(len);
        for (let x = 0; x <= SW - tw; x++) {
          let pMass = 0;
          for (let y = 0; y < TH; y++) {
            const sRow = y * SW + x;
            const pRow = y * tw;
            for (let dx = 0; dx < tw; dx++) {
              const v = s[sRow + dx];
              patch[pRow + dx] = v;
              pMass += v;
            }
          }
          if (pMass < (ch === '.' ? 1.0 : 5.5)) continue;
          if (ch === '.' && pMass > t.mass * 2.5) continue;
          const pMean = pMass / len;
          let sq = 0, dot = 0, absDiff = 0;
          for (let i = 0; i < len; i++) {
            const pm = patch[i] - pMean;
            sq += pm * pm;
            dot += pm * t.norm[i];
            absDiff += Math.abs(patch[i] - t.raw[i]);
          }
          const pNorm = Math.sqrt(sq);
          if (pNorm < 1e-4) continue;
          const ncc = dot / pNorm;
          const l1 = 1.0 - absDiff / len;
          arrSc[x] = 0.80 * ncc + 0.20 * l1;
        }
        nccTable[ch] = arrSc;
      }

      // 9 狀態文法自動機：支援 XXXM / XX.XM / XXM / X.XM / X.XXM（如 9.71M、9.37M）
      const transitions = [
        ['1','2','3','4','5','6','7','8','9'].map(c => [c, 1]),
        [...'0123456789'.split('').map(c => [c, 2]), ['.', 4], ['M', 8]],
        [...'0123456789'.split('').map(c => [c, 3]), ['.', 6], ['M', 8]],
        [['M', 8]],
        '0123456789'.split('').map(c => [c, 5]),
        [...'0123456789'.split('').map(c => [c, 7]), ['M', 8]],
        '0123456789'.split('').map(c => [c, 7]),
        [['M', 8]],
        []
      ];

      const numStates = 9;
      const dpScore = new Float32Array((SW + 1) * numStates);
      dpScore.fill(NEG_INF);
      const dpPrevX = new Int16Array((SW + 1) * numStates);
      dpPrevX.fill(-1);
      const dpPrevSt = new Int8Array((SW + 1) * numStates);
      dpPrevSt.fill(-1);
      const dpCh = new Array((SW + 1) * numStates).fill('');
      const dpChSc = new Float32Array((SW + 1) * numStates);

      dpScore[0] = 0;

      for (let x = 0; x < SW; x++) {
        for (let st = 0; st < numStates; st++) {
          const curIdx = x * numStates + st;
          const baseSc = dpScore[curIdx];
          if (baseSc <= NEG_INF / 2) continue;

          // 1px 空白步進（重罰未解釋之墨水，不罰純白空隙）
          const gapSc = baseSc - colInk[x] * 0.85;
          const nextGapIdx = (x + 1) * numStates + st;
          if (gapSc > dpScore[nextGapIdx]) {
            dpScore[nextGapIdx] = gapSc;
            dpPrevX[nextGapIdx] = x;
            dpPrevSt[nextGapIdx] = st;
            dpCh[nextGapIdx] = '';
            dpChSc[nextGapIdx] = 1.0;
          }

          // 依文法轉移擺放字模
          const trans = transitions[st];
          for (let ti = 0; ti < trans.length; ti++) {
            const ch = trans[ti][0];
            const nst = trans[ti][1];
            const t = tmps[ch];
            if (!t) continue;
            const tw = t.w;
            if (x + tw > SW) continue;
            const sc = nccTable[ch][x];
            if (sc < (ch === '.' ? 0.48 : 0.40)) continue;

            const winInk = prefInk[x + tw] - prefInk[x];
            const stepGain = winInk * (sc - 0.35) + (sc - 0.55) * 3.0;
            const nx = x + tw;
            const nIdx = nx * numStates + nst;
            if (baseSc + stepGain > dpScore[nIdx]) {
              dpScore[nIdx] = baseSc + stepGain;
              dpPrevX[nIdx] = x;
              dpPrevSt[nIdx] = st;
              dpCh[nIdx] = ch;
              dpChSc[nIdx] = sc;
            }
            // 寬字元 (tw >= 7) 允許 1px 黏連微重疊（解決 4M / 2M / 5M 黏連）
            if (tw >= 7 && nx - 1 > x) {
              const ovSc = baseSc + stepGain - colInk[nx - 1] * 0.35 - 0.15;
              const ovIdx = (nx - 1) * numStates + nst;
              if (ovSc > dpScore[ovIdx]) {
                dpScore[ovIdx] = ovSc;
                dpPrevX[ovIdx] = x;
                dpPrevSt[ovIdx] = st;
                dpCh[ovIdx] = ch;
                dpChSc[ovIdx] = sc;
              }
            }
          }
        }
      }

      const endIdx = SW * numStates + 8;
      if (dpScore[endIdx] <= NEG_INF / 2) return empty;

      const seq = [];
      let cx = SW, cst = 8;
      while (cx > 0) {
        const idx = cx * numStates + cst;
        const ch = dpCh[idx];
        if (ch) seq.push({ ch, sc: dpChSc[idx] });
        const px = dpPrevX[idx];
        const pst = dpPrevSt[idx];
        if (px < 0) break;
        cx = px;
        cst = pst;
      }
      seq.reverse();
      const txt = seq.map(o => o.ch).join('');
      const nonDot = seq.filter(o => o.ch !== '.');
      if (!nonDot.length) return empty;
      let minSc = 1.0;
      let minCh = '';
      for (const o of nonDot) {
        if (o.sc < minSc) {
          minSc = o.sc;
          minCh = o.ch;
        }
      }
      const avgSc = nonDot.reduce((a, b) => a + b.sc, 0) / nonDot.length;
      const lowChars = nonDot.filter(o => o.sc < 0.60);
      const otherChars = nonDot.filter(o => o.sc >= 0.60);
      const otherAvg = otherChars.length ? (otherChars.reduce((a, b) => a + b.sc, 0) / otherChars.length) : 0;

      const m = txt.match(/^(\d{1,3}(?:\.\d{1,2})?)M$/);
      const isStrongMatch = minSc >= 0.58 && avgSc >= 0.72;
      const isTouchingEdgeMatch = lowChars.length === 1 && minSc >= 0.40 && otherChars.length >= 2 && otherAvg >= 0.78 && avgSc >= 0.70;
      if (m && (isStrongMatch || isTouchingEdgeMatch)) {
        const v = parseFloat(m[1]);
        if (v >= 1.0 && v <= 999.0) {
          return {
            value: Math.round(v * 1000),
            certain: true,
            hasUnit: true,
            confidence: Math.round(avgSc * 100),
            minSc,
            minCh
          };
        }
      }
      return empty;
    } catch (e) {
      console.warn('[GameFont Stat fallback]', e);
      return empty;
    }
  }

  setGeminiKey(key) {
    this.geminiApiKey = (key || '').trim();
    try {
      if (this.geminiApiKey) {
        localStorage.setItem('guild_gemini_key', this.geminiApiKey);
      } else {
        localStorage.removeItem('guild_gemini_key');
      }
    } catch (e) {}
  }

  /**
   * 前端極速圖片壓縮器：限制長邊最大 1280px，體積縮小 90%，傳輸速度提升 5~10 倍
   */
  compressForSpeed(base64Image, maxDimension = 1280, quality = 0.88) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w <= maxDimension && h <= maxDimension) {
          resolve(base64Image);
          return;
        }
        if (w > h) {
          h = Math.round((h * maxDimension) / w);
          w = maxDimension;
        } else {
          w = Math.round((w * maxDimension) / h);
          h = maxDimension;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(base64Image);
      img.src = base64Image;
    });
  }

  /**
   * 辨識總入口
   * @param {string} base64Image - 圖片 Base64 或 Blob URL
   * @param {Function} progressCallback - 進度回調 (percent, statusText)
   */
  async recognize(base64Image, progressCallback = () => {}, fileName = '') {
    progressCallback(8, '⚡ 極速優化圖像大小中...');
    base64Image = await this.compressForSpeed(base64Image);

    // 取得圖片長寬與比例
    const imgInfo = await this.getImageDimensions(base64Image);

    // 判定是否為《最強蝸牛》手遊截圖：
    // 1. 直立式截圖 (ratio < 0.90，如全螢幕上陣截圖)
    // 2. 橫條式底欄截圖 (ratio > 1.2 且 height < 500，如局部截取底盤數值)
    const isSnailGameScreen = imgInfo.ratio < 0.90 || (imgInfo.ratio > 1.2 && imgInfo.height < 500);

    // 1. 若有配置 Gemini API Key，調用高精度 AI 多模態辨識 (含雙重呼叫重試)
    if (this.geminiApiKey) {
      for (let run = 1; run <= 2; run++) {
        try {
          progressCallback(30, run === 1 ? '🤖 Gemini AI 視覺辨識中，請稍候...' : '🔄 AI 重新解析中，請稍候...');
          const aiResult = await this.recognizeWithGemini(base64Image, isSnailGameScreen, progressCallback);
          if (aiResult && aiResult.length > 0) {
            const isValid = aiResult.some(m => (m.hp > 0 || m.atk > 0) && m.leadership > 0);
            if (isValid) {
              progressCallback(100, `✅ Gemini AI 辨識完成！抓取到 ${aiResult.length} 筆會員資料`);
              return { success: true, mode: 'AI_VISION', members: aiResult, fileName };
            } else {
              console.warn(`[Gemini] 第 ${run} 次辨識數值不完整，準備重試`);
            }
          }
        } catch (err) {
          const errMsg = err.message || String(err);
          console.warn(`[Gemini] 第 ${run} 次嘗試異常:`, errMsg);
          if (run === 1) {
            await new Promise(r => setTimeout(r, 1200));
          }
        }
      }
      progressCallback(35, '啟動備用辨識引擎...');
    }

    // 2. 若在本地伺服器環境 (非 file:// 且非 github.io)，嘗試調用本機 Python RapidOCR 神經網路引擎
    const isStaticHost = window.location.protocol === 'file:' || window.location.hostname.includes('github.io');
    if (!isStaticHost) {
      try {
        progressCallback(25, '傳送至本機 RapidOCR 神經網路引擎動態解析中...');
        const serverResp = await fetch('/api/ocr-recognize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image_base64: base64Image, is_snail_game: isSnailGameScreen, fileName })
        });
        if (serverResp.ok) {
          const json = await serverResp.json();
          if (json.status === 'ok' && json.members && json.members.length > 0) {
            progressCallback(100, `辨識成功！抓取到 ${json.members.length} 筆資料`);
            return {
              success: true,
              mode: 'SERVER_OCR',
              members: json.members,
              imageUrl: json.imageUrl,
              fileName: json.fileName || fileName
            };
          } else {
            throw new Error(json.error || '未能在截圖中偵測到有效數值');
          }
        } else {
          const errJson = await serverResp.json().catch(() => ({}));
          throw new Error(errJson.error || `本機伺服器辨識異常 (HTTP ${serverResp.status})`);
        }
      } catch (e) {
        console.warn('後端 RapidOCR 伺服器不可用，自動切換至前端智慧 OCR 引擎...', e);
      }
    }

    // 3. 純前端智慧 OCR 引擎 (動態幾何定位 + 自適應對比強化 + Tesseract.js v5)
    progressCallback(30, '啟動前端智慧視覺定位與 OCR 引擎...');
    try {
      const frontendRes = await this.recognizeBattleScreenFrontend(base64Image, imgInfo, progressCallback);
      if (frontendRes && frontendRes.success && frontendRes.members && frontendRes.members.length > 0) {
        progressCallback(100, `前端辨識完成！提取到 ${frontendRes.members.length} 筆資料`);
        return {
          success: true,
          mode: 'FRONTEND_OCR',
          members: frontendRes.members,
          imageUrl: base64Image,
          fileName: fileName || '上傳截圖'
        };
      }
    } catch (fe) {
      console.error('前端 OCR 解析失敗:', fe);
    }

    throw new Error('辨識失敗: 未能從截圖中解析出有效數值。請確認截圖為遊戲兵種演練介面，或設定 Gemini 金鑰 / 啟動本機 start.bat。');
  }

  /**
   * 載入圖片為 HTMLImageElement
   */
  loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (e) => reject(e);
      img.src = src;
    });
  }

  /**
   * 取得圖片長寬與比例
   */
  async getImageDimensions(base64Image) {
    try {
      const img = await this.loadImage(base64Image);
      return { width: img.width, height: img.height, ratio: img.width / img.height };
    } catch (e) {
      return { width: 0, height: 0, ratio: 1 };
    }
  }

  /**
   * 取得並快取 Tesseract.js v5 Worker（正確支援白名單與 PSM 模式）
   */
  async getTesseractWorker(lang = 'eng') {
    if (typeof Tesseract === 'undefined') {
      throw new Error('Tesseract.js 尚未載入');
    }
    if (this._workers[lang]) {
      return this._workers[lang];
    }
    if (this._workerPromises[lang]) {
      return await this._workerPromises[lang];
    }
    this._workerPromises[lang] = (async () => {
      const worker = await Tesseract.createWorker(lang);
      this._workers[lang] = worker;
      return worker;
    })();
    try {
      return await this._workerPromises[lang];
    } catch (err) {
      delete this._workerPromises[lang];
      throw err;
    }
  }

  /**
   * 調用 Tesseract（優先使用 v5 Worker + setParameters，確保白名單與單行模式生效）
   */
  async runTesseract(imageSource, lang = 'eng', params = {}) {
    if (typeof Tesseract === 'undefined') {
      throw new Error('Tesseract.js 尚未載入');
    }
    try {
      const worker = await this.getTesseractWorker(lang);
      await worker.setParameters({
        tessedit_char_whitelist: params.tessedit_char_whitelist || '',
        tessedit_pageseg_mode: params.tessedit_pageseg_mode || '6'
      });
      return await worker.recognize(imageSource);
    } catch (err) {
      console.warn('[Tesseract Worker fallback]', err);
      return await Tesseract.recognize(imageSource, lang);
    }
  }

  /**
   * 偵測遊戲主畫面水平有效邊界（排除左右黑邊）
   */
  detectFrameBounds(data, w, h) {
    let left = 0;
    let right = w - 1;
    const stepY = Math.max(1, Math.floor(h / 40));

    const colMean = (x) => {
      let sum = 0, cnt = 0;
      for (let y = 0; y < h; y += stepY) {
        const idx = (y * w + x) * 4;
        sum += (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        cnt++;
      }
      return cnt ? sum / cnt : 0;
    };

    while (left < w * 0.2 && colMean(left) < 25) left++;
    while (right > w * 0.8 && colMean(right) < 25) right--;

    const frameW = Math.max(10, right - left + 1);
    return { frameX: left, frameW };
  }

  /**
   * 透過領導力三色進度條（淺藍 + 淺黃 + 淺粉紅）像素特徵精準定位 barY
   * 實測覆蓋所有手機比例、裁切截圖與底欄截圖，誤差 < 2px，耗時 < 5ms
   */
  detectLeadershipBarY(data, w, h, frameX, frameW) {
    const isBottomBar = (w / h) > 1.2;
    const yStart = Math.floor(h * (isBottomBar ? 0.35 : 0.45));
    const yEnd = Math.floor(h * 0.995);

    const xc1 = Math.max(0, Math.floor(frameX + frameW * 0.13));
    const xc2 = Math.min(w, Math.floor(frameX + frameW * 0.29));
    const xy1 = Math.max(0, Math.floor(frameX + frameW * 0.33));
    const xy2 = Math.min(w, Math.floor(frameX + frameW * 0.49));
    const xp1 = Math.max(0, Math.floor(frameX + frameW * 0.54));
    const xp2 = Math.min(w, Math.floor(frameX + frameW * 0.63));

    const scores = new Float32Array(h);
    let bestScore = 0;

    for (let y = yStart; y < yEnd; y++) {
      let cHit = 0, cTot = Math.max(1, xc2 - xc1);
      for (let x = xc1; x < xc2; x++) {
        const i = (y * w + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        if (b - r > 12 && g > 160 && b > 170) cHit++;
      }
      const cFrac = cHit / cTot;
      if (cFrac < 0.35) continue;

      let yHit = 0, yTot = Math.max(1, xy2 - xy1);
      for (let x = xy1; x < xy2; x++) {
        const i = (y * w + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        if (r - b > 18 && r > 170 && g > 155) yHit++;
      }
      const yFrac = yHit / yTot;
      if (yFrac < 0.35) continue;

      let pHit = 0, pTot = Math.max(1, xp2 - xp1);
      for (let x = xp1; x < xp2; x++) {
        const i = (y * w + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        if (r - g > 14 && r > 165) pHit++;
      }
      const pFrac = pHit / pTot;

      const s = Math.min(cFrac, yFrac, pFrac);
      scores[y] = s;
      if (s > bestScore) bestScore = s;
    }

    if (bestScore < 0.42) {
      return null;
    }

    const ys = [];
    for (let y = yStart; y < yEnd; y++) {
      if (scores[y] >= bestScore * 0.5) ys.push(y);
    }
    if (!ys.length) return null;
    const medianY = ys[Math.floor(ys.length / 2)];
    return { barY: medianY, score: bestScore };
  }

  /**
   * 動態精準偵測四圍屬性白字列 Y 座標（同時完美支援 1 顆圓鈕版 dy≈0.148*fw 與 2 顆圓鈕版 dy≈0.161*fw 及各種手機/平板比例）
   */
  detectStatRowY(data, w, h, frameX, frameW, barY) {
    const y1 = Math.max(0, Math.floor(barY - frameW * 0.185));
    const y2 = Math.min(h, Math.ceil(barY - frameW * 0.125));
    const spanY = y2 - y1;
    if (spanY <= 10) return barY - 0.161 * frameW;

    const slotsX = [[0.195, 0.295], [0.395, 0.495], [0.580, 0.680], [0.760, 0.855]];
    const rowScores = new Float32Array(spanY);

    for (const [rx1, rx2] of slotsX) {
      const x1 = Math.max(0, Math.floor(frameX + frameW * rx1));
      const x2 = Math.min(w, Math.ceil(frameX + frameW * rx2));
      const sw = x2 - x1;
      if (sw <= 4) continue;

      const lums = [];
      for (let y = y1; y < y2; y += 2) {
        for (let x = x1; x < x2; x += 2) {
          const i = (y * w + x) * 4;
          lums.push(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
        }
      }
      lums.sort((a, b) => a - b);
      const bg = lums.length ? lums[Math.floor(lums.length * 0.40)] : 145;
      const lumThresh = bg + 28;

      for (let y = y1; y < y2; y++) {
        let cnt = 0;
        const rowOff = y * w;
        for (let x = x1; x < x2; x++) {
          const i = (rowOff + x) * 4;
          const r = data[i], g = data[i + 1], b = data[i + 2];
          const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
          const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
          if ((mx - mn) < 48 && (0.299 * r + 0.587 * g + 0.114 * b) > lumThresh) {
            cnt++;
          }
        }
        // 排除實心水平框線（佔滿超過 55% 欄位寬度）
        if (cnt <= sw * 0.55) {
          rowScores[y - y1] += Math.min(cnt, sw * 0.35);
        }
      }
    }

    const win = Math.max(5, Math.round(frameW * 0.024));
    if (win >= spanY) return barY - 0.161 * frameW;

    let bestSum = 0;
    let bestI = -1;
    let curSum = 0;
    for (let i = 0; i < spanY; i++) {
      curSum += rowScores[i];
      if (i >= win) curSum -= rowScores[i - win];
      if (i >= win - 1 && curSum > bestSum) {
        bestSum = curSum;
        bestI = i - win + 1;
      }
    }
    if (bestI < 0 || bestSum < 15) return barY - 0.161 * frameW;
    return y1 + bestI + win / 2.0;
  }

  /**
   * 裁切並進行「自適應柔和反相灰階增強」（支援水平拉伸還原窄體遊戲字型、去除邊框雜訊、保留抗鋸齒）
   */
  enhanceWhiteOnPanelCrop(img, sx, sy, sw, sh, options = {}) {
    const scaleX = options.scaleX || options.scale || 3.5;
    const scaleY = options.scaleY || options.scale || 3.5;
    const pad = options.pad || 20;
    const isLeadership = Boolean(options.isLeadership);
    const contrastOffset = options.contrastOffset || 0;

    const cx1 = Math.max(0, Math.floor(sx));
    const cy1 = Math.max(0, Math.floor(sy));
    const cx2 = Math.min(img.width, Math.ceil(sx + sw));
    const cy2 = Math.min(img.height, Math.ceil(sy + sh));
    const cw = Math.max(1, cx2 - cx1);
    const ch = Math.max(1, cy2 - cy1);

    const outW = Math.max(1, Math.round(cw * scaleX));
    const outH = Math.max(1, Math.round(ch * scaleY));

    const work = document.createElement('canvas');
    work.width = outW;
    work.height = outH;
    const wctx = work.getContext('2d');
    wctx.imageSmoothingEnabled = true;
    wctx.imageSmoothingQuality = 'high';
    wctx.drawImage(img, cx1, cy1, cw, ch, 0, 0, outW, outH);

    const imgData = wctx.getImageData(0, 0, outW, outH);
    const d = imgData.data;
    const n = outW * outH;
    const lums = new Float32Array(n);

    // 計算亮度分佈 (取樣求背景中位數)
    const sampleStep = Math.max(1, Math.floor(n / 1200));
    const sampleLums = [];
    for (let p = 0; p < n; p++) {
      const i = p * 4;
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      lums[p] = lum;
      if (p % sampleStep === 0) sampleLums.push(lum);
    }
    sampleLums.sort((a, b) => a - b);
    const bgLum = sampleLums.length ? sampleLums[Math.floor(sampleLums.length * 0.5)] : 145;

    // 柔和線性映射到白底黑字（[low, high] -> [255, 0]）
    const low = (isLeadership ? Math.max(155, bgLum + 18) : (bgLum + 14)) + contrastOffset;
    const high = (isLeadership ? Math.max(215, low + 45) : Math.max(bgLum + 52, 202)) + contrastOffset;
    const span = Math.max(10, high - low);
    const maxSat = isLeadership ? 55 : 52;

    const gray = new Uint8Array(n);
    for (let p = 0; p < n; p++) {
      const i = p * 4;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      let v = 255;
      if (sat <= maxSat) {
        const lum = lums[p];
        if (lum >= high) {
          v = 0;
        } else if (lum > low) {
          v = Math.round(((high - lum) / span) * 255);
        }
      }
      gray[p] = v;
    }

    // 清除四圍屬性欄頂部/底部邊緣的水平面板框線（如右下角白色折角線，防止干擾追擊數值）
    if (!isLeadership) {
      const edgeH = Math.max(3, Math.floor(outH * 0.16));
      const wipeEdgeRow = (y) => {
        const rowOff = y * outW;
        let x = 0;
        while (x < outW) {
          if (gray[rowOff + x] >= 180) {
            x++;
            continue;
          }
          let xe = x;
          while (xe < outW && gray[rowOff + xe] < 180) xe++;
          if ((xe - x) > outW * 0.16) {
            for (let k = x; k < xe; k++) gray[rowOff + k] = 255;
          }
          x = xe;
        }
      };
      for (let y = 0; y < edgeH; y++) wipeEdgeRow(y);
      for (let y = outH - edgeH; y < outH; y++) wipeEdgeRow(y);
    }

    for (let p = 0; p < n; p++) {
      const i = p * 4;
      const v = gray[p];
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 255;
    }
    wctx.putImageData(imgData, 0, 0);

    // 加上純白邊距供 Tesseract LSTM 穩定判斷字元邊界
    const finalCanvas = document.createElement('canvas');
    finalCanvas.width = outW + pad * 2;
    finalCanvas.height = outH + pad * 2;
    const fctx = finalCanvas.getContext('2d');
    fctx.fillStyle = '#ffffff';
    fctx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);
    fctx.drawImage(work, pad, pad);

    return finalCanvas.toDataURL('image/png');
  }

  /**
   * 智慧分離玩家標註暱稱（支援純黑大字、純白大字、白字黑框、底色高亮白字、手寫體與彩色大字）
   * 內建實心色塊排除（自動剔除白色戰力氣泡與螢光底條）與最佳字高歸一化，大幅提升繁體中文辨識率
   */
  extractNicknameCanvas(img, fullData, frameX, frameW, statY) {
    const w = img.width;
    const h = img.height;

    // 偵測實心非文字色塊（如白色戰力雲朵氣泡、紅/藍高亮底條）
    const isSolidBlob = (mask, cw, yStart, yEnd, xStart, xEnd, totalPixels) => {
      const bh = yEnd - yStart;
      const bw = xEnd - xStart + 1;
      const threshRun = Math.max(24, Math.floor(bh * 1.40));
      let longRunRows = 0;

      for (let y = yStart; y < yEnd; y++) {
        const rowOff = y * cw;
        let run = 0;
        let bestRun = 0;
        for (let x = xStart; x <= xEnd; x++) {
          if (mask[rowOff + x]) {
            run++;
            if (run > bestRun) bestRun = run;
          } else {
            run = 0;
          }
        }
        if (bestRun >= threshRun) longRunRows++;
      }
      if ((longRunRows / Math.max(1, bh)) >= 0.16) return true;

      // 檢查實心核心像素比例（依字高動態縮放核心半徑，避免誤殺粗體大字如 Wugaotiger / 伴水）
      if (bh >= 24 && bw >= 24 && totalPixels > 0) {
        let solidHits = 0;
        const r = Math.max(5, Math.round(bh * 0.14));
        const step = Math.max(2, Math.floor(r / 2));
        for (let y = yStart + r; y < yEnd - r; y += step) {
          for (let x = xStart + r; x <= xEnd - r; x += step) {
            if (!mask[y * cw + x]) continue;
            let allOn = true;
            for (let dy = -r; dy <= r && allOn; dy += step) {
              const ro = (y + dy) * cw;
              for (let dx = -r; dx <= r; dx += step) {
                if (!mask[ro + x + dx]) {
                  allOn = false;
                  break;
                }
              }
            }
            if (allOn) solidHits++;
          }
        }
        const solidRatio = (solidHits * step * step) / totalPixels;
        if (solidRatio >= 0.32) return true;
      }
      return false;
    };

    const searchRegion = (rx1, ry1, rx2, ry2, zoneName, zoneBoost = 1.0) => {
      const x1 = Math.max(0, Math.floor(rx1));
      const y1 = Math.max(0, Math.floor(ry1));
      const x2 = Math.min(w, Math.floor(rx2));
      const y2 = Math.min(h, Math.floor(ry2));
      const cw = x2 - x1;
      const ch = y2 - y1;
      if (cw < 30 || ch < 20) return [];

      const size = cw * ch;
      const mBlack = new Uint8Array(size);
      const mWhite = new Uint8Array(size);
      const mVivid = new Uint8Array(size);

      for (let y = 0; y < ch; y++) {
        const srcRow = (y1 + y) * w;
        const dstRow = y * cw;
        for (let x = 0; x < cw; x++) {
          const i = (srcRow + (x1 + x)) * 4;
          const r = fullData[i], g = fullData[i + 1], b = fullData[i + 2];
          const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
          const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
          const sat = mx - mn;

          if (mx < 42) mBlack[dstRow + x] = 1;
          if (mn > 224 && sat < 28) mWhite[dstRow + x] = 1;
          if (sat > 130 && mx > 180) mVivid[dstRow + x] = 1;
        }
      }

      const minBandH = Math.max(14, Math.floor(frameW * 0.028));
      const maxBandH = Math.floor(frameW * 0.42);
      const minRowCnt = Math.max(6, Math.floor(cw * 0.012));

      const findTopBands = (mask, label, boost, maxFill) => {
        const active = new Uint8Array(ch);
        for (let y = 0; y < ch; y++) {
          let cnt = 0;
          const rowOff = y * cw;
          for (let x = 0; x < cw; x++) cnt += mask[rowOff + x];
          if (cnt >= minRowCnt && (cnt / cw) < maxFill) {
            active[y] = 1;
          }
        }

        // 垂直膨脹 4px 以連接繁體中文上下部件
        const dil = new Uint8Array(ch);
        for (let y = 0; y < ch; y++) {
          const a = Math.max(0, y - 4);
          const b = Math.min(ch - 1, y + 4);
          for (let k = a; k <= b; k++) {
            if (active[k]) {
              dil[y] = 1;
              break;
            }
          }
        }

        const bands = [];
        let y = 0;
        while (y < ch) {
          if (!dil[y]) {
            y++;
            continue;
          }
          let yEnd = y;
          while (yEnd < ch && dil[yEnd]) yEnd++;
          const bh = yEnd - y;

          if (bh >= minBandH && bh <= maxBandH) {
            let cx1 = cw, cx2 = -1, pixels = 0;
            for (let x = 0; x < cw; x++) {
              let colCnt = 0;
              for (let yy = y; yy < yEnd; yy++) {
                colCnt += mask[yy * cw + x];
              }
              if (colCnt >= 2) {
                if (x < cx1) cx1 = x;
                if (x > cx2) cx2 = x;
                pixels += colCnt;
              }
            }
            if (cx2 > cx1) {
              const bw = cx2 - cx1 + 1;
              if (bw >= minBandH) {
                const density = pixels / (bh * bw);
                if (density >= 0.03 && density <= 0.58) {
                  if (!isSolidBlob(mask, cw, y, yEnd, cx1, cx2, pixels)) {
                    const score = pixels * Math.sqrt(bh) * boost * zoneBoost;
                    bands.push({
                      label,
                      zone: zoneName,
                      score,
                      rx1: x1 + cx1,
                      ry1: y1 + y,
                      rx2: x1 + cx2,
                      ry2: y1 + yEnd,
                      bh,
                      bw,
                      density
                    });
                  }
                }
              }
            }
          }
          y = yEnd;
        }
        bands.sort((a, b) => b.score - a.score);
        return bands.slice(0, 2);
      };

      // 偵測「實心圓角底色貼紙框」（白底黑字、青底紫字、紅底黃字、綠底紅字等 LINE/IG/相簿文字框）
      // 分開掃描「彩色實心框」與「白底黑字框」，避免兵種圖示黑邊黏連彩色貼紙框
      const findStickerBoxes = () => {
        const boxes = [];
        const sx1 = Math.max(0, Math.floor(frameX + frameW * 0.035));
        const sx2 = Math.min(w, Math.floor(frameX + frameW * 0.965));
        const scw = sx2 - sx1;
        if (scw < 40) return boxes;
        const ssize = scw * ch;
        const mVividBox = new Uint8Array(ssize);
        const mWhiteBox = new Uint8Array(ssize);
        for (let y = 0; y < ch; y++) {
          const srcRow = (y1 + y) * w;
          const dstRow = y * scw;
          for (let x = 0; x < scw; x++) {
            const fi = (srcRow + (sx1 + x)) * 4;
            const r = fullData[fi], g = fullData[fi + 1], b = fullData[fi + 2];
            const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
            const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
            const sat = mx - mn;
            if (sat > 55 && mx > 110) mVividBox[dstRow + x] = 1;
            if ((mn > 220 && sat < 30) || mx < 50) mWhiteBox[dstRow + x] = 1;
          }
        }
        const minBoxW = Math.max(40, Math.floor(frameW * 0.18));
        const scanMask = (mBox, expectWhite) => {
          const active = new Uint8Array(ch);
          for (let y = 0; y < ch; y++) {
            const ro = y * scw;
            let run = 0, bestRun = 0, gap = 0;
            for (let x = 0; x < scw; x++) {
              if (mBox[ro + x]) {
                run += gap + 1;
                gap = 0;
                if (run > bestRun) bestRun = run;
              } else {
                gap++;
                if (gap > 2) {
                  run = 0;
                  gap = 0;
                }
              }
            }
            if (bestRun >= minBoxW) active[y] = 1;
          }
          let y = 0;
          while (y < ch) {
            if (!active[y]) { y++; continue; }
            let yEnd = y;
            while (yEnd < ch && active[yEnd]) yEnd++;
            const bh = yEnd - y;
            if (bh >= Math.max(20, Math.floor(frameW * 0.045)) && bh <= Math.floor(frameW * 0.28)) {
              let bx1 = scw, bx2 = -1;
              for (let x = 0; x < scw; x++) {
                let c = 0;
                for (let yy = y; yy < yEnd; yy++) c += mBox[yy * scw + x];
                if (c >= bh * 0.55) {
                  if (x < bx1) bx1 = x;
                  if (x > bx2) bx2 = x;
                }
              }
              const bw = bx2 - bx1 + 1;
              if (bw >= minBoxW && bw <= frameW * 0.92) {
                const absCy = y1 + (y + yEnd) / 2;
                const absCx = sx1 + (bx1 + bx2) / 2;
                const isPowerCloud = statY && absCy < statY - frameW * 1.15 && absCx < frameX + frameW * 0.56;
                if (!isPowerCloud) {
                  const rs = [], gs = [], bs = [];
                  const inset = Math.max(2, Math.min(5, Math.floor(bh * 0.08)));
                  for (let xx = bx1 + inset; xx <= bx2 - inset; xx += 2) {
                    for (const yy of [y + inset, yEnd - 1 - inset]) {
                      if (yy < 0 || yy >= ch) continue;
                      const fi = ((y1 + yy) * w + (sx1 + xx)) * 4;
                      rs.push(fullData[fi]); gs.push(fullData[fi + 1]); bs.push(fullData[fi + 2]);
                    }
                  }
                  if (rs.length >= 10) {
                    rs.sort((a, b) => a - b); gs.sort((a, b) => a - b); bs.sort((a, b) => a - b);
                    const bgR = rs[rs.length >> 1], bgG = gs[gs.length >> 1], bgB = bs[bs.length >> 1];
                    const bgSat = Math.max(bgR, bgG, bgB) - Math.min(bgR, bgG, bgB);
                    const isWhiteBg = Math.min(bgR, bgG, bgB) > 220 && bgSat < 30;
                    const isVividBg = bgSat > 80 && Math.max(bgR, bgG, bgB) > 130;

                    if ((expectWhite && isWhiteBg) || (!expectWhite && isVividBg)) {
                      const padIn = Math.max(3, Math.floor(bh * 0.06));
                      let tx1 = scw, tx2 = -1, ty1 = ch, ty2 = -1, fgCnt = 0;
                      const innerArea = Math.max(1, (bw - padIn * 2) * (bh - padIn * 2));
                      for (let yy = y + padIn; yy < yEnd - padIn; yy++) {
                        for (let xx = bx1 + padIn; xx <= bx2 - padIn; xx++) {
                          const fi = ((y1 + yy) * w + (sx1 + xx)) * 4;
                          const r = fullData[fi], g = fullData[fi + 1], b = fullData[fi + 2];
                          let isFg = false;
                          if (isWhiteBg) {
                            isFg = Math.max(r, g, b) < 115;
                          } else {
                            const dist = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
                            isFg = dist > 115;
                          }
                          if (isFg) {
                            fgCnt++;
                            if (xx < tx1) tx1 = xx;
                            if (xx > tx2) tx2 = xx;
                            if (yy < ty1) ty1 = yy;
                            if (yy > ty2) ty2 = yy;
                          }
                        }
                      }
                      const fgRatio = fgCnt / innerArea;
                      if (tx2 > tx1 + 10 && ty2 > ty1 + 10 && fgRatio >= 0.05 && fgRatio <= 0.62) {
                        const tbh = ty2 - ty1 + 1;
                        const tbw = tx2 - tx1 + 1;
                        const tDens = fgCnt / Math.max(1, tbh * tbw);
                        if (tDens >= 0.08 && tDens <= 0.68) {
                          boxes.push({
                            label: 'sticker',
                            zone: zoneName,
                            score: fgCnt * Math.sqrt(tbh) * 2.6 * zoneBoost,
                            rx1: sx1 + tx1,
                            ry1: y1 + ty1,
                            rx2: sx1 + tx2,
                            ry2: y1 + ty2,
                            bh: tbh,
                            bw: tbw,
                            density: tDens,
                            bgR, bgG, bgB, isWhiteBg
                          });
                        }
                      }
                    }
                  }
                }
              }
            }
            y = yEnd;
          }
        };
        scanMask(mVividBox, false);
        scanMask(mWhiteBox, true);
        boxes.sort((a, b) => b.score - a.score);
        return boxes.slice(0, 2);
      };

      const candidates = [
        ...findStickerBoxes(),
        ...findTopBands(mWhite, 'white', 1.5, 0.78),
        ...findTopBands(mBlack, 'black', 1.6, 0.78),
        ...findTopBands(mVivid, 'vivid', 1.5, 0.78)
      ];

      // 白字黑邊去重（如 o奏花o）：若黑框與白字重疊度 > 50%，提升實心白字順位並壓低空心黑框
      for (const c of candidates) {
        if (c.label === 'black') {
          for (const wc of candidates) {
            if (wc.label === 'white') {
              const ix1 = Math.max(c.rx1, wc.rx1);
              const iy1 = Math.max(c.ry1, wc.ry1);
              const ix2 = Math.min(c.rx2, wc.rx2);
              const iy2 = Math.min(c.ry2, wc.ry2);
              if (ix2 > ix1 && iy2 > iy1) {
                const inter = (ix2 - ix1) * (iy2 - iy1);
                const areaMin = Math.min(c.bw * c.bh, wc.bw * wc.bh);
                if (inter / Math.max(1, areaMin) > 0.5) {
                  wc.score = Math.max(wc.score, c.score) * 1.4;
                  c.score *= 0.35;
                }
              }
            }
          }
        }
      }

      candidates.sort((a, b) => b.score - a.score);
      return candidates.slice(0, 4);
    };

    const renderCandidate = (cand) => {
      const margin = 4;
      const bx1 = Math.max(0, cand.rx1 - margin);
      const by1 = Math.max(0, cand.ry1 - margin);
      const bx2 = Math.min(w - 1, cand.rx2 + margin);
      const by2 = Math.min(h - 1, cand.ry2 + margin);
      const outW = bx2 - bx1 + 1;
      const outH = by2 - by1 + 1;

      const gray = new Uint8Array(outW * outH);
      for (let yy = 0; yy < outH; yy++) {
        const fullRow = (by1 + yy) * w;
        const dstRow = yy * outW;
        for (let xx = 0; xx < outW; xx++) {
          const fi = (fullRow + (bx1 + xx)) * 4;
          const r = fullData[fi], g = fullData[fi + 1], b = fullData[fi + 2];
          const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
          const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
          const sat = mx - mn;
          let v = 255;

          if (cand.label === 'sticker') {
            if (cand.isWhiteBg) {
              if (mx <= 60) v = 0;
              else if (mx < 130) v = Math.round(((mx - 60) / 70) * 255);
            } else {
              const dist = Math.abs(r - cand.bgR) + Math.abs(g - cand.bgG) + Math.abs(b - cand.bgB);
              if (dist >= 145) v = 0;
              else if (dist > 85) v = Math.round(((145 - dist) / 60) * 255);
            }
          } else if (cand.label === 'black') {
            if (mx <= 38) v = 0;
            else if (mx < 88) v = Math.round(((mx - 38) / 50) * 255);
          } else if (cand.label === 'white') {
            if (sat < 35) {
              if (mn >= 225) v = 0;
              else if (mn > 185) v = Math.round(((225 - mn) / 40) * 255);
            }
          } else {
            if (sat >= 100 && mx >= 160) v = 0;
            else if (sat > 60 && mx >= 140) v = Math.round(((100 - sat) / 40) * 255);
          }
          gray[dstRow + xx] = v;
        }
      }

      // 細筆劃手寫體或細彩字（如「口水流」「恩恩」）：做 1px 暗部膨脹避免縮放後斷筆
      let finalGray = gray;
      const shouldDilate = cand.density < 0.11 || (cand.label === 'vivid' && cand.density < 0.15);
      if (shouldDilate) {
        finalGray = new Uint8Array(outW * outH);
        for (let yy = 0; yy < outH; yy++) {
          for (let xx = 0; xx < outW; xx++) {
            let mnV = 255;
            for (let dy = -1; dy <= 1; dy++) {
              const ny = yy + dy;
              if (ny < 0 || ny >= outH) continue;
              const ro = ny * outW;
              for (let dx = -1; dx <= 1; dx++) {
                const nx = xx + dx;
                if (nx < 0 || nx >= outW) continue;
                const val = gray[ro + nx];
                if (val < mnV) mnV = val;
              }
            }
            finalGray[yy * outW + xx] = mnV;
          }
        }
      }

      // 剔除左右兩端孤立小雜訊（如貼在頂框的金屬鉚釘被誤讀成「一 - 你好厲害」）
      const colDark = new Uint16Array(outW);
      for (let x = 0; x < outW; x++) {
        let c = 0;
        for (let y = 0; y < outH; y++) {
          if (finalGray[y * outW + x] < 200) c++;
        }
        colDark[x] = c;
      }
      const xIslands = [];
      let xi = 0;
      while (xi < outW) {
        if (colDark[xi] === 0) { xi++; continue; }
        let xe = xi;
        let mass = 0;
        while (xe < outW && colDark[xe] > 0) { mass += colDark[xe]; xe++; }
        xIslands.push({ x1: xi, x2: xe - 1, w: xe - xi, mass });
        xi = xe;
      }
      if (xIslands.length >= 2) {
        const totalMass = xIslands.reduce((s, o) => s + o.mass, 0);
        // 清理左側孤立小點（與後續群組間距 > 0.65*outH 且面積小於總量 12%）
        while (xIslands.length >= 2 && (xIslands[1].x1 - xIslands[0].x2) > outH * 0.65 && xIslands[0].mass < totalMass * 0.12) {
          const bad = xIslands.shift();
          for (let y = 0; y < outH; y++) {
            for (let x = bad.x1; x <= bad.x2; x++) finalGray[y * outW + x] = 255;
          }
        }
        // 清理右側孤立小點
        while (xIslands.length >= 2 && (xIslands[xIslands.length - 1].x1 - xIslands[xIslands.length - 2].x2) > outH * 0.65 && xIslands[xIslands.length - 1].mass < totalMass * 0.12) {
          const bad = xIslands.pop();
          for (let y = 0; y < outH; y++) {
            for (let x = bad.x1; x <= bad.x2; x++) finalGray[y * outW + x] = 255;
          }
        }
      }

      const tmp = document.createElement('canvas');
      tmp.width = outW;
      tmp.height = outH;
      const tctx = tmp.getContext('2d');
      const outImg = tctx.createImageData(outW, outH);
      const od = outImg.data;
      for (let p = 0; p < outW * outH; p++) {
        const v = finalGray[p];
        const o = p * 4;
        od[o] = v;
        od[o + 1] = v;
        od[o + 2] = v;
        od[o + 3] = 255;
      }
      tctx.putImageData(outImg, 0, 0);

      // 歸一化至最佳 Tesseract LSTM 字高（~58px），避免超大字 (>100px) 辨識失敗
      const targetH = 58;
      let scale = 1.0;
      if (outH < 44 || outH > 72) {
        scale = targetH / outH;
      }
      const pad = 22;
      const rw = Math.max(1, Math.round(outW * scale));
      const rh = Math.max(1, Math.round(outH * scale));

      const finalC = document.createElement('canvas');
      finalC.width = rw + pad * 2;
      finalC.height = rh + pad * 2;
      const fctx = finalC.getContext('2d');
      fctx.fillStyle = '#ffffff';
      fctx.fillRect(0, 0, finalC.width, finalC.height);
      fctx.imageSmoothingEnabled = true;
      fctx.imageSmoothingQuality = 'high';
      fctx.drawImage(tmp, pad, pad, rw, rh);

      return {
        dataUrl: finalC.toDataURL('image/png'),
        label: cand.label,
        zone: cand.zone,
        score: cand.score,
        bh: cand.bh,
        bw: cand.bw,
        density: cand.density
      };
    };

    // 主區 (Zone 1)：棋盤內部與頂框（涵蓋頂框跨線大字如 Wugaotiger/伴水/隨心/泥馬 與底側貼紙如 歐洲胖達，排除上方戰力氣泡）
    const z1Y1 = statY ? Math.max(h * 0.16, statY - frameW * 1.22) : h * 0.25;
    const z1Y2 = statY ? Math.min(h * 0.90, statY - frameW * 0.025) : h * 0.80;
    const primaryCands = searchRegion(frameX + frameW * 0.075, z1Y1, frameX + frameW * 0.95, z1Y2, 'primary', 1.2);

    // 備援區 (Zone 2)：棋盤上方、電視下方（如「命不語」），僅在主區無可靠結果時才使用
    let fallbackCands = [];
    if (statY) {
      const z2Y1 = Math.max(h * 0.16, statY - frameW * 1.42);
      const z2Y2 = Math.max(z2Y1 + 20, z1Y1 + frameW * 0.03);
      if (z2Y2 - z2Y1 >= 25) {
        fallbackCands.push(...searchRegion(frameX + frameW * 0.06, z2Y1, frameX + frameW * 0.94, z2Y2, 'upper_fallback', 0.9));
      }
      // 底部彩色大字貼紙備援區（如「泥馬」）
      if (statY + frameW * 0.03 < h * 0.94) {
        const bot = searchRegion(frameX + frameW * 0.18, statY + frameW * 0.02, frameX + frameW * 0.95, h * 0.97, 'bottom_fallback', 0.8);
        for (const b of bot) {
          if (b.label === 'vivid') fallbackCands.push(b);
        }
      }
    }

    return {
      primary: primaryCands.map(renderCandidate),
      fallback: fallbackCands.slice(0, 2).map(renderCandidate)
    };
  }

  /**
   * 單格屬性文字嚴格解析（僅採信高把握且符合遊戲 M/K 格式之數值，絕不硬塞 1321/1440 等錯誤數字）
   */
  parseSingleStatValue(text, field = 'hp', confidence = 100) {
    const empty = { value: 0, certain: false, hasUnit: false, confidence: 0 };
    if (!text) return empty;
    const conf = typeof confidence === 'number' ? confidence : 0;

    let t = text.replace(/[OoDQ]/g, '0').replace(/[Il|]/g, '1').trim();
    t = t.replace(/(\d),(\d{1,2})(?=[MmKk\s]|$)/g, '$1.$2');
    t = t.replace(/(\d)\s+(\d\s*[MmKk])/g, '$1.$2');
    // 僅接受純粹的單一數值（不接受含雜亂多組數字的誤讀）
    const cleanStr = t.replace(/\s+/g, '');

    // 情況 1（最可靠）：明確帶有 M 或 K 單位（例如 194M、132M、24.5M、850K）
    const mUnit = cleanStr.match(/^(\d{1,3}(?:\.\d{1,2})?)([MmKk])$/);
    if (mUnit) {
      const numStr = mUnit[1];
      const val = parseFloat(numStr);
      const unit = mUnit[2].toUpperCase();
      if (isNaN(val) || val <= 0 || conf < 40) return empty;

      // 防止小數點前面超過 3 位或格式異常（遊戲內 M 數值介於 1.0M ~ 999M，K 數值介於 10K ~ 999.9K）
      if (unit === 'M') {
        if (val < 1.0 || val > 999) return empty;
        // 遊戲格式：>=100M 時不會有小數點，但保留寬容；<100M 通常有一位小數
        return { value: Math.round(val * 1000), certain: true, hasUnit: true, confidence: conf };
      } else {
        if (val < 10 || val > 999.9) return empty;
        return { value: Math.round(val), certain: true, hasUnit: true, confidence: conf };
      }
    }

    // 情況 2（次可靠）：無單位但為標準一位小數（如 24.5、35.0），或 M 被誤讀成 1/11（如 32.21 / 84.511），且 OCR 信心度足夠
    const mDec = cleanStr.match(/^(\d{1,2}\.\d)(1{1,2})?$/);
    if (mDec && (conf >= 65 || (mDec[2] && conf >= 45))) {
      const val = parseFloat(mDec[1]);
      if (val >= 1.0 && val <= 99.9) {
        return { value: Math.round(val * 1000), certain: true, hasUnit: Boolean(mDec[2]), confidence: conf };
      }
    }

    // 其他所有模糊情形（包含無單位 4 位數如 1321、1440、無單位整數、低信心度）：一律留空不硬猜！
    return empty;
  }

  /**
   * 四圍數值跨欄位合理性交叉驗證：發現與其餘數值比例明顯矛盾之異常值時直接留空，絕不填入錯誤數據
   */
  validateBattleStats(stats, meta) {
    const triKeys = ['atk', 'def', 'pursuit'];
    const validTri = triKeys
      .filter(k => stats[k] > 0)
      .map(k => ({ key: k, val: stats[k], conf: (meta[k] && meta[k].confidence) || 0, hasUnit: Boolean(meta[k] && meta[k].hasUnit) }));

    // 1. 檢查 攻/防/追 三項彼此尺度一致性（正常誤差在 0.25x ~ 4.0x 內）
    if (validTri.length >= 2) {
      const sorted = [...validTri].sort((a, b) => a.val - b.val);
      const refVal = sorted.length === 3 ? sorted[1].val : null;

      if (refVal !== null) {
        for (const item of validTri) {
          if (item.val < refVal * 0.25 || item.val > refVal * 4.0) {
            stats[item.key] = 0;
          }
        }
      } else {
        // 僅有兩項且差距超過 4 倍：若有血量可當參考則剔除不合理者，否則剔除信心較低者
        const [lo, hi] = sorted;
        if (hi.val > lo.val * 4.0) {
          if (stats.hp > 0) {
            const loOk = stats.hp >= lo.val * 1.5 && stats.hp <= lo.val * 18;
            const hiOk = stats.hp >= hi.val * 1.5 && stats.hp <= hi.val * 18;
            if (loOk && !hiOk) stats[hi.key] = 0;
            else if (hiOk && !loOk) stats[lo.key] = 0;
            else {
              stats[lo.key] = 0;
              stats[hi.key] = 0;
            }
          } else if (lo.conf < hi.conf - 15) {
            stats[lo.key] = 0;
          } else if (hi.conf < lo.conf - 15) {
            stats[hi.key] = 0;
          } else {
            stats[lo.key] = 0;
            stats[hi.key] = 0;
          }
        }
      }
    }

    // 2. 檢查 血量 與 攻/防/追 中位數的合理比例（遊戲內血量必顯著高於攻防追，介於 1.5x ~ 18x）
    const cleanTriVals = triKeys.map(k => stats[k]).filter(v => v > 0).sort((a, b) => a - b);
    if (cleanTriVals.length > 0 && stats.hp > 0) {
      const refStat = cleanTriVals[Math.floor(cleanTriVals.length / 2)];
      if (stats.hp < refStat * 1.5 || stats.hp > refStat * 18) {
        // 例如血量誤讀為 1321 或 1440（遠小於攻擊 24500）-> 直接留空！
        stats.hp = 0;
      }
    }

    // 3. 檢查任何攻/防/追不得大於等於血量
    if (stats.hp > 0) {
      for (const k of triKeys) {
        if (stats[k] >= stats.hp) {
          stats[k] = 0;
        }
      }
    }
  }

  /**
   * 前端專門處理公會戰兵種上陣截圖（支援全螢幕直立截圖、裁切圖與底欄橫條截圖）
   */
  async recognizeBattleScreenFrontend(base64Image, imgInfo, progressCallback) {
    try {
      const img = await this.loadImage(base64Image);
      const w = img.width;
      const h = img.height;
      const isHorizontalBottomBar = (w / h) > 1.2;

      // 繪製原圖至離屏 Canvas 供幾何分析
      const fullCanvas = document.createElement('canvas');
      fullCanvas.width = w;
      fullCanvas.height = h;
      const fullCtx = fullCanvas.getContext('2d');
      fullCtx.drawImage(img, 0, 0);
      const fullData = fullCtx.getImageData(0, 0, w, h).data;

      progressCallback(38, '📐 動態定位兵種面板與進度條座標...');
      const { frameX, frameW } = this.detectFrameBounds(fullData, w, h);
      const barInfo = this.detectLeadershipBarY(fullData, w, h, frameX, frameW);

      let leadY = null;
      let statY = null;
      let leadership = 0;

      if (barInfo) {
        leadY = barInfo.barY - 0.042 * frameW;
        statY = this.detectStatRowY(fullData, w, h, frameX, frameW, barInfo.barY);
      }

      // Step 1: 辨識領導力（優先使用遊戲原生字型 12x16 精準字模，毫秒級 0 誤讀；未命中才降級 Tesseract）
      progressCallback(48, '🔢 解析領導力數值...');
      if (leadY !== null) {
        const lx = frameX + frameW * 0.075;
        const ly = leadY - frameW * 0.025;
        const lw = frameW * 0.200;
        const lh = frameW * 0.046;
        leadership = this.recognizeLeadershipGameFont(img, lx, ly, lw, lh);
        if (!leadership) {
          const leadImg = this.enhanceWhiteOnPanelCrop(
            img, lx, ly, lw, lh,
            { scaleX: 3.5, scaleY: 3.5, pad: 20, isLeadership: true }
          );
          const res = await this.runTesseract(leadImg, 'eng', {
            tessedit_char_whitelist: '0123456789/',
            tessedit_pageseg_mode: '7'
          });
          const leadText = res.data ? res.data.text : (res.text || '');
          const leadConf = res.data && typeof res.data.confidence === 'number' ? res.data.confidence : 0;
          leadership = this.parseLeadershipText(leadText, leadConf, true);
        }
      }

      // 備援：當進度條被貼紙遮蓋（如「泥馬」）或領導力為 0 時，掃描下半部左側尋找成對 XXXX/XXXX
      if (!leadership || statY === null) {
        const scanY1 = isHorizontalBottomBar ? h * 0.35 : h * 0.65;
        const scanY2 = h * 0.98;
        const scanX1 = frameX + frameW * 0.04;
        const scanW = frameW * 0.42;
        const scanScale = 2.5;
        const scanPad = 16;
        const leadScanImg = this.enhanceWhiteOnPanelCrop(
          img, scanX1, scanY1, scanW, scanY2 - scanY1,
          { scale: scanScale, pad: scanPad, isLeadership: true }
        );
        const scanRes = await this.runTesseract(leadScanImg, 'eng', {
          tessedit_char_whitelist: '0123456789/',
          tessedit_pageseg_mode: '6'
        });
        const scanText = scanRes.data ? scanRes.data.text : (scanRes.text || '');
        const scanConf = scanRes.data && typeof scanRes.data.confidence === 'number' ? scanRes.data.confidence : 0;
        const fallbackLead = this.parseLeadershipText(scanText, scanConf, false);
        if (fallbackLead > 0) {
          leadership = leadership || fallbackLead;
          if (statY === null && scanRes.data && Array.isArray(scanRes.data.words)) {
            const matchedWord = scanRes.data.words.find(wd =>
              wd.text && (wd.text.includes(String(fallbackLead)) || /\d{4}\s*\//.test(wd.text))
            );
            if (matchedWord && matchedWord.bbox) {
              const wy = ((matchedWord.bbox.y0 + matchedWord.bbox.y1) / 2 - scanPad) / scanScale;
              leadY = scanY1 + wy;
              statY = leadY - 0.117 * frameW;
            }
          }
        }
      }

      // 若完全無法定位進度條與領導力列（代表可能非標準兵種截圖），先試表格解析，失敗則留空
      if (statY === null) {
        statY = isHorizontalBottomBar ? h * 0.20 : h * 0.835;
      }

      // Step 2: 分欄精準辨識四圍屬性（優先使用 7 狀態遊戲字型 Viterbi DP 字模，未命中如 K 單位再降級等比例 Tesseract）
      progressCallback(62, '⚔️ 精準提取血量、攻擊、防禦、追擊...');
      const statSlots = [
        { key: 'hp', x1: 0.190, x2: 0.322 },
        { key: 'atk', x1: 0.390, x2: 0.512 },
        { key: 'def', x1: 0.576, x2: 0.698 },
        { key: 'pursuit', x1: 0.755, x2: 0.870 }
      ];
      const stats = { hp: 0, atk: 0, def: 0, pursuit: 0 };
      const statMeta = {};
      const cropY = statY - frameW * 0.026;
      const cropH = frameW * 0.050;

      for (const slot of statSlots) {
        const sx = frameX + frameW * slot.x1;
        const sw = frameW * (slot.x2 - slot.x1);

        // 首選：遊戲原生字型 9 狀態文法 Viterbi DP（< 3ms，絕不漏小數點、不把 M 看成 1/0）
        let bestParsed = this.recognizeStatGameFont(img, sx, cropY, sw, cropH, 0);
        if (!bestParsed.certain) {
          bestParsed = this.recognizeStatGameFont(img, sx, cropY, sw, cropH, -12);
        }
        if (!bestParsed.certain) {
          bestParsed = this.recognizeStatGameFont(img, sx, cropY, sw, cropH, -22);
        }
        if (!bestParsed.certain && slot.key === 'pursuit') {
          const sxAlt = frameX + frameW * 0.768;
          const swAlt = frameW * (0.885 - 0.768);
          bestParsed = this.recognizeStatGameFont(img, sxAlt, cropY, swAlt, cropH, 0);
          if (!bestParsed.certain) {
            bestParsed = this.recognizeStatGameFont(img, sxAlt, cropY, swAlt, cropH, 8);
          }
        }

        // 邊界 5↔6 交叉驗證（極少數低分 6/5 緊貼 M 時，由高信心 Tesseract 輔助確認）
        if (bestParsed.certain && bestParsed.minSc < 0.68 && (bestParsed.minCh === '6' || bestParsed.minCh === '5')) {
          const cropUrl = this.enhanceWhiteOnPanelCrop(
            img, sx, cropY, sw, cropH,
            { scaleX: 3.5, scaleY: 3.5, pad: 20, contrastOffset: 0, isLeadership: false }
          );
          const res = await this.runTesseract(cropUrl, 'eng', {
            tessedit_char_whitelist: '0123456789.MKmk',
            tessedit_pageseg_mode: '7'
          });
          const txt = res.data ? res.data.text : (res.text || '');
          const conf = res.data && typeof res.data.confidence === 'number' ? res.data.confidence : 0;
          const tParsed = this.parseSingleStatValue(txt, slot.key, conf);
          if (tParsed.certain && tParsed.value > 0 && conf >= 45) {
            const diff = Math.abs(tParsed.value - bestParsed.value);
            if (diff === 100 || diff === 1000) {
              bestParsed = tParsed;
            }
          }
        }

        // 備援：僅在遊戲字型未命中（如 K 單位或特殊字體）時才呼叫等比例 Tesseract，嚴格留空不硬猜
        if (!bestParsed.certain) {
          const cropUrl = this.enhanceWhiteOnPanelCrop(
            img, sx, cropY, sw, cropH,
            { scaleX: 3.5, scaleY: 3.5, pad: 20, contrastOffset: -8, isLeadership: false }
          );
          const res = await this.runTesseract(cropUrl, 'eng', {
            tessedit_char_whitelist: '0123456789.MKmk',
            tessedit_pageseg_mode: '7'
          });
          const txt = res.data ? res.data.text : (res.text || '');
          const conf = res.data && typeof res.data.confidence === 'number' ? res.data.confidence : 0;
          const tParsed = this.parseSingleStatValue(txt, slot.key, conf);
          if (tParsed.certain && tParsed.value > 0) {
            bestParsed = tParsed;
          }
        }

        stats[slot.key] = bestParsed.certain ? bestParsed.value : 0;
        statMeta[slot.key] = bestParsed;
      }

      // 執行跨欄位合理性交叉驗證（不合理的異常值直接留空）
      this.validateBattleStats(stats, statMeta);

      // Step 3: 智慧色域分離並辨識玩家暱稱（優先主區，未確定則直接留空絕不硬塞亂碼）
      let cleanName = '';
      if (!isHorizontalBottomBar) {
        progressCallback(82, '🏷️ 分離並辨識玩家標註暱稱...');
        const { primary, fallback } = this.extractNicknameCanvas(img, fullData, frameX, frameW, statY);

        const evalNicknameCandidates = async (candList) => {
          let best = null;
          for (const cand of candList) {
            try {
              const isSticker = cand.label === 'sticker';
              const isCleanHighDens = isSticker || (typeof cand.density === 'number' && cand.density >= 0.16 && cand.bh >= 32);

              let nRes = await this.runTesseract(cand.dataUrl, 'chi_tra+eng', {
                tessedit_pageseg_mode: '7'
              });
              let rawName = nRes.data ? nRes.data.text : (nRes.text || '');
              let conf = nRes.data && typeof nRes.data.confidence === 'number' ? nRes.data.confidence : 0;
              let cleaned = this.cleanPlayerName(rawName);

              // 若高品質實心字（貼紙框或清晰大字）在 chi_tra+eng 下信心偏低，補跑純繁體中文 chi_tra（避免把「井佑奈戈岸寺生」誤判成英文亂碼）
              if (isCleanHighDens && (conf < 45 || !cleaned || this.isGarbledName(cleaned))) {
                const cRes = await this.runTesseract(cand.dataUrl, 'chi_tra', {
                  tessedit_pageseg_mode: '7'
                });
                const cRaw = cRes.data ? cRes.data.text : (cRes.text || '');
                const cConf = cRes.data && typeof cRes.data.confidence === 'number' ? cRes.data.confidence : 0;
                const cClean = this.cleanPlayerName(cRaw);
                const cHasCjk = /[\u4e00-\u9fa5]/.test(cClean);
                const prevHasCjk = /[\u4e00-\u9fa5]/.test(cleaned);
                if (cClean && !this.isGarbledName(cClean) && (cConf > conf + 5 || (cHasCjk && !prevHasCjk && cConf >= 20))) {
                  rawName = cRaw;
                  conf = cConf;
                  cleaned = cClean;
                }
              }

              if (!cleaned || this.isGarbledName(cleaned)) continue;
              if (leadership && cleaned === String(leadership)) continue;

              // 拒絕兵種格子數字串（例如 "216 335 335" 或 "50 300 340"）
              if (/^\d{1,3}(\s+\d{1,3})+$/.test(rawName.trim())) continue;

              const hasCjk = /[\u4e00-\u9fa5]/.test(cleaned);
              const isPureDigits = /^\d+$/.test(cleaned);
              const isPureAlpha = /^[a-zA-Z]+$/.test(cleaned);
              const isAllCjk = /^[\u4e00-\u9fa5]+$/.test(cleaned);

              // 嚴格門檻：依字體清晰度分級，貼紙框與高密度大字容忍 Tesseract 低報 conf（如 茫呀茫呀茫 conf=0）
              const isSparseHandwriting = typeof cand.density === 'number' && cand.density < 0.075;
              if (isPureDigits) {
                if (cleaned.length < 2 || cleaned.length > 6 || conf < (isSticker ? 45 : 70)) continue;
              } else if (hasCjk) {
                const cjkCount = (cleaned.match(/[\u4e00-\u9fa5]/g) || []).length;
                if (isAllCjk && cjkCount >= 3 && isCleanHighDens && cand.density >= 0.18 && cand.bh >= 36) {
                  // 3 字以上極清晰純中文實心字：即便 Tesseract v5 回報 conf=0 仍可信
                } else {
                  let baseConf = (cjkCount === 1 && cleaned.length === 1) ? 75 : (isSticker ? 22 : (isCleanHighDens ? 30 : 46));
                  const minConf = isSparseHandwriting ? Math.max(baseConf, 75) : baseConf;
                  if (conf < minConf) continue;
                }
              } else if (isPureAlpha) {
                const minAlpha = isSticker ? 35 : (isCleanHighDens && cleaned.length >= 4 ? 42 : 58);
                if (cleaned.length < 2 || conf < minAlpha) continue;
              } else {
                const minMix = isSticker ? 35 : (isCleanHighDens && cleaned.length >= 4 ? 42 : 55);
                if (cleaned.length < 2 || conf < minMix) continue;
              }

              // 綜合評分（優先貼紙框與高信心度實心字）
              const rankScore = conf + (cleaned.length >= 2 ? 10 : 0) + (isSticker ? 25 : 0);
              if (!best || rankScore > best.rankScore) {
                best = { name: cleaned, conf, rankScore };
              }
              if (conf >= 82 || (isSticker && conf >= 65)) break;
            } catch (e) {
              console.warn('[Nickname OCR warning]', e);
            }
          }
          return best ? best.name : '';
        };

        cleanName = await evalNicknameCandidates(primary);
        if (!cleanName && fallback.length > 0) {
          cleanName = await evalNicknameCandidates(fallback);
        }
      }

      const member = {
        name: cleanName,
        leadership: leadership || 0,
        hp: stats.hp || 0,
        atk: stats.atk || 0,
        def: stats.def || 0,
        pursuit: stats.pursuit || 0
      };

      // 若完全沒有提取到任何有效數值，嘗試當作表格截圖解析
      if (member.hp === 0 && member.atk === 0 && member.def === 0 && member.pursuit === 0 && member.leadership === 0) {
        progressCallback(90, '嘗試全畫面表格文字檢測...');
        const tableRes = await this.recognizeTableFrontend(base64Image, progressCallback);
        if (tableRes && tableRes.members && tableRes.members.length > 0) {
          return tableRes;
        }
        // 不拋錯丟失圖片，直接回傳全留空記錄供使用者對照原圖補填
        progressCallback(100, '未能確定辨識數值，已留空待人工確認');
        return {
          success: true,
          mode: isHorizontalBottomBar ? 'BOTTOM_BAR' : 'BATTLE_SCREEN',
          members: [member]
        };
      }

      progressCallback(100, `辨識完成！成功抓取成員 [${member.name || '留空待填'}]`);
      return {
        success: true,
        mode: isHorizontalBottomBar ? 'BOTTOM_BAR' : 'BATTLE_SCREEN',
        members: [member]
      };
    } catch (err) {
      console.error('前端截圖辨識異常:', err);
      return { success: false, error: err.message };
    }
  }

  /**
   * 偵測是否為 Tesseract 亂碼（避免把無意義符號或亂拼英數填入暱稱）
   */
  isGarbledName(name) {
    if (!name) return true;
    const s = name.trim();
    if (!s) return true;
    // 排除過長（> 16 字通常為整排背景雜訊拼湊）
    if (s.length > 16) return true;
    // 若包含至少一個中文字，檢查雜訊比例
    const cjkCount = (s.match(/[\u4e00-\u9fa5]/g) || []).length;
    if (cjkCount >= 1) {
      const symbolCount = (s.match(/[^a-zA-Z0-9\u4e00-\u9fa5\s._-]/g) || []).length;
      if (symbolCount > cjkCount) return true;
      // 排除夾雜過多零碎英文單字/數字的亂碼（如 "a 3 亂 b 7"）
      if (s.split(/\s+/).length >= 4) return true;
      return false;
    }
    // 純英數暱稱不應含異常符號如 = | £ ~ ^
    if (/[=|£€¥§°~^\\]/.test(s)) return true;
    // 超過 3 個空白分隔片段通常是背景雜訊誤讀
    if (s.split(/\s+/).length >= 3) return true;
    return false;
  }

  /**
   * 前端處理表格截圖
   */
  async recognizeTableFrontend(base64Image, progressCallback) {
    try {
      progressCallback(55, '執行 OCR 掃描表格文字...');
      const ocrResult = await this.runTesseract(base64Image, 'chi_tra+eng', {
        tessedit_pageseg_mode: '6'
      });
      const text = ocrResult.data ? ocrResult.data.text : (ocrResult.text || '');
      progressCallback(85, '拆解表格列與數據...');
      const members = this.parseOcrText(text);

      progressCallback(100, `表格辨識完成，共解析出 ${members.length} 筆成員`);
      return {
        success: true,
        mode: 'TABLE_OCR',
        members: members
      };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  /**
   * 解析四圍屬性文字（自動識別 M 轉換為 K，過濾雜訊符號，絕不將單個數字乘 1000 誤認為血量）
   */
  parseBattleStatsText(text) {
    if (!text) return { hp: 0, atk: 0, def: 0, pursuit: 0 };
    let t = text.replace(/[Oo]/g, '0');
    t = t.replace(/(\d),(\d{1,2})(?=[MmKkVvWwNn\s]|$)/g, '$1.$2');
    t = t.replace(/(\d)\s+(\d\s*[MmKkVvWwNn])/g, '$1.$2');
    t = t.replace(/(\.\d)1{1,2}$/g, '$1M');

    const matches = [...t.matchAll(/(\d+(?:\.\d+)?)\s*([MmKkVvWwNn])?/g)];
    const values = [];
    for (let m of matches) {
      let numStr = m[1];
      const iconMatch = numStr.match(/^[83S569BbEe](\d{2}(?:\.\d+)?)$/);
      if (iconMatch) {
        const cand = parseFloat(iconMatch[1]);
        if (cand >= 10.0 && cand <= 99.9) {
          numStr = iconMatch[1];
        }
      }
      let val = parseFloat(numStr);
      if (isNaN(val) || val <= 0) continue;
      const unit = (m[2] || '').toUpperCase();

      if (!unit && val < 10 && !numStr.includes('.')) {
        continue;
      }

      if (['M', 'V', 'W', 'N', '1'].includes(unit)) {
        val = Math.round(val * 1000);
      } else if (val < 1000 && numStr.includes('.')) {
        val = Math.round(val * 1000);
      } else if (val >= 1000) {
        val = Math.round(val);
      } else {
        continue;
      }
      values.push(val);
    }
    return {
      hp: values[0] || 0,
      atk: values[1] || 0,
      def: values[2] || 0,
      pursuit: values[3] || 0
    };
  }

  /**
   * 解析領導力文字（嚴格驗證左右成對數字，未確定時直接回傳 0 留空）
   */
  parseLeadershipText(text, confidence = 100, allowHighConfSingle = true) {
    if (!text) return 0;
    const conf = typeof confidence === 'number' ? confidence : 0;
    let t = text.replace(/[OoDQ]/g, '0').replace(/[Il|]/g, '1');

    // 1. 最可靠：標準斜線分隔且左右相等 (例如 4441/4441)
    const m = t.match(/(\d{3,5})\s*[\/\\|!:_]\s*(\d{3,5})/);
    if (m) {
      const leftVal = parseInt(m[1], 10);
      const rightVal = parseInt(m[2], 10);
      if (leftVal === rightVal && leftVal >= 1000 && leftVal <= 9999) {
        return leftVal;
      }
      // 未滿編狀態：左側須 <= 右側且同量級、信心足夠
      if (leftVal < rightVal && leftVal >= 1000 && rightVal <= 9999 && leftVal >= rightVal * 0.4 && conf >= 55) {
        return leftVal;
      }
      // 左右完整數字但邏輯矛盾（如 左 > 右）-> 直接拒絕並留空
      return 0;
    }

    // 2. 斜線被誤讀或相連之 8 位 / 9 位重複數字 (例如 44414441, 444174441)
    const digits = t.replace(/\D/g, '');
    if (digits.length === 8 && digits.slice(0, 4) === digits.slice(4)) {
      const val = parseInt(digits.slice(0, 4), 10);
      if (val >= 1000 && val <= 9999) return val;
    }
    if (digits.length === 9 && digits.slice(0, 4) === digits.slice(5)) {
      const val = parseInt(digits.slice(0, 4), 10);
      if (val >= 1000 && val <= 9999) return val;
    }

    // 3. 局部遮蔽之單側數字（僅在主領導力定位框且高信心 >= 78 時採信）
    if (allowHighConfSingle && conf >= 78) {
      const partial = t.trim().match(/^(\d{4})\s*[\/\\|!:_]\s*\d{1,2}$/);
      if (partial) {
        const val = parseInt(partial[1], 10);
        if (val >= 1500 && val <= 8500) return val;
      }
      const single = t.trim().match(/^([1-8]\d{3})$/);
      if (single) {
        const val = parseInt(single[1], 10);
        if (val >= 1500 && val <= 8500) return val;
      }
    }
    return 0;
  }

  /**
   * 判定文字是否為遊戲系統資料、氣泡、戰鬥判定等非玩家名稱雜訊
   */
  isGameSystemNoise(text) {
    if (!text) return true;
    const s = text.trim();
    if (!s || s.length === 0) return true;

    // 1. 聊天與求助氣泡、顏文字特徵
    if (/求[幫帮]助|求助|求救|求支援|幫助\+?\d*|帮[忙助]|借兵|聊天|發言|發布/.test(s)) return true;
    if (/[~¯_―^><*]{2,}/.test(s) || /^[<\(\[\{（【][^\w\u4e00-\u9fa5]+[>\)\]\}）】]/.test(s)) return true;

    // 2. 敵軍資訊與戰鬥判定結果（含錦武者、劍巫女、擲彈兵、海入道等各類關卡守衛；不誤殺玩家名如 穿越者12742 / 炮灰9527）
    if (/^(工兵|刀客|錦武者|锦武者|劍巫女|剑巫女|大巫女|擲彈兵|掷弹兵|摸單兵|海入道|行政[專专][員员]|保全[專专][員员]|交易[專专][員员]|冰元素[學学]?[者者]?|寒冰巫師|冰槍戰士|駐防司令|力士|[專专][員员]|守衛|部隊|長老|護衛|巡邏)\d*$/i.test(s)) return true;
    if (/工兵\d*|刀客\d*|錦武者|锦武者|劍巫女|剑巫女|大巫女|擲彈兵|掷弹兵|海入道|行政[專专][員员]|保全[專专][員员]|交易[專专][員员]|冰元素|寒冰巫師|冰槍戰士|駐防司令|敵[軍部]|敌[军部]|軍實力|军实力|重實力/.test(s)) return true;
    if (/^(失敗|失败|勝利|胜利|平手|打平|戰鬥結束|战斗结束)$/.test(s)) return true;

    // 3. 戰力數值與系統單位
    if (/^[0-9.]+\s*[MmKkWwVvNn]$/i.test(s)) return true;
    if (/戰力|战力|次數|次数/.test(s)) return true;

    // 4. 遊戲系統按鈕與 UI 標籤
    if (/一[鍵键]上[陣阵]|一[鍵键]下[陣阵]|上[陣阵]|下[陣阵]|兵種|兵种|演練|演练|公會|公会|俱樂部|俱乐部/.test(s)) return true;
    if (/^(生命|血量|攻擊|攻击|防禦|防御|追擊|追击|領導力|领导力)$/.test(s)) return true;
    if (/^(微調|校對|名冊|確認|取消|對照|截圖)$/.test(s)) return true;

    return false;
  }

  /**
   * 清理玩家名稱（精準過濾系統資料、中文字間多餘空格、符號前綴與顏文字）
   */
  cleanPlayerName(text) {
    if (!text) return '';
    let cleaned = text.replace(/[\n\r\t]/g, ' ').trim();

    // 移除繁簡中文字之間及中英交界處 Tesseract 偶爾插入的多餘空格（如 "超 會 笑" -> "超會笑", "o 奏花 o" -> "o奏花o"）
    cleaned = cleaned.replace(/([\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5])/g, '$1');
    cleaned = cleaned.replace(/([a-zA-Z0-9])\s+(?=[\u4e00-\u9fa5])/g, '$1');
    cleaned = cleaned.replace(/([\u4e00-\u9fa5])\s+(?=[a-zA-Z0-9])/g, '$1');

    // 清除中英交界處因表情貼圖殘留的引號/雜訊符號（如 "歐洲 “alu8" -> "歐洲alu8"）
    cleaned = cleaned.replace(/([\u4e00-\u9fa5])\s*[“”"'`~•·°]+\s*([a-zA-Z0-9])/g, '$1$2');
    // 清除位於中文暱稱左側的孤立雜訊前綴（如 "1! .」 命不語" -> "命不語", "一 - 你好厲害" -> "你好厲害"）
    cleaned = cleaned.replace(/^(?:[\d一\-!！\.。、,，」』\]）】|｜/\\:;~`^'"]+\s+)+(?=[\u4e00-\u9fa5]{2,})/, '').trim();
    // 先剔除開頭的標註符號（如 +978 -> 978, #小明 -> 小明）
    cleaned = cleaned.replace(/^[+＋\-_#@\s]+/, '').trim();

    if (this.isGameSystemNoise(cleaned)) {
      return '';
    }

    // 去除首尾非中英數字符號
    cleaned = cleaned.replace(/^[^a-zA-Z0-9\u4e00-\u9fa5]+|[^a-zA-Z0-9\u4e00-\u9fa5]+$/g, '');

    if (this.isGameSystemNoise(cleaned)) {
      return '';
    }

    // 長度防呆：若純數字且小於2位數排除
    if (/^\d+$/.test(cleaned) && cleaned.length < 2) {
      return '';
    }

    return cleaned;
  }

  /**
   * 文字智能拆解器（針對橫向表格）
   */
  parseOcrText(text) {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l);
    const members = [];

    for (let line of lines) {
      if (line.includes('遊戲暱稱') || line.includes('領導力') || line.includes('血量')) continue;
      const tokens = line.split(/[\s,\|\t]+/);
      if (tokens.length >= 2) {
        const name = tokens[0].trim();
        const numbers = [];
        for (let i = 1; i < tokens.length; i++) {
          const cleanNum = tokens[i].replace(/[^\d.]/g, '');
          if (cleanNum) numbers.push(parseFloat(cleanNum));
        }
        if (numbers.length >= 1) {
          members.push({
            name: name,
            leadership: numbers[0] || 0,
            hp: numbers[1] || 0,
            atk: numbers[2] || 0,
            def: numbers[3] || 0,
            pursuit: numbers[4] || 0
          });
        }
      }
    }
    return members;
  }

  /**
   * Gemini Vision 呼叫（支援 JPG/PNG 自動偵測 MIME，完整錯誤日誌）
   */
  async recognizeWithGemini(base64Image, isVerticalBattleScreen = false, progressCallback = () => {}) {
    if (!this.geminiApiKey) return null;

    // 強健解析 Base64 與 MIME 格式 (相容所有瀏覽器格式)
    const commaIndex = base64Image.indexOf(',');
    const header = commaIndex > -1 ? base64Image.slice(0, commaIndex) : '';
    const base64Data = commaIndex > -1 ? base64Image.slice(commaIndex + 1) : base64Image;
    const mimeMatch = header.match(/data:([^;]+)/);
    let mimeType = mimeMatch ? mimeMatch[1].toLowerCase() : 'image/jpeg';
    if (!mimeType.startsWith('image/')) mimeType = 'image/jpeg';

    const prompt = isVerticalBattleScreen
      ? `你是一位《最強蝸牛》手遊公會戰報數據解析專家。請精確解析這張「兵種演練上陣介面」截圖：

【核心規則：玩家名稱識別與嚴格防呆】
1. 真正的玩家名稱：通常由公會長或玩家手動打字標註在「中間兵種棋盤格子區域」（例如大字標註 978、Europa、命不語、超會笑、李老闆 等）。若標註開頭有 + 或 # 等符號（如 +978、#978），請去除符號取其核心名字（如 978）。
2. 嚴格禁止抓取遊戲系統資料作為玩家名稱：
   - 絕對禁止抓取左上角/右上角的俱樂部求助或聊天氣泡（如「求幫助+1」、「求幫助」、「求助」、「求救」、顏文字如 (~_~) 等）！
   - 絕對禁止抓取右上角小電視內的敵軍資訊與戰鬥判定（如「工兵8005」、「刀客」、「失敗」、「勝利」、「平手」、「敵軍戰力」等）！
   - 絕對禁止抓取角色頭頂總戰力氣泡（如「104M」等）！
   - 絕對禁止抓取兵種格子角標小數字（如兵階 4、數量 362 等）！
   - 若畫面中央棋盤確實沒有任何玩家手動標註文字，name 請填空字串 ""，絕對不能拿任何系統文字或敵軍文字充數！

【數值提取規則】
1. 領導力：位於底部進度條（如 4251/4251 或 3540/3540，取出左側整數 4251 或 3540）。
2. 四圍屬性：位於兵種棋盤正下方一排四個數值：生命/血量(藥丸)、攻擊(劍)、防禦(盾)、追擊(風)。
   帶有 M（如 167M, 30.5M, 27.2M, 28.2M）請乘以 1000 轉為 (K) 整數（如 167000, 30500, 27200, 28200）。
3. 【嚴格留空原則】：任何欄位（暱稱、領導力、血量、攻擊、防禦、追擊）只要被遮擋、模糊或沒有 100% 把握，請直接填 ""（暱稱）或 0（數值）留空，絕對不可猜測或硬塞錯誤數字！

請只輸出純 JSON 陣列，只包含這 1 位玩家：
[
  {
    "name": "玩家名稱或代號",
    "leadership": 4251,
    "hp": 167000,
    "atk": 30500,
    "def": 27200,
    "pursuit": 28200
  }
]`
      : `請解析這張最強蝸牛公會表格截圖，輸出抓取到的成員 JSON 陣列，每筆包含 name, leadership, hp, atk, def, pursuit（數值單位 K）。注意玩家名稱必須是真實玩家暱稱，嚴格排除表頭、遊戲系統詞或戰鬥結果詞。`;

    // 極速模型陣列：優先使用極速響應型，後備高精度型
    const models = ['gemini-flash-lite-latest', 'gemini-2.5-flash', 'gemini-flash-latest'];
    let response = null;
    let data = null;
    let lastError = null;

    for (const model of models) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.geminiApiKey}`;
          response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{
                parts: [
                  { text: prompt },
                  { inline_data: { mime_type: mimeType, data: base64Data } }
                ]
              }],
              generationConfig: {
                temperature: 0.1,
                maxOutputTokens: 2048,
                responseMimeType: "application/json"
              }
            })
          });

          data = await response.json();

          if (response.ok && data.candidates && data.candidates.length > 0) {
            console.log(`[AI] 模型 [${model}] 辨識成功！(嘗試第 ${attempt} 次)`);
            break;
          }

          const is429 = response.status === 429 || (data && data.error && (data.error.code === 429 || data.error.status === 'RESOURCE_EXHAUSTED'));
          if (is429) {
            const waitSec = attempt === 1 ? 2.5 : (attempt === 2 ? 4.0 : 6.0);
            console.warn(`[AI] 模型 [${model}] 觸發頻率保護 (429)，自動冷卻 ${waitSec} 秒後重試 (第 ${attempt}/3 次)...`);
            if (typeof progressCallback === 'function') {
              progressCallback(40, `⏳ 觸發 API 頻率保護，等待 ${waitSec} 秒後自動重試第 ${attempt} 次...`);
            }
            await new Promise(r => setTimeout(r, waitSec * 1000));
            continue;
          }

          if (response.status === 503 || (data && data.error && data.error.code === 503)) {
            console.warn(`[AI] 模型 [${model}] 暫時忙線 (503)，1.5秒後自動重試...`);
            await new Promise(r => setTimeout(r, 1500));
            continue;
          }

          const errMsg = data?.error?.message || `HTTP ${response.status}`;
          lastError = new Error(`[${model}] ${errMsg}`);
          break;
        } catch (fetchErr) {
          lastError = fetchErr;
          console.warn(`[AI] 模型 [${model}] 網路抖動，1.5秒後重試:`, fetchErr.message);
          await new Promise(r => setTimeout(r, 1500));
        }
      }

      if (data && data.candidates && data.candidates.length > 0) {
        break;
      }
    }

    if (!data || !data.candidates || data.candidates.length === 0) {
      console.error('[AI] 所有雲端模型皆無法連線:', lastError);
      throw lastError || new Error('雲端 AI 伺服器暫時無法連線');
    }

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    console.log('[Gemini] 原始回傳:', rawText.slice(0, 200));

    if (!rawText) {
      console.warn('[Gemini] 回傳內容為空');
      return null;
    }

    let jsonStr = rawText
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim();

    const arrMatch = jsonStr.match(/\[\s*\{[\s\S]*?\}\s*\]/);
    if (arrMatch) jsonStr = arrMatch[0];

    try {
      const parsed = JSON.parse(jsonStr);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map(m => {
          let hp = Math.round(Number(m.hp) || 0);
          let atk = Math.round(Number(m.atk) || 0);
          let def = Math.round(Number(m.def) || 0);
          let pursuit = Math.round(Number(m.pursuit) || 0);

          if (hp > 1000000) hp = Math.round(hp / 1000);
          if (atk > 1000000) atk = Math.round(atk / 1000);
          if (def > 1000000) def = Math.round(def / 1000);
          if (pursuit > 1000000) pursuit = Math.round(pursuit / 1000);

          let cleanName = this.cleanPlayerName(m.name || '');

          return {
            name: cleanName,
            leadership: Math.round(Number(m.leadership) || 0),
            hp, atk, def, pursuit
          };
        });
      }
      console.warn('[Gemini] JSON 解析成功但無成員資料:', parsed);
      return null;
    } catch (parseErr) {
      console.error('[Gemini] JSON 解析失敗:', parseErr, 'rawText:', rawText.slice(0, 300));
      throw parseErr;
    }
  }
  /**
   * 去除所有符號、表情與空白並轉小寫，用於跨符號比對玩家本體名稱（如 "歐洲♨️alu8" -> "歐洲alu8"）
   */
  normalizeNameForMatch(name) {
    if (!name) return '';
    return String(name)
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]/g, '');
  }

  /**
   * 計算兩字串之 Levenshtein 編輯距離
   */
  levenshteinDistance(a, b) {
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    const prev = new Int32Array(n + 1);
    const curr = new Int32Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      curr[0] = i;
      const ca = a.charCodeAt(i - 1);
      for (let j = 1; j <= n; j++) {
        const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
        const del = prev[j] + 1;
        const ins = curr[j - 1] + 1;
        const sub = prev[j - 1] + cost;
        curr[j] = del < ins ? (del < sub ? del : sub) : (ins < sub ? ins : sub);
      }
      for (let j = 0; j <= n; j++) prev[j] = curr[j];
    }
    return prev[n];
  }

  /**
   * 動態比對現有公會名冊（跨符號/表情還原 + 1~2 字 OCR 誤差模糊校正，絕不硬編碼任何名單）
   * @param {string} ocrName - OCR 辨識出的原始暱稱
   * @param {Array<{name: string, leadership?: number}>} rosterList - 現有公會名冊（當週與歷史週次）
   * @param {number} ocrLeadership - OCR 辨識出的領導力（用於同分微調與短名防誤判）
   * @returns {{ name: string, matched: boolean, reason: string, original: string }}
   */
  matchRosterName(ocrName, rosterList, ocrLeadership = 0) {
    const raw = (ocrName || '').trim();
    if (!raw || !Array.isArray(rosterList) || rosterList.length === 0) {
      return { name: raw, matched: false, reason: 'none', original: raw };
    }

    // 1. 完全一致：直接沿用，無需修正
    for (const r of rosterList) {
      if (r && r.name && r.name.trim() === raw) {
        return { name: r.name.trim(), matched: false, reason: 'exact', original: raw };
      }
    }

    const ocrNorm = this.normalizeNameForMatch(raw);
    if (!ocrNorm) {
      return { name: raw, matched: false, reason: 'none', original: raw };
    }

    const leadVal = Number(ocrLeadership) || 0;
    const leadClose = (rLead) => {
      const rl = Number(rLead) || 0;
      if (!leadVal || !rl) return false;
      return Math.abs(leadVal - rl) <= Math.max(400, rl * 0.14);
    };

    // 2. 去除符號/表情/大小寫後完全一致（如 "歐洲alu8" -> "歐洲♨️alu8"、"水月羊" -> "★水月羊★"）
    const normExact = [];
    for (const r of rosterList) {
      if (!r || !r.name) continue;
      const rName = r.name.trim();
      const rNorm = this.normalizeNameForMatch(rName);
      if (rNorm && rNorm === ocrNorm) {
        normExact.push({ name: rName, leadership: Number(r.leadership) || 0 });
      }
    }
    if (normExact.length > 0) {
      normExact.sort((a, b) => {
        if (leadVal && a.leadership && b.leadership) {
          return Math.abs(a.leadership - leadVal) - Math.abs(b.leadership - leadVal);
        }
        return b.name.length - a.name.length; // 偏好保留含完整符號之名冊原名
      });
      return { name: normExact[0].name, matched: true, reason: 'symbol_norm', original: raw };
    }

    // 純數字短名（如 978、163）不進行模糊替換，避免不同數字玩家相撞
    if (/^\d{1,4}$/.test(ocrNorm)) {
      return { name: raw, matched: false, reason: 'none', original: raw };
    }

    // 3. 高相似度模糊比對（自動校正 1~2 字 OCR 誤差，如 水月首->水月羊、Winterijj->Winterjj、髒三交->髒三瘋）
    const cands = [];
    for (const r of rosterList) {
      if (!r || !r.name) continue;
      const rName = r.name.trim();
      const rNorm = this.normalizeNameForMatch(rName);
      if (!rNorm || /^\d{1,4}$/.test(rNorm)) continue;

      const maxLen = Math.max(ocrNorm.length, rNorm.length);
      const minLen = Math.min(ocrNorm.length, rNorm.length);
      if (maxLen < 2) continue;

      const dist = this.levenshteinDistance(ocrNorm, rNorm);
      const sim = 1 - dist / maxLen;
      const isLeadNear = leadClose(r.leadership);

      let eligible = false;
      if (maxLen >= 5) {
        // 5 字以上（如 Winterijj vs Winterjj、音不怨汝何以德報 vs 吾不怨汝何以德報、井佑奈襲岸寺生 vs 井佑奈戈岸寺生）
        eligible = (dist <= 2 && sim >= 0.65);
      } else if (maxLen >= 3) {
        // 3~4 字（如 水月首 vs 水月羊、髒三交 vs 髒三瘋）
        eligible = (dist === 1 && sim >= 0.65);
      } else if (maxLen === 2 && minLen === 2) {
        // 2 字中文名（如 隋心 vs 隨心）：須 1 字相同且領導力接近（<=14%），避免誤撞其他 2 字成員
        const bothCjk = /^[\u4e00-\u9fa5]{2}$/.test(ocrNorm) && /^[\u4e00-\u9fa5]{2}$/.test(rNorm);
        eligible = bothCjk && dist === 1 && isLeadNear;
      }

      if (eligible) {
        const score = sim + (isLeadNear ? 0.05 : 0);
        cands.push({ name: rName, dist, sim, score, isLeadNear, leadership: Number(r.leadership) || 0 });
      }
    }

    if (cands.length === 0) {
      return { name: raw, matched: false, reason: 'none', original: raw };
    }

    cands.sort((a, b) => b.score - a.score || a.dist - b.dist);
    // 若前兩名分數幾乎相同（差距 < 0.03）代表模糊歧義，寧可保留原辨識不硬猜
    if (cands.length >= 2 && (cands[0].score - cands[1].score) < 0.03) {
      return { name: raw, matched: false, reason: 'ambiguous', original: raw };
    }

    return { name: cands[0].name, matched: true, reason: 'fuzzy', original: raw };
  }
}

window.guildOcr = new GuildOcrProcessor();
