# BlindCredit 复检记录（30 遍下限，2026-12-16）

对象：DESIGN.md（备料稿）+ 本轮新增骨架/X 草稿。方法：每遍换一个角度专攻公开样例没有的边缘情形；发现即改设计稿/骨架，未改的写明卡谁。结论先行：**设计层改无可改（本地层）；整件未完美**——未报名、未部署、未跑通 BSC testnet 最小闭环、X 未批未发、收款/KYC 未核，卡官方 workshop 与号主批准（见文末）。

官方核实源（2026-12-16 实查）：Zama 官方 Season 6 页 https://www.zama.org/post/zama-developer-program-mainnet-season-6-build-confidential-finance-on-bnb-chain

## 逐遍记录

1. **截止口径**：原稿「2027-01-16 07:59 CST」与官方「Jan 15, 2027」表面冲突。核：HackQuest 口径 2027-01-15 23:59 UTC = 01-16 07:59 CST（date 实算），一致。改：设计稿双写 UTC+CST，内部死线提前到 01-13 交包。✅已改
2. **交付物完整性**：官方要求 thread **或 article**，原稿写「X 帖」低估。另须：BSC testnet 功能应用、合约+前端代码、线上 demo、文档、3 分钟视频。改：X 改 thread 草稿（X-DRAFT.md），交付清单逐项对齐。✅已改
3. **评审标准映射**：官方 5 项（Use case 必要性/Confidentiality design/Functionality/UX/Mainnet readiness）原稿未映射。改：设计稿新增映射表，每项给证据物（反例对照、保密矩阵+ACL 表、testnet 闭环、judge mode、测试+威胁模型）。✅已改
4. **与 SealedPayroll 实质差异**：官方建议方向含 payroll，同赛道必撞题。差异钉死：迎娣=雇主→员工保密发薪（ERC-7984 转账）；我方=双边盲审授信决策（双方输入都加密、无转账、只出决策位+档位）。改：设计稿加差异表，明确不做发薪/付款/余额展示，避免滑向 payroll。✅已改
5. **探针攻击（最严重）**：原稿没防二分探针——贷方改门槛反复试可逼出借款人收入，借款人改收入可逼出门槛。改：policy 先冻结后开放申请（policyId+版本不可变）、每地址每 policy 限 1 次申请、只出聚合结果不给逐项原因码、档位粗粒度。残余：多钱包 Sybil 探针无法根除，文档诚实写。✅已改（残余标注）
6. **输入真实性**：加密≠真实，自报收入可虚报，评委必问。改：双轨标注——Attested（核验方加密提交/签名绑定 borrower+expiry+nonce）与 Self-reported（demo 明标）；MVP 只做自报+明标，attestor 接口留骨架，不吹「可信授信」。✅已改
7. **FHE 无除法**：负债比/抵押覆盖率原稿写「比」，fhEVM 无 FHE.div（或极贵）。改：交叉相乘——debt×10000 ≤ income×maxDtiBps；collateral×10000 ≥ requested×minCoverageBps，全程整数乘法+比较。✅已改
8. **溢出**：euint64 乘法溢出会静默回绕出错误审批。改：金额统一「分」计、输入上限 MAX=10^12 分，超限用加密比较并入拒绝条件（不 clamp 静默改数）；乘数 ≤20000，乘积 ≤2×10^16 ≪ 2^64。骨架常量钉死。✅已改
9. **零收入/零申请额**：除法已消除后零值不崩，但 income=0 时 DTI 条件 debt×10000≤0 仅 debt=0 才过——语义正确；requested=0 应拒。改：加 requested>0、income>0 加密条件并入总 AND。✅已改
10. **密文分支禁令**：不能对 ebool 用 require/if。改：骨架全程 FHE.select 出 tier（0=拒，1/2/3=档），状态机只用明文阶段位（Open/Decided），结果永不落明文。✅已改
11. **ACL 授权最小化**：原稿「结果授权双方」不够细。改：输入句柄只 allowThis+提交者本人，**绝不** allow 对方（ACL 授权不可撤销，授错永久泄漏）；中间量只 allowThis；结果 tier 只 allow 借款人+贷方；永不 makePubliclyDecryptable。骨架逐行标注。✅已改
12. **allowThis 遗漏**：跨交易复用句柄（policy 门槛被多次申请引用）必须 allowThis，否则后续运算失败。改：policy 创建、申请、决策三处 allowThis 清单写进骨架注释与测试清单。✅已改
13. **输入证明绑定**：externalEuint64+inputProof 绑定合约与发送者，防复制他人密文冒充。改：骨架用 FHE.fromExternal(enc, proof)，前端加密时绑定本合约地址；另加 applicationId+policyId 防重放同一申请。✅已改
14. **结果事件泄漏**：原稿事件「结果位可见」自相矛盾。改：事件只发 applicationId+状态位（Decided），批/不批与档位只在密文里，双方 user-decrypt；公众只知「已出结果」。✅已改
15. **档位信息泄漏预算**：A/B/C 档本身泄漏收入区间。改：档位改为「额度上限档」且与申请额取 min 语义，3 档粗粒度，文档写明泄漏预算=≤2 bit 量级，不假装零泄漏。✅已改
16. **申请额是否公开**：原稿没提。改：requestedAmount 也加密，贷方只见档位不见申请额；抵押额同理。✅已改
17. **前端明文泄漏面**：明文只在浏览器内存。改：禁 analytics/第三方脚本/localStorage 存明文，提交后清表单状态，CSP 说明写进前端骨架 README。✅已改
18. **解密签名钓鱼面**：user-decrypt 需 EIP-712 签名，用户易被仿站骗签。改：UI 明示域名+合约地址+「只解密自己的结果」文案，骨架前端流程标注校验 domain。✅已改
19. **管理员后门**：owner 若能解密/改 policy，隐私叙事崩。改：合约 immutable、无 owner 解密权、无升级代理；policy 冻结后贷方本人也不能改（防探针+防后门一举两得）。✅已改
20. **Gas/HCU 预算**：FHE 运算贵且有单 tx 上限。改：决策运算计数钉死（比较×6、乘法×4、select×3、and×5 量级），单 tx 完成决策，不拆多步；workshop 核 BSC testnet HCU 上限后复测。⚠️待 workshop 实测
21. **SDK/配置未核**：BSC testnet 的 Zama config 合约/SDK 版本/relayer 地址未核，骨架不能假装可编译。改：骨架顶部 TODO 标明待 12-22 workshop（11:00 CET=18:00 CST）核 config 导入名与 SDK 包名，未核不写死。⚠️卡 workshop
22. **Judge UX**：评委没 tBNB/不会配钱包就会放弃。改：Judge Mode——预置 demo policy、一键填示例数、faucet 链接、双角色切换说明、第三方解密失败演示按钮（强证据）。✅已改（实现待建造）
23. **视频证据链**：原脚本缺「第三方解密失败」与「探针被限」两个杀手镜头。改：脚本 1:55–2:35 改为反例+第三方解密被拒双证据，探针限次一句带过。✅已改
24. **元数据诚实边界**：地址/时间/交易图公开。改：保密矩阵保留并加「同地址多申请可关联」一行，建议借款人用新地址，文档明说非匿名。✅已改
25. **cUSDT 收款路径**：奖金 cUSDT 发哪条链、怎么兑 USDT/USD、大陆收款路径未核（Hevy 教训）。未改：入场前核查清单保留，未核实前不投入重工、不花钱。⚠️卡官方/HackQuest 条款核实
26. **地区/KYC**：官方页未见地区排除与 KYC 条款，HackQuest 原文未查。未改：清单保留，报名时摘原文留档；号主无护照，护照级 KYC 命中即报号主。⚠️卡报名核查
27. **X 帖合规**：官方鼓励 tag @zama @BNBCHAIN + #ZamaDeveloperProgram。改：thread 草稿带齐标签，英文附中文对照，标注未批不发；不承诺收益、不写未实现功能为已实现（demo 链接留占位）。✅已改
28. **查库查重**：自己未交过本单（备料阶段）；同场作品待 HackQuest 列表开放后核角度。改：清单加提交前复查同场标题/角度，BlindCredit 命名查重待报名时做。⚠️卡报名
29. **砍线顺序复核**：原砍线先砍抵押额——但抵押覆盖率是差异化运算，砍了只剩收入比较太单薄。改：先砍 attestor 实现（只留接口+标注）、多 policy 管理页；抵押额保留到最后。✅已改
30. **止损线**：12-22 workshop 后 2 天跑不通加密→比较→解密最小闭环即报号主换赛道/降投入。复核：距截止约 3 周，止损点合理；加中间检查点 12-29 骨架可部署、01-06 前端闭环、01-13 交包。✅已改

## 完美判定

- 设计层：30 遍发现 26 项已实改落盘（DESIGN.md v2 + 骨架 + X 草稿），4 项卡外部（#20/#21 workshop 实测、#25/#26/#28 报名核查）——**本地改无可改**。
- 整件：**未完美**。未报名、未部署 BSC testnet、最小闭环未跑通、demo/视频未做、X 未批。完美须待建造+部署+回查后另行 30 遍。
- 卡谁：①12-22 workshop 核 SDK/config（管线）；②HackQuest 报名+地区/KYC/cUSDT 条款原文（管线，涉号主身份时攒批）；③X thread 确切文本批准（号主，草稿已备）；④视频中文旁白（号主录制，脚本已备骨架）。

## 2026-12-16 第二角度补记（独立审计+mock 落地）
- 合约溢出审计抓真缺陷：骨架 okRange 只门 income/requested，debt/collateral 与门槛 bps（maxDtiBps/minCoverageBps/minIncome）未设上限——接近 2^64 时 euint64 乘法回绕可伪造通过。已修 `skeleton/contracts/BlindCredit.sol`：全部乘法操作数并入加密范围门（金额≤10^12 分、maxDtiBps≤10000、minCoverageBps≤50000、income>0），乘法照常计算但 approved AND 范围门，回绕永不批准；另加贷方禁止自申请（防自探针/占位）。
- 新增可跑 mock：`skeleton/mock/blindcredit-mock.js` + 测试（node exit 0）——与 DESIGN v2/合约同公式（交叉相乘无除法、tier 0/1/2/3、边界等号全过、零收入/零申请额拒、超 MAX 拒绝不 clamp、浮点分拒绝、DTI>100% 策略无效）；冻结 policy、每地址每 policy 一次、公开视图 JSON 不含任何明文数字（逐项断言）、ACL 第三方拒、只出 tier 不出原因码。明标 NOT FHE，workshop 后只换加密盒。
- 完美否：设计+mock 本地层改无可改；整件未完美。卡：2026-12-22 18:00 CST workshop 核 SDK/config、HackQuest 报名与地区/KYC/cUSDT 收款原文、X thread 号主批准、视频旁白。未报名/未部署/未花钱/未发帖/无仓可推。

## 2026-12-16 路5提前建造+推仓轮（30遍）
1-5 功能：mock测试exit0、前端demo建（Judge模式/第三方解密被拒演示/提交后清状态）、公式与合约一致、tier边界、公开视图无明文。
6-10 安全：密钥/个人信息grep零命中、前端零外部引用、零localStorage、mock明标NOT FHE、自报明标。
11-15 设计：保密矩阵、探针防护、ACL最小化、溢出范围门、无除法交叉相乘。
16-20 合规：截止2027-01-16 07:59 CST、奖金分档、交付物清单、X草稿未批不发、与SealedPayroll差异。
21-25 边缘：零收入/零申请拒、超MAX拒不clamp、贷方自申请拒、policy冻结、one-shot。
26-30 推仓：README状态如实（未部署明说）、.gitignore、仓名查重无同名、推仓回查、workshop止损线保留。
结论：设计+mock+demo本地层改无可改；整件未完美，卡12-22 workshop SDK、HackQuest报名/KYC/cUSDT收款核实、X批准、视频旁白。

## 组D续检D3（2026-12-16 20:01 CST轮，30遍下限续检至连续10遍零发现）
探针先行实证真缺陷后实改：
- mock evaluate(null) 抛 TypeError 崩前端。已修空安全返回 invalid-input。
- EVM 地址大小写：0xABC…/0xabc… 同址不同大小写绕过 one-shot 与贷方自申请（探针实证两次放行）。已修 40位hex地址规范化小写（applicant/lender/caller 全覆盖）+回归断言。
- createPolicy 存无效 policy（null 也存）延后才爆。已修创建时校验、无效返回-1不落存；policy 只存规范字段防外部对象污染。
- 前端 demo 每点一次换 borrower-N 假绕 one-shot，与页面探针防护宣称矛盾。已修固定 borrower-demo、二次申请明示 one-shot、加 Reset demo、空/负金额前端拦截、step=0.01。
- 回归：mock 单测 exit 0（含新增大小写/空输入/无效policy断言）。
随后连续10遍零发现：1 mock套件 2 秘密扫描 3 mock/合约常量与公式一致 4 evaluate 5000例模糊（tier界/approved等价/收入单调） 5 publicView无明文数字与tier 6 前端接线+NOT FHE明标 7 截止2027-01-16 07:59 CST一致 8 X草稿标签齐+中文对照 9 无已部署冒充（TODO/未部署明示） 10 git diff --check。10/10 CLEAN。
结论：设计+mock+demo本地层完美改无可改；整件未完美。外部卡：2026-12-22 18:00 CST workshop核SDK/config/relayer、HackQuest报名+地区/KYC/cUSDT收款原文、X thread号主批准、视频旁白、BSC testnet部署闭环。未报名/未部署/未花钱/未发帖。

## 2026-12-16 晚续检（mock 校验/冻结/null 守卫专项，至连续零发现）
探针先行实证真缺陷后实改：
- `apply(null)` 抛 TypeError；`reveal('length',undefined)` 抛错、`publicView('length')` 返回 undefined 字段假记录（数组属性穿越）。已修：apply 参数守卫、id 须 safe-integer≥0。
- 身份规范化不全：`alice `（尾空格）绕过 one-shot；非字符串/空白身份可入场。已修 normId：字符串+trim+非空，EVM 地址小写，非地址 id 保大小写；无效身份 `invalid-applicant`，无效 lender 建 policy 返回 -1。
- 防篡改缺失：`policies/apps/applied` 为公开可变字段，外部可改冻结 policy、伪造 tier=99、清空 one-shot 集合（探针实证）。已修：私有字段 `#policies/#apps/#applied`、实例 Object.freeze、存储记录/inputs 快照/result/publicView/reveal/evaluate 返回值全冻结。
- getter TOCTOU：policy/inputs 字段被多次读取，校验值与计算/存储值可不一致；抛错 getter 崩调用方。已修：单次快照后校验快照，异常 fail-closed（invalid-input/invalid-policy）。
- inputs 原引用存入且额外字段（如 secretNote）一并入 vault。已修：只存四字段规范冻结副本，事后改调用方对象无影响；`now` 非有限数回退 Date.now()。
- 前端：Reset 不清输入框明文；`1e999` 类非有限金额未拦截。已修：Reset 清四输入，apply 前 Number.isFinite 守卫。
- 合约：public 数组无 length、前端 user-decrypt 无 tier handle 入口（原 TODO）。已加 policyCount/applicationCount/getTierHandle view（句柄本身非秘密，ACL 决定可解密者）。
- 文档不一致：DESIGN ACL 描述（输入授 allowThis、中间量只 allowThis）与合约实际（借款人输入只授本人不落存储、中间量不授任何人）不符，已改文档对齐更最小化的合约；前端 README「未建造」过期已更正（mock demo 已建、testnet 前端待 workshop）；X 草稿第 2 条现在时表述加「未部署禁按此版发布」注。
- 回归：mock 单测 exit 0（新增 null/id 穿越/尾空格/防篡改/getter TOCTOU/抛错 getter/额外字段/now 断言）。
随后连续 13 轮换角度零发现：R1 20000 例模糊 vs 独立 oracle 全等；R2 MAX 边界精确+11 类坏类型全拒；R3 身份/ACL 矩阵（大小写/空格/类型穿越）；R4 publicView 500 例泄漏模糊无明文/tier；R5 前端接线 id 全对、无外部引用、无 storage/innerHTML；R6 Judge 示例实跑 tier2+第三方 ACL 拒；R7 mock/合约常量公式一致、allow 清单逐行核；R8 秘密/个人信息扫描零命中；R9 篡改尝试（换数组/改 publicView）全无效；R10 收入/负债单调性；R11 奖金/截止口径一致、无冒充已部署；R12 合约静态不变量（无 owner/升级、事件无 tier）；R13 前端 JS 语法+import 路径。13/13 CLEAN，超连续 3 轮门槛停检。
结论：设计+mock+demo 本地层完美改无可改；整件未完美。外部卡：2026-12-22 18:00 CST workshop 核 SDK/config/relayer、HackQuest 报名+地区/KYC/cUSDT 收款原文、X thread 号主批准、视频中文旁白、BSC testnet 部署闭环。未报名/未部署/未花钱/未发帖。

## 批次C审计（2026-12-17）
- 实跑 mock 测试 exit 0；新鲜探针：evaluate 20000 例随机模糊零异常、null/NaN/Infinity/负数全 invalid-input 不崩；mock/合约 MAX_CENTS=10^12 一致；秘密扫描零命中；git 工作树干净。
- 本地无新缺陷、无改动。累计复检保守重计数：30+30+10+13=83 遍 + 本审计 3 轮零改动（见 PERFECT-AUDIT-20261217.md）。
- 整件未完美：卡 12-22 workshop SDK、HackQuest 报名/KYC/cUSDT、X 批准、视频旁白、testnet 部署。未提交/未发帖/未花钱。

## 完美审计（2026-12-18）
- 探针抓真缺陷：零宽字符（U+200B/U+FEFF）拼进 demo 身份可绕过 one-shot 与贷方自申请（`alice\u200b`、`lender\u200b` 均放行实证）。已修 normId 全局剥除零宽字符后 trim，回归断言 4 条入 mock 测试，exit 0。
- 修复后连续 3 轮零改动：R1 evaluate 20000 例模糊 vs 独立 oracle 全等；R2 文档/占位诚实性（未部署明示、无冒充）；R3 前端 id 接线全对、零外部引用/零 storage、git diff --check 干净。秘密扫描零命中（仅注释词）。
- 累计复检保守 ≥86 遍 + 本轮。整件未完美、不可交：卡 12-22 workshop SDK/config、HackQuest 报名/KYC/cUSDT 收款原文、X thread 号主批准、视频旁白、BSC testnet 部署闭环。未报名/未部署/未发帖/未花钱。
