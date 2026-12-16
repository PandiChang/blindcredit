# BlindCredit X Thread 草稿（未批不发，英文附中文对照）

状态：草稿。确切文本须号主批准后才发；demo/仓链接为占位，提交前替换真实链接。
⚠️ 第 2 条为现在时（"computes on ciphertext"）：BSC testnet 未部署前禁止按此版发布，须部署实测后或改将来时再报批。
官方鼓励 tag @zama @BNBCHAIN + #ZamaDeveloperProgram。

---

**1/**
EN: To get a loan onchain today, you hand over your salary, debts and collateral — in plaintext, forever. BlindCredit flips that: borrower and lender both submit encrypted inputs, and the contract decides without seeing either side's numbers. 🧵
中文：今天在链上借贷，要把工资、负债、抵押全以明文交出去、永久公开。BlindCredit 反过来：借款人和贷方都提交加密输入，合约在看不到任何一方数字的情况下做审批。🧵

**2/**
EN: The borrower encrypts income, debt, collateral and requested amount in the browser. The lender encrypts their thresholds. On BNB Smart Chain testnet, the Zama Protocol computes on ciphertext: income ≥ threshold, debt ratio, collateral coverage — no division, no plaintext, no exceptions.
中文：借款人在浏览器里加密收入、负债、抵押和申请额；贷方加密自己的门槛。在 BNB Smart Chain 测试网上，Zama 协议直接在密文上计算：收入是否达标、负债比、抵押覆盖率——无除法、无明文、无例外。

**3/**
EN: The only output is an encrypted credit tier, decryptable by the two parties and nobody else. The public chain sees handles and a "decided" event — never the numbers, never even the verdict.
中文：唯一输出是加密的额度档，只有当事双方能解密。公众在链上只看到密文句柄和「已出结果」事件——看不到数字，甚至看不到批没批。

**4/**
EN: A decision bit is an oracle, so we designed against probing: policies freeze at creation, one application per address per policy, no per-field reason codes. Honest limits, stated plainly: addresses and timing stay public, and demo inputs are self-reported and labeled as such.
中文：结果位本身是探针，所以我们做了防探针设计：policy 创建即冻结、每地址每 policy 限申请一次、不给逐项拒绝原因。诚实边界明说：地址与时间仍公开，demo 输入为自报数据并明确标注。

**5/**
EN: Try the demo: [DEMO LINK] · Code: [REPO LINK] · Built for the BNB Privacy Hackathon Zama track. @zama @BNBCHAIN #ZamaDeveloperProgram
中文：体验 demo：[DEMO 链接] · 代码：[仓链接] · 为 BNB Privacy Hackathon Zama 赛道而建。@zama @BNBCHAIN #ZamaDeveloperProgram
