# BlindCredit 前端说明（mock demo 已建造；BSC testnet 前端待 workshop）

现状：index.html 为 Judge Mode mock demo（本地决策逻辑、明标 not FHE、无钱包）。
目标页面：借款人 / 贷方 / 公开验证 / Judge Mode（见 DESIGN.md）。
流程：连接钱包（BSC testnet）→ 本地加密（Zama SDK，包名待 workshop 核）→
提交 → EIP-712 签名 user-decrypt 结果。

硬规矩：
- 明文只在内存：禁 analytics、第三方脚本、localStorage/sessionStorage 存明文；
  提交后清表单状态；CSP 只允许自有域名+relayer/RPC。
- 解密签名 UI 明示：本站域名、合约地址、「只解密你自己的结果」。
- Self-reported 数据明标徽章；每 policy 限 1 次申请在提交前明示。
- Judge Mode：预置 demo policy、一键示例、tBNB faucet 链接、双角色切换、
  第三方解密被拒演示。
- 「链上能看到什么」对照面板：密文句柄/事件/地址 vs 明文字段（无）。
