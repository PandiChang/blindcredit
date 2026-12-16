# BlindCredit 测试清单（骨架，建造期落 Hardhat mock + BSC testnet）

## 决策正确性（mock 明文对照）
- [ ] 收入达门槛、DTI 合规、抵押覆盖足 → tier ∈ {1,2,3}，档位与申请额/收入倍数一致
- [ ] 收入低于门槛 → tier=0；DTI 超限 → 0；覆盖不足 → 0（逐项单独触发）
- [ ] 边界等号：income==minIncome 过；debt×10000==income×maxDtiBps 过；覆盖恰等过
- [ ] income=0 / requested=0 / 超 MAX_CENTS → tier=0 且不 revert（密文条件并入）
- [ ] 大数接近 MAX_CENTS×20000 不溢出回绕

## 隐私/ACL
- [ ] 贷方解密借款人输入句柄 → 被拒；借款人解密门槛句柄 → 被拒
- [ ] 第三方解密 tier → 被拒；双方解密 tier → 成功且一致
- [ ] 事件日志不含结果位；链上存储无明文字段
- [ ] 同地址同 policy 第二次 apply → revert（探针限次）
- [ ] policy 创建后无任何改门槛入口（ABI 检查）

## 集成
- [ ] 前端加密 inputProof 绑定本合约+发送者，换合约/换地址重放失败
- [ ] BSC testnet 端到端：createPolicy → apply → 双角色 user-decrypt
- [ ] 单 tx gas/HCU 实测记录（workshop 核上限后填）
