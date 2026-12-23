做一款大浪衝浪遊戲，放在 `game/`，用瀏覽器開 `game/index.html` 就能玩。

限制：
- 不用任何遊戲引擎或函式庫（不可用 Three.js、Babylon、Unity 等），只寫原生 JavaScript 與自己的 WebGL2 shader。
- 不下載、不使用任何外部素材；模型、貼圖、天空、聲音全部由程式碼產生。
- 直接用 file:// 開啟就要能跑（不要用需要伺服器的 ES module import）。

要的感覺：電影感的寫實畫面。陽光下的巨大海浪、會捲起並崩落的浪頭、飛濺的水霧、有體積感的雲、遠方的海島山壁；第三人稱鏡頭跟著衝浪手，能沿浪面加速、轉向、切浪、從浪頂騰空做動作再落回浪面，會摔板也能重來。鍵盤操作，手感要好玩，1080p 在 RTX 4090 上維持 60 fps。

工作方式：
- 你大約有 60 分鐘（現在 __NOW__，請在 __DEADLINE__ 前收工）。沒有人會回答問題，設計由你決定。
- 先做出能玩的完整版本，再把剩下時間用在「實際截圖 → 親自看圖 → 修最差的地方」。
- 本機已裝 playwright（專案根目錄 node_modules）。要用到 GPU：`chromium.launch({executablePath:'<本機 Chromium 路徑>', args:['--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-gpu']})`，請確認 renderer 是 NVIDIA 而不是 SwiftShader。截圖放 `shots/`。同一台機器有別的工作在跑，不要動別人的程序。
- 也要用模擬按鍵真的玩過：起乘、轉向、騰空、摔板、重來，並確認 console 沒有錯誤。
- 完成後寫 `README.md`：操作方式、技術作法、誠實列出仍不足的地方。
