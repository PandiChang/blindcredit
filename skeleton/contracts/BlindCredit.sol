// SPDX-License-Identifier: MIT
// BlindCredit 骨架（备料，未部署、未编译验证）
// TODO(2026-12-22 workshop 核实): BSC testnet 的 Zama config 导入名
//   （如 ZamaBNBConfig / SepoliaConfig 对应物）、@fhevm/solidity 版本、
//   relayer 地址、HCU/gas 上限。未核清前不写死、不部署。
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64, ebool} from "@fhevm/solidity/lib/FHE.sol";
// import {ZamaBNBConfig} from "@fhevm/solidity/config/ZamaConfig.sol"; // TODO 核名

/// @title BlindCredit — 双边盲审授信
/// 借款人输入（收入/负债/抵押/申请额）与贷方门槛全程密文，
/// 合约只输出加密的额度档 tier（0=拒, 1/2/3=上限档），ACL 只授双方。
/// 无 owner、无升级代理、policy 冻结不可改（防探针+防后门）。
contract BlindCredit /* is ZamaBNBConfig */ {
    uint64 internal constant MAX_CENTS = 1_000_000_000_000; // 10^12 分，防乘法溢出
    uint64 internal constant BPS = 10_000;

    struct Policy {
        address lender;
        euint64 minIncome;        // 加密门槛，只授贷方本人+合约
        euint64 maxDtiBps;        // 加密，如 4000 = 40%
        euint64 minCoverageBps;   // 加密，如 15000 = 150%
        bool frozen;              // 创建即冻结
    }

    struct Application {
        address borrower;
        uint256 policyId;
        euint64 tier;             // 加密结果，只授借款人+贷方
        bool decided;             // 明文状态位（不泄漏结果）
    }

    Policy[] public policies;
    Application[] public applications;
    mapping(uint256 => mapping(address => bool)) public applied; // 每 policy 每地址限 1 次

    event PolicyCreated(uint256 indexed policyId, address indexed lender);
    event ApplicationDecided(uint256 indexed applicationId, uint256 indexed policyId);
    // 注意：事件绝不带批/不批与档位（复检 #14）

    function createPolicy(
        externalEuint64 encMinIncome,
        externalEuint64 encMaxDtiBps,
        externalEuint64 encMinCoverageBps,
        bytes calldata inputProof
    ) external returns (uint256 policyId) {
        Policy storage p = policies.push();
        p.lender = msg.sender;
        p.minIncome = FHE.fromExternal(encMinIncome, inputProof);
        p.maxDtiBps = FHE.fromExternal(encMaxDtiBps, inputProof);
        p.minCoverageBps = FHE.fromExternal(encMinCoverageBps, inputProof);
        // ACL：门槛只给贷方本人 + 合约（跨 tx 复用须 allowThis），绝不给借款人
        FHE.allowThis(p.minIncome); FHE.allow(p.minIncome, msg.sender);
        FHE.allowThis(p.maxDtiBps); FHE.allow(p.maxDtiBps, msg.sender);
        FHE.allowThis(p.minCoverageBps); FHE.allow(p.minCoverageBps, msg.sender);
        p.frozen = true;
        policyId = policies.length - 1;
        emit PolicyCreated(policyId, msg.sender);
    }

    function apply(
        uint256 policyId,
        externalEuint64 encIncome,
        externalEuint64 encDebt,
        externalEuint64 encCollateral,
        externalEuint64 encRequested,
        bytes calldata inputProof
    ) external returns (uint256 applicationId) {
        require(policyId < policies.length, "no policy");
        require(!applied[policyId][msg.sender], "one shot per policy"); // 探针防护
        require(msg.sender != policies[policyId].lender, "lender cannot self-apply");
        applied[policyId][msg.sender] = true;

        Policy storage p = policies[policyId];
        euint64 income = FHE.fromExternal(encIncome, inputProof);
        euint64 debt = FHE.fromExternal(encDebt, inputProof);
        euint64 collateral = FHE.fromExternal(encCollateral, inputProof);
        euint64 requested = FHE.fromExternal(encRequested, inputProof);
        // 输入句柄只授借款人本人（可选回看），绝不授贷方；不落存储
        FHE.allow(income, msg.sender);
        FHE.allow(debt, msg.sender);
        FHE.allow(collateral, msg.sender);
        FHE.allow(requested, msg.sender);

        // 无除法：交叉相乘（复检 #7/#8/#9）
        ebool okIncome = FHE.ge(income, p.minIncome);
        ebool okDti = FHE.le(FHE.mul(debt, BPS), FHE.mul(income, p.maxDtiBps));
        ebool okCoverage = FHE.ge(FHE.mul(collateral, BPS), FHE.mul(requested, p.minCoverageBps));
        // Range-gate EVERY multiplication operand: an ungated debt/collateral
        // or bps threshold near 2^64 wraps the product and can fake a pass.
        // The muls above still compute (FHE has no branch), but `approved`
        // ANDs this gate, so a wrapped product can never approve.
        ebool okRange = FHE.and(
            FHE.and(FHE.le(income, MAX_CENTS), FHE.gt(income, 0)),
            FHE.and(
                FHE.and(FHE.le(debt, MAX_CENTS), FHE.le(collateral, MAX_CENTS)),
                FHE.and(
                    FHE.and(FHE.le(requested, MAX_CENTS), FHE.gt(requested, 0)),
                    FHE.and(
                        FHE.and(FHE.le(p.minIncome, MAX_CENTS), FHE.le(p.maxDtiBps, BPS)),
                        FHE.le(p.minCoverageBps, 50_000) // coverage cap 500%
                    )
                )
            )
        );
        ebool approved = FHE.and(FHE.and(okIncome, okDti), FHE.and(okCoverage, okRange));

        // 分档：以申请额相对收入的倍数粗分（select 链，无密文分支，复检 #10）
        euint64 tierIfApproved = FHE.select(
            FHE.le(requested, income), FHE.asEuint64(3),
            FHE.select(FHE.le(requested, FHE.mul(income, 3)), FHE.asEuint64(2), FHE.asEuint64(1))
        );
        euint64 tier = FHE.select(approved, tierIfApproved, FHE.asEuint64(0));

        Application storage a = applications.push();
        a.borrower = msg.sender;
        a.policyId = policyId;
        a.tier = tier;
        a.decided = true;
        // 结果只授双方；永不 makePubliclyDecryptable（复检 #11）
        FHE.allowThis(a.tier);
        FHE.allow(a.tier, msg.sender);
        FHE.allow(a.tier, p.lender);

        applicationId = applications.length - 1;
        emit ApplicationDecided(applicationId, policyId);
    }
    // TODO: attestor 接口（核验方签名绑定 borrower+expiry+nonce）— MVP 只留接口说明

    // Public-array getters expose no length, and the frontend needs the
    // tier handle to user-decrypt; the handle itself is not secret (the
    // ACL above decides who can decrypt it), so plain views are safe.
    function policyCount() external view returns (uint256) { return policies.length; }
    function applicationCount() external view returns (uint256) { return applications.length; }
    function getTierHandle(uint256 applicationId) external view returns (euint64) {
        require(applicationId < applications.length, "no application");
        return applications[applicationId].tier;
    }
}
