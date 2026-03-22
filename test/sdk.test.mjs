import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  BrowserSdkError,
  ProviderNotFoundError,
  hasDilithiaProvider,
  getDilithiaProvider,
  connect,
  requestPermissions,
  permissions,
  disconnect,
  switchChain,
  addChain,
  getPublicKey,
  accounts,
  signMessage,
  buildOwnershipProof,
  signPayload,
  sendTransaction,
  callContract,
  transfer,
  on,
  shieldedDeposit,
  shieldedWithdraw,
  shieldedComplianceProof,
  registerName,
  renewName,
  transferName,
  setNameTarget,
  setNameRecord,
  releaseName,
  registerSchema,
  issueCredential,
  revokeCredential,
  createMultisig,
  proposeTx,
  approveMultisigTx,
  executeMultisigTx,
  revokeMultisigApproval,
  addMultisigSigner,
  removeMultisigSigner,
  proveAgeOver,
  verifyAgeOver,
  proveBalanceAbove,
  verifyBalanceAbove,
  proveTransfer,
  verifyTransfer,
  WalletClient,
  createWalletClient,
  ChainClient,
  createChainClient,
} from "../dist/index.js";

const QSC_RS_FIXTURES = JSON.parse(
  readFileSync(new URL("./fixtures/qsc-rs-responses.json", import.meta.url), "utf8"),
);

// ═══════════════════════════════════════════════════════════════════════
// LAYER 1: WALLET TESTS
// ═══════════════════════════════════════════════════════════════════════

// ── Mock Provider ────────────────────────────────────────────────────

function installMockProvider() {
  const listeners = new Map();
  globalThis.window = {
    dilithia: {
      isDilithia: true,
      providerVersion: "0.1.0",
      supportedMethods: ["dilithia_connect"],
      request: async ({ method, params = {} }) => {
        switch (method) {
          case "dilithia_connect":
            return {
              address: "dili1abc",
              publicKey: "pk_mldsa65_abc123",
              networkId: "dilithia-devnet",
              networkLabel: "Dilithia Devnet",
              permissions: params.permissions ?? [],
              chainId: "dilithia-devnet-local",
              rpcUrl: "http://127.0.0.1:8000/rpc",
              mode: "mldsa65",
            };
          case "dilithia_requestPermissions":
            return params.permissions ?? [];
          case "dilithia_permissions":
            return ["dilithia_signPayload", "dilithia_sendTransaction"];
          case "dilithia_disconnect":
            return undefined;
          case "dilithia_switchChain":
            return {
              address: "dili1abc",
              publicKey: "pk_mldsa65_abc123",
              networkId: "dilithia-testnet",
              networkLabel: "Dilithia Testnet",
              permissions: [],
              chainId: params.chainId,
              rpcUrl: "http://127.0.0.1:9000/rpc",
              mode: "mldsa65",
            };
          case "dilithia_addChain":
            return undefined;
          case "dilithia_getPublicKey":
            return "pk_mldsa65_abc123";
          case "dilithia_accounts":
            return ["dili1abc", "dili1def"];
          case "dilithia_signMessage":
            return {
              algorithm: "mldsa65",
              address: "dili1abc",
              publicKey: "pk_mldsa65_abc123",
              message: params.message,
              signature: "sig_mldsa65_deadbeef",
            };
          case "dilithia_buildOwnershipProof":
            return {
              kind: "dilithia.ownership_proof",
              challenge: params.challenge,
              address: "dili1abc",
              signature: "sig_proof_abc",
            };
          case "dilithia_signPayload":
            return {
              algorithm: "mldsa65",
              address: "dili1abc",
              publicKey: "pk_mldsa65_abc123",
              signature: "sig_payload_abc",
              payload: params.payload,
              payload_json: JSON.stringify(params.payload),
            };
          case "dilithia_sendTransaction":
            return {
              accepted: true,
              txHash: "tx_hash_abc123",
            };
          case "dilithia_callContract":
            return {
              accepted: true,
              txHash: "tx_call_abc123",
            };
          case "dilithia_shieldedDeposit":
            return {
              commitment: "commit_poseidon_abc",
              txHash: "tx_shield_dep_1",
            };
          case "dilithia_shieldedWithdraw":
            return {
              nullifier: "null_abc123",
              proof: "stark_proof_abc",
              txHash: "tx_shield_wd_1",
            };
          case "dilithia_shieldedComplianceProof":
            return {
              proof: "compliance_proof_abc",
              publicInputs: "inputs_abc",
            };
          case "dilithia_proveAgeOver":
            return {
              proof: "age_proof_hex",
              commitment: "age_commit_hex",
              min: params.minAge,
              max: 200,
              domainTag: 1,
            };
          case "dilithia_verifyAgeOver":
            return params.proofHex === "age_proof_hex";
          case "dilithia_proveBalanceAbove":
            return {
              proof: "bal_proof_hex",
              commitment: "bal_commit_hex",
              min: params.minBalance,
              max: params.maxBalance,
              domainTag: 2,
            };
          case "dilithia_verifyBalanceAbove":
            return params.proofHex === "bal_proof_hex";
          case "dilithia_proveTransfer":
            return {
              proof: "xfer_proof_hex",
              senderPre: params.senderPre,
              receiverPre: params.receiverPre,
              senderPost: params.senderPre - params.amount,
              receiverPost: params.receiverPre + params.amount,
            };
          case "dilithia_verifyTransfer":
            return params.proofHex === "xfer_proof_hex";
          default:
            throw new Error(`unexpected method ${method}`);
        }
      },
      on(eventName, handler) {
        const handlers = listeners.get(eventName) ?? new Set();
        handlers.add(handler);
        listeners.set(eventName, handlers);
        return () => handlers.delete(handler);
      },
      removeListener(eventName, handler) {
        listeners.get(eventName)?.delete(handler);
      },
    },
  };
  return listeners;
}

function removeMockProvider() {
  if (typeof globalThis.window !== "undefined") {
    delete globalThis.window.dilithia;
  }
}

// ── Provider Detection ───────────────────────────────────────────────

test("hasDilithiaProvider returns true when provider is installed", () => {
  installMockProvider();
  assert.equal(hasDilithiaProvider(), true);
});

test("hasDilithiaProvider returns false when provider is missing", () => {
  removeMockProvider();
  assert.equal(hasDilithiaProvider(), false);
});

test("getDilithiaProvider returns provider when installed", () => {
  installMockProvider();
  const provider = getDilithiaProvider();
  assert.equal(provider.isDilithia, true);
  assert.equal(provider.providerVersion, "0.1.0");
});

test("getDilithiaProvider throws when provider is missing", () => {
  removeMockProvider();
  assert.throws(() => getDilithiaProvider(), {
    message: /Dilithia Wallet provider not found/,
    name: "ProviderNotFoundError",
  });
});

test("createWalletClient returns a WalletClient instance", () => {
  const client = createWalletClient();
  assert.ok(client instanceof WalletClient);
});

// ── Connection & Permissions ─────────────────────────────────────────

test("connect without permissions returns default result", async () => {
  installMockProvider();
  const result = await connect();
  assert.equal(result.address, "dili1abc");
  assert.equal(result.networkId, "dilithia-devnet");
  assert.equal(result.chainId, "dilithia-devnet-local");
  assert.equal(result.mode, "mldsa65");
  assert.deepEqual(result.permissions, []);
});

test("connect with permissions passes them through", async () => {
  installMockProvider();
  const result = await connect(["dilithia_signPayload", "dilithia_sendTransaction"]);
  assert.deepEqual(result.permissions, ["dilithia_signPayload", "dilithia_sendTransaction"]);
});

test("requestPermissions returns granted permissions", async () => {
  installMockProvider();
  const granted = await requestPermissions(["dilithia_signPayload"]);
  assert.deepEqual(granted, ["dilithia_signPayload"]);
});

test("permissions returns current permissions", async () => {
  installMockProvider();
  const perms = await permissions();
  assert.deepEqual(perms, ["dilithia_signPayload", "dilithia_sendTransaction"]);
});

test("disconnect resolves without error", async () => {
  installMockProvider();
  await assert.doesNotReject(() => disconnect());
});

test("switchChain returns connection result with new chainId", async () => {
  installMockProvider();
  const result = await switchChain("dilithia-testnet-1");
  assert.equal(result.chainId, "dilithia-testnet-1");
  assert.equal(result.networkId, "dilithia-testnet");
});

test("addChain resolves without error", async () => {
  installMockProvider();
  await assert.doesNotReject(() =>
    addChain({
      chainId: "dilithia-custom-1",
      rpcUrl: "http://localhost:3000/rpc",
      networkLabel: "Custom Net",
    }),
  );
});

// ── Account Info ─────────────────────────────────────────────────────

test("getPublicKey returns the public key string", async () => {
  installMockProvider();
  const pk = await getPublicKey();
  assert.equal(pk, "pk_mldsa65_abc123");
});

test("accounts returns list of addresses", async () => {
  installMockProvider();
  const accts = await accounts();
  assert.deepEqual(accts, ["dili1abc", "dili1def"]);
});

// ── Signing ──────────────────────────────────────────────────────────

test("signMessage returns signed message with algorithm", async () => {
  installMockProvider();
  const signed = await signMessage("hello world");
  assert.equal(signed.message, "hello world");
  assert.equal(signed.algorithm, "mldsa65");
  assert.equal(signed.address, "dili1abc");
  assert.equal(signed.publicKey, "pk_mldsa65_abc123");
  assert.equal(signed.signature, "sig_mldsa65_deadbeef");
});

test("buildOwnershipProof returns proof with challenge", async () => {
  installMockProvider();
  const proof = await buildOwnershipProof("challenge-xyz");
  assert.equal(proof.kind, "dilithia.ownership_proof");
  assert.equal(proof.challenge, "challenge-xyz");
});

test("signPayload without paymaster signs the payload", async () => {
  installMockProvider();
  const signed = await signPayload({ action: "mint", amount: 100 });
  assert.equal(signed.algorithm, "mldsa65");
  assert.deepEqual(signed.payload, { action: "mint", amount: 100 });
  assert.equal(signed.payload_json, JSON.stringify({ action: "mint", amount: 100 }));
  assert.equal(signed.signature, "sig_payload_abc");
});

test("signPayload with paymaster includes paymaster in request", async () => {
  installMockProvider();
  const signed = await signPayload({ action: "mint" }, { paymaster: "dili1sponsor" });
  assert.equal(signed.algorithm, "mldsa65");
  assert.deepEqual(signed.payload, { action: "mint" });
});

// ── Transactions ─────────────────────────────────────────────────────

test("sendTransaction without paymaster returns accepted result", async () => {
  installMockProvider();
  const result = await sendTransaction({ to: "dili1dest", value: 500 });
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_hash_abc123");
});

test("sendTransaction with paymaster passes paymaster through", async () => {
  installMockProvider();
  const result = await sendTransaction({ to: "dili1dest" }, { paymaster: "dili1sponsor" });
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_hash_abc123");
});

test("callContract without paymaster returns transaction result", async () => {
  installMockProvider();
  const result = await callContract("dili1token", "mint", { amount: 100 });
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

test("callContract with paymaster passes paymaster through", async () => {
  installMockProvider();
  const result = await callContract("dili1token", "mint", { amount: 100 }, { paymaster: "dili1sponsor" });
  assert.equal(result.accepted, true);
});

test("transfer without paymaster delegates to callContract", async () => {
  installMockProvider();
  const result = await transfer("dili1dest", 500);
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

test("transfer with paymaster passes paymaster through", async () => {
  installMockProvider();
  const result = await transfer("dili1dest", 500, { paymaster: "dili1sponsor" });
  assert.equal(result.accepted, true);
});

// ── Events ───────────────────────────────────────────────────────────

test("on subscribes to events and returns unsubscribe function", () => {
  const listeners = installMockProvider();
  let seen = null;
  const unsubscribe = on("chainChanged", (detail) => {
    seen = detail;
  });

  listeners.get("chainChanged").forEach((handler) => handler("dilithia-next"));
  assert.equal(seen, "dilithia-next");

  unsubscribe();
  assert.equal(listeners.get("chainChanged").size, 0);
});

test("on supports multiple event types", () => {
  const listeners = installMockProvider();
  let accountSeen = null;
  let disconnectSeen = null;

  on("accountsChanged", (detail) => {
    accountSeen = detail;
  });
  on("disconnect", (detail) => {
    disconnectSeen = detail;
  });

  listeners.get("accountsChanged").forEach((h) => h(["dili1new"]));
  listeners.get("disconnect").forEach((h) => h("user_initiated"));

  assert.deepEqual(accountSeen, ["dili1new"]);
  assert.equal(disconnectSeen, "user_initiated");
});

// ── Shielded Pool (ZK) ──────────────────────────────────────────────

test("shieldedDeposit without paymaster returns commitment and txHash", async () => {
  installMockProvider();
  const result = await shieldedDeposit(1000);
  assert.equal(result.commitment, "commit_poseidon_abc");
  assert.equal(result.txHash, "tx_shield_dep_1");
});

test("shieldedDeposit with paymaster passes paymaster through", async () => {
  installMockProvider();
  const result = await shieldedDeposit(1000, { paymaster: "dili1sponsor" });
  assert.equal(result.commitment, "commit_poseidon_abc");
  assert.equal(result.txHash, "tx_shield_dep_1");
});

test("shieldedWithdraw without paymaster returns nullifier, proof, txHash", async () => {
  installMockProvider();
  const result = await shieldedWithdraw(0, 500, "dili1recipient");
  assert.equal(result.nullifier, "null_abc123");
  assert.equal(result.proof, "stark_proof_abc");
  assert.equal(result.txHash, "tx_shield_wd_1");
});

test("shieldedWithdraw with paymaster passes paymaster through", async () => {
  installMockProvider();
  const result = await shieldedWithdraw(0, 500, "dili1recipient", { paymaster: "dili1sponsor" });
  assert.equal(result.nullifier, "null_abc123");
  assert.equal(result.txHash, "tx_shield_wd_1");
});

test("shieldedComplianceProof returns proof and public inputs", async () => {
  installMockProvider();
  const result = await shieldedComplianceProof("not_on_sanctions", { jurisdiction: "US" });
  assert.equal(result.proof, "compliance_proof_abc");
  assert.equal(result.publicInputs, "inputs_abc");
});

// ── Layer 1 Error Cases ─────────────────────────────────────────────

test("connect throws when provider is not available", async () => {
  removeMockProvider();
  await assert.rejects(() => connect(), {
    message: /Dilithia Wallet provider not found/,
    name: "ProviderNotFoundError",
  });
});

test("sendTransaction throws when provider is not available", async () => {
  removeMockProvider();
  await assert.rejects(() => sendTransaction({ to: "dili1dest" }), {
    message: /Dilithia Wallet provider not found/,
    name: "ProviderNotFoundError",
  });
});

test("on throws when provider is not available", () => {
  removeMockProvider();
  assert.throws(() => on("chainChanged", () => {}), {
    message: /Dilithia Wallet provider not found/,
    name: "ProviderNotFoundError",
  });
});

test("shieldedDeposit throws when provider is not available", async () => {
  removeMockProvider();
  await assert.rejects(() => shieldedDeposit(1000), {
    message: /Dilithia Wallet provider not found/,
    name: "ProviderNotFoundError",
  });
});

// ═══════════════════════════════════════════════════════════════════════
// LAYER 2: CHAIN CLIENT TESTS
// ═══════════════════════════════════════════════════════════════════════

const RPC_URL = "http://127.0.0.1:8000/rpc";
const BASE_URL = "http://127.0.0.1:8000";

function installMockFetch(handler) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const result = await handler(String(url), init);
    return result;
  };
  return () => {
    globalThis.fetch = originalFetch;
  };
}

function jsonResponse(data, ok = true, status = 200) {
  return {
    ok,
    status,
    json: async () => data,
    text: async () => JSON.stringify(data),
  };
}

function textResponse(text, ok = false, status = 404) {
  return {
    ok,
    status,
    json: async () => { throw new Error("not json"); },
    text: async () => text,
  };
}

// ── Construction ─────────────────────────────────────────────────────

test("createChainClient returns a ChainClient instance", () => {
  const client = createChainClient(RPC_URL);
  assert.ok(client instanceof ChainClient);
});

test("ChainClient strips trailing slashes from rpcUrl", () => {
  const client = new ChainClient("http://127.0.0.1:8000/rpc///");
  assert.equal(client.rpcUrl, "http://127.0.0.1:8000/rpc");
});

test("ChainClient derives baseUrl from rpcUrl", () => {
  const client = new ChainClient(RPC_URL);
  assert.equal(client.baseUrl, BASE_URL);
});

// ── getBalance ───────────────────────────────────────────────────────

test("ChainClient.getBalance fetches balance via GET", async () => {
  const restore = installMockFetch(async (url) => {
    if (url === `${BASE_URL}/balance/dili1abc`) {
      return jsonResponse({ balance: "1000000", address: "dili1abc" });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const bal = await client.getBalance("dili1abc");
    assert.equal(bal.balance, "1000000");
    assert.equal(bal.address, "dili1abc");
  } finally {
    restore();
  }
});

// ── getNonce ─────────────────────────────────────────────────────────

test("ChainClient.getNonce fetches and normalizes nonce via GET", async () => {
  const restore = installMockFetch(async (url) => {
    if (url === `${BASE_URL}/nonce/dili1abc`) {
      return jsonResponse({ next_nonce: 7 });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const nonce = await client.getNonce("dili1abc");
    assert.equal(nonce, 7);
  } finally {
    restore();
  }
});

// ── getNetworkInfo ───────────────────────────────────────────────────

test("ChainClient.getNetworkInfo calls qsc_head RPC and returns info", async () => {
  const restore = installMockFetch(async (url, init) => {
    if (url === RPC_URL && init?.method === "POST") {
      const body = JSON.parse(init.body);
      if (body.method === "qsc_head") {
        return jsonResponse({
          jsonrpc: "2.0",
          id: 1,
          result: QSC_RS_FIXTURES.head,
        });
      }
      if (body.method === "qsc_chain") {
        return jsonResponse({
          jsonrpc: "2.0",
          id: 1,
          result: QSC_RS_FIXTURES.chain,
        });
      }
      if (body.method === "qsc_baseFee") {
        return jsonResponse({
          jsonrpc: "2.0",
          id: 1,
          result: QSC_RS_FIXTURES.baseFee,
        });
      }
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const info = await client.getNetworkInfo();
    assert.equal(info.chainId, "dilithia-devnet-local");
    assert.equal(info.blockHeight, 42000);
    assert.equal(info.baseFee, 100);
    assert.equal(info.networkId, "dilithia-devnet-local");
    assert.equal(info.networkLabel, null);
  } finally {
    restore();
  }
});

// ── chainId ──────────────────────────────────────────────────────────

test("ChainClient.chainId returns chainId from getNetworkInfo", async () => {
  const restore = installMockFetch(async (url, init) => {
    if (url === RPC_URL && init?.method === "POST") {
      const body = JSON.parse(init.body);
      if (body.method === "qsc_head") {
        return jsonResponse({
          jsonrpc: "2.0",
          id: 1,
          result: {
            height: 42000,
            base_fee: 95,
          },
        });
      }
      if (body.method === "qsc_chain") {
        return jsonResponse({
          jsonrpc: "2.0",
          id: 1,
          result: {
            chain_id: "dilithia-devnet-local",
          },
        });
      }
      if (body.method === "qsc_baseFee") {
        return jsonResponse({
          jsonrpc: "2.0",
          id: 1,
          result: {
            base_fee: 100,
          },
        });
      }
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const id = await client.chainId();
    assert.equal(id, "dilithia-devnet-local");
  } finally {
    restore();
  }
});

// ── queryContract ────────────────────────────────────────────────────

test("ChainClient.queryContract fetches via GET with encoded params", async () => {
  let capturedUrl = null;
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`)) {
      capturedUrl = url;
      return jsonResponse({ ok: true, result: { value: 42, contract: "dili1token", method: "balanceOf" } });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const result = await client.queryContract("dili1token", "balanceOf", { owner: "dili1abc" });
    assert.equal(result.value, 42);
    assert.equal(result.contract, "dili1token");
    assert.equal(result.method, "balanceOf");
    assert.ok(capturedUrl.includes("contract=dili1token"));
    assert.ok(capturedUrl.includes("method=balanceOf"));
  } finally {
    restore();
  }
});

// ── simulateCall ─────────────────────────────────────────────────────

test("ChainClient.simulateCall sends qsc_simulate RPC", async () => {
  const restore = installMockFetch(async (url, init) => {
    if (url === RPC_URL && init?.method === "POST") {
      const body = JSON.parse(init.body);
      if (body.method === "qsc_simulate") {
        return jsonResponse({
          jsonrpc: "2.0",
          id: 1,
          result: { success: true, gas_used: 12500 },
        });
      }
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const result = await client.simulateCall({ to: "dili1contract", method: "ping" });
    assert.equal(result.success, true);
    assert.equal(result.gas_used, 12500);
  } finally {
    restore();
  }
});

// ── estimateGas ──────────────────────────────────────────────────────

test("ChainClient.estimateGas sends qsc_estimateGas RPC", async () => {
  const restore = installMockFetch(async (url, init) => {
    if (url === RPC_URL && init?.method === "POST") {
      const body = JSON.parse(init.body);
      if (body.method === "qsc_gasEstimate") {
        return jsonResponse({
          jsonrpc: "2.0",
          id: 1,
          result: { gas_limit: 50000, base_fee: 100, estimated_cost: 5000000 },
        });
      }
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const est = await client.estimateGas({ to: "dili1contract", method: "transfer" });
    assert.equal(est.gasLimit, 50000);
    assert.equal(est.baseFee, 100);
    assert.equal(est.estimatedCost, 5000000);
  } finally {
    restore();
  }
});

// ── getReceipt ───────────────────────────────────────────────────────

test("ChainClient.getReceipt fetches receipt via GET", async () => {
  const restore = installMockFetch(async (url) => {
    if (url === `${BASE_URL}/receipt/tx_abc`) {
      return jsonResponse({
        ...QSC_RS_FIXTURES.receipt_snake_case,
        tx_hash: "tx_abc",
      });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const receipt = await client.getReceipt("tx_abc");
    assert.equal(receipt.txHash, "tx_abc");
    assert.equal(receipt.blockHeight, 42001);
    assert.equal(receipt.status, "confirmed");
    assert.equal(receipt.gasUsed, 21000);
    assert.equal(receipt.feePaid, 2100000);
  } finally {
    restore();
  }
});

test("ChainClient.getReceipt normalizes camelCase receipt payloads", async () => {
  const restore = installMockFetch(async (url) => {
    if (url === `${BASE_URL}/receipt/tx_fixture_2`) {
      return jsonResponse(QSC_RS_FIXTURES.receipt_camel_case);
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const receipt = await client.getReceipt("tx_fixture_2");
    assert.equal(receipt.txHash, "tx_fixture_2");
    assert.equal(receipt.blockHeight, 42002);
    assert.equal(receipt.status, "reverted");
    assert.equal(receipt.gasUsed, 31000);
    assert.equal(receipt.feePaid, 3100000);
    assert.equal(receipt.error, "execution reverted");
  } finally {
    restore();
  }
});

// ── waitForReceipt ───────────────────────────────────────────────────

test("ChainClient.waitForReceipt returns receipt on first attempt", async () => {
  const restore = installMockFetch(async (url) => {
    if (url === `${BASE_URL}/receipt/tx_abc`) {
      return jsonResponse({
        tx_hash: "tx_abc",
        block_height: 42001,
        status: "confirmed",
      });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const receipt = await client.waitForReceipt("tx_abc", 3, 10);
    assert.equal(receipt.txHash, "tx_abc");
    assert.equal(receipt.status, "confirmed");
  } finally {
    restore();
  }
});

test("ChainClient.waitForReceipt retries then succeeds", async () => {
  let attempts = 0;
  const restore = installMockFetch(async (url) => {
    if (url === `${BASE_URL}/receipt/tx_pending`) {
      attempts++;
      if (attempts < 3) {
        return textResponse("not found", false, 404);
      }
      return jsonResponse({
        tx_hash: "tx_pending",
        block_height: 42002,
        status: "confirmed",
      });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const receipt = await client.waitForReceipt("tx_pending", 5, 10);
    assert.equal(receipt.txHash, "tx_pending");
    assert.equal(receipt.status, "confirmed");
    assert.equal(attempts, 3);
  } finally {
    restore();
  }
});

test("ChainClient.waitForReceipt throws after max attempts", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.includes("/receipt/")) {
      return textResponse("not found", false, 404);
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    await assert.rejects(() => client.waitForReceipt("tx_missing", 2, 10), {
      message: /Receipt not found after 2 attempts for tx tx_missing/,
    });
  } finally {
    restore();
  }
});

// ── getTransactionHistory ────────────────────────────────────────────

test("ChainClient.getTransactionHistory returns a page of tx hashes", async () => {
  let capturedUrl = null;
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/address/dili1abc/txs?`)) {
      capturedUrl = url;
      return jsonResponse({
        ...QSC_RS_FIXTURES.address_txs,
        address: "dili1abc",
        tx_hashes: ["tx_hist_1", "tx_hist_2"],
        next_cursor: 2,
      });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const history = await client.getTransactionHistory("dili1abc");
    assert.equal(history.address, "dili1abc");
    assert.equal(history.count, 2);
    assert.equal(history.nextCursor, 2);
    assert.deepEqual(history.txHashes, ["tx_hist_1", "tx_hist_2"]);
    assert.ok(capturedUrl.includes("limit=20"));
    assert.ok(capturedUrl.includes("cursor=0"));
  } finally {
    restore();
  }
});

test("ChainClient.queryContract handles qsc-rs ok/result envelopes", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`)) {
      return jsonResponse(QSC_RS_FIXTURES.query_ok_envelope);
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const result = await client.queryContract("token", "balance_of", {
      owner: "dili1fixture",
    });
    assert.deepEqual(result, QSC_RS_FIXTURES.query_ok_envelope.result);
  } finally {
    restore();
  }
});

test("ChainClient.queryContract also accepts raw payload responses", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`)) {
      return jsonResponse(QSC_RS_FIXTURES.query_raw_payload);
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const result = await client.queryContract("shielded", "commitment_root");
    assert.deepEqual(result, QSC_RS_FIXTURES.query_raw_payload);
  } finally {
    restore();
  }
});

test("ChainClient compatibility fixture matches qsc-rs response shapes", async () => {
  const restore = installMockFetch(async (url, init) => {
    if (url === RPC_URL && init?.method === "POST") {
      const body = JSON.parse(init.body);
      if (body.method === "qsc_head") {
        return jsonResponse({ jsonrpc: "2.0", id: 1, result: QSC_RS_FIXTURES.head });
      }
      if (body.method === "qsc_chain") {
        return jsonResponse({ jsonrpc: "2.0", id: 1, result: QSC_RS_FIXTURES.chain });
      }
      if (body.method === "qsc_baseFee") {
        return jsonResponse({ jsonrpc: "2.0", id: 1, result: QSC_RS_FIXTURES.baseFee });
      }
      if (body.method === "qsc_gasEstimate") {
        return jsonResponse({ jsonrpc: "2.0", id: 1, result: QSC_RS_FIXTURES.gas_estimate });
      }
    }
    if (url === `${BASE_URL}/receipt/tx_fixture_1`) {
      return jsonResponse(QSC_RS_FIXTURES.receipt_snake_case);
    }
    if (url === `${BASE_URL}/address/dili1fixture/txs?limit=25&cursor=7`) {
      return jsonResponse(QSC_RS_FIXTURES.address_txs);
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const [network, estimate, receipt, history] = await Promise.all([
      client.getNetworkInfo(),
      client.estimateGas(),
      client.getReceipt("tx_fixture_1"),
      client.getTransactionHistory("dili1fixture", 25, 7),
    ]);

    assert.equal(network.chainId, "dilithia-devnet-local");
    assert.equal(network.blockHeight, 42000);
    assert.equal(network.baseFee, 100);
    assert.deepEqual(estimate, {
      gasLimit: 50000,
      baseFee: 100,
      estimatedCost: 5000000,
    });
    assert.equal(receipt.txHash, "tx_fixture_1");
    assert.deepEqual(history.txHashes, ["tx_a", "tx_b"]);
    assert.equal(history.nextCursor, 12);
  } finally {
    restore();
  }
});

test("ChainClient.getTransactionHistory respects limit and offset", async () => {
  let capturedUrl = null;
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/address/dili1abc/txs?`)) {
      capturedUrl = url;
      return jsonResponse({ address: "dili1abc", tx_hashes: ["tx_hist_3"], count: 1, next_cursor: 6 });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const page = await client.getTransactionHistory("dili1abc", 10, 5);
    assert.equal(page.nextCursor, 6);
    assert.ok(capturedUrl.includes("limit=10"));
    assert.ok(capturedUrl.includes("cursor=5"));
  } finally {
    restore();
  }
});

// ── getCommitmentRoot ────────────────────────────────────────────────

test("ChainClient.getCommitmentRoot queries shielded contract", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`)) {
      assert.ok(url.includes("contract=shielded"));
      assert.ok(url.includes("method=commitment_root"));
      return jsonResponse({ root: "root_abc123" });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const root = await client.getCommitmentRoot();
    assert.equal(root, "root_abc123");
  } finally {
    restore();
  }
});

// ── isNullifierSpent ─────────────────────────────────────────────────

test("ChainClient.isNullifierSpent returns true when spent", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`)) {
      assert.ok(url.includes("contract=shielded"));
      assert.ok(url.includes("method=is_nullifier_spent"));
      return jsonResponse({ spent: true });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const spent = await client.isNullifierSpent("null_abc123");
    assert.equal(spent, true);
  } finally {
    restore();
  }
});

test("ChainClient.isNullifierSpent returns false when not spent", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`)) {
      return jsonResponse({ spent: false });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const spent = await client.isNullifierSpent("null_xyz");
    assert.equal(spent, false);
  } finally {
    restore();
  }
});

// ── Layer 2 Error Cases ─────────────────────────────────────────────

test("ChainClient.rpc throws on JSON-RPC error response", async () => {
  const restore = installMockFetch(async (url, init) => {
    if (url === RPC_URL && init?.method === "POST") {
      return jsonResponse({
        jsonrpc: "2.0",
        id: 1,
        error: { code: -32601, message: "Method not found" },
      });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    await assert.rejects(
      () => client.simulateCall({ to: "dili1x" }),
      (error) => error instanceof BrowserSdkError && /Method not found/.test(error.message),
    );
  } finally {
    restore();
  }
});

test("ChainClient.get throws on non-ok HTTP response", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.includes("/balance/")) {
      return textResponse("account not found", false, 404);
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    await assert.rejects(() => client.getBalance("dili1unknown"), {
      message: /HTTP 404: account not found/,
    });
  } finally {
    restore();
  }
});

test("ChainClient.get throws on HTTP 500", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.includes("/nonce/")) {
      return textResponse("internal server error", false, 500);
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    await assert.rejects(() => client.getNonce("dili1abc"), {
      message: /HTTP 500: internal server error/,
    });
  } finally {
    restore();
  }
});

// ═══════════════════════════════════════════════════════════════════════
// LAYER 1: NAME SERVICE & CREDENTIAL WALLET TESTS
// ═══════════════════════════════════════════════════════════════════════

// ── Name Service (mutations via wallet) ──────────────────────────────

test("registerName returns SubmittedTransaction", async () => {
  installMockProvider();
  const result = await registerName("alice");
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

test("renewName returns SubmittedTransaction", async () => {
  installMockProvider();
  const result = await renewName("alice");
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

test("transferName returns SubmittedTransaction", async () => {
  installMockProvider();
  const result = await transferName("alice", "dili1newowner");
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

test("setNameTarget returns SubmittedTransaction", async () => {
  installMockProvider();
  const result = await setNameTarget("alice", "dili1target");
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

test("setNameRecord returns SubmittedTransaction", async () => {
  installMockProvider();
  const result = await setNameRecord("alice", "display_name", "Alice");
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

test("releaseName returns SubmittedTransaction", async () => {
  installMockProvider();
  const result = await releaseName("alice");
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

// ── Credentials (mutations via wallet) ───────────────────────────────

test("registerSchema returns SubmittedTransaction", async () => {
  installMockProvider();
  const result = await registerSchema("KYC", "1.0", [{ name: "age", type: "u64" }]);
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

test("issueCredential returns SubmittedTransaction", async () => {
  installMockProvider();
  const result = await issueCredential("dili1holder", "0xschema", "0xabc");
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

test("revokeCredential returns SubmittedTransaction", async () => {
  installMockProvider();
  const result = await revokeCredential("0xabc");
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

// ═══════════════════════════════════════════════════════════════════════
// LAYER 2: NAME SERVICE & CREDENTIAL CHAIN CLIENT TESTS
// ═══════════════════════════════════════════════════════════════════════

// ── Name Service (read-only queries) ─────────────────────────────────

test("ChainClient.resolveName returns NameRecord", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`) && url.includes("contract=name_service") && url.includes("method=resolve")) {
      return jsonResponse({ name: "alice", address: "dili1abc" });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const record = await client.resolveName("alice");
    assert.equal(record.name, "alice");
    assert.equal(record.address, "dili1abc");
  } finally {
    restore();
  }
});

test("ChainClient.reverseResolveName returns NameRecord", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`) && url.includes("contract=name_service") && url.includes("method=reverse_resolve")) {
      return jsonResponse({ name: "alice", address: "dili1abc" });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const record = await client.reverseResolveName("dili1abc");
    assert.equal(record.name, "alice");
    assert.equal(record.address, "dili1abc");
  } finally {
    restore();
  }
});

test("ChainClient.isNameAvailable returns boolean", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`) && url.includes("contract=name_service") && url.includes("method=available")) {
      return jsonResponse({ available: true });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const available = await client.isNameAvailable("alice");
    assert.equal(available, true);
  } finally {
    restore();
  }
});

test("ChainClient.lookupName returns NameRecord", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`) && url.includes("contract=name_service") && url.includes("method=lookup")) {
      return jsonResponse({ name: "alice", address: "dili1abc", owner: "dili1abc", target: "dili1abc" });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const record = await client.lookupName("alice");
    assert.equal(record.name, "alice");
    assert.equal(record.address, "dili1abc");
    assert.equal(record.owner, "dili1abc");
    assert.equal(record.target, "dili1abc");
  } finally {
    restore();
  }
});

test("ChainClient.getNameRecords returns Record<string, string>", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`) && url.includes("contract=name_service") && url.includes("method=get_records")) {
      return jsonResponse({ records: { display_name: "Alice", bio: "Builder" } });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const records = await client.getNameRecords("alice");
    assert.equal(records.display_name, "Alice");
    assert.equal(records.bio, "Builder");
  } finally {
    restore();
  }
});

test("ChainClient.getNamesByOwner returns NameRecord[]", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`) && url.includes("contract=name_service") && url.includes("method=names_by_owner")) {
      return jsonResponse({ names: [{ name: "alice", address: "dili1abc" }] });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const names = await client.getNamesByOwner("dili1abc");
    assert.equal(names.length, 1);
    assert.equal(names[0].name, "alice");
    assert.equal(names[0].address, "dili1abc");
  } finally {
    restore();
  }
});

test("ChainClient.getRegistrationCost returns RegistrationCost", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`) && url.includes("contract=name_service") && url.includes("method=registration_cost")) {
      return jsonResponse({ name: "alice", cost: 100, duration: 10000 });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const cost = await client.getRegistrationCost("alice");
    assert.equal(cost.name, "alice");
    assert.equal(cost.cost, 100);
    assert.equal(cost.duration, 10000);
  } finally {
    restore();
  }
});

// ── Credentials (read-only queries) ──────────────────────────────────

test("ChainClient.getCredential returns Credential", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`) && url.includes("contract=credential") && url.includes("method=get_credential")) {
      return jsonResponse({ commitment: "0xabc", issuer: "dili1issuer", holder: "dili1holder", schemaHash: "0xschema", status: "active" });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const cred = await client.getCredential("0xabc");
    assert.equal(cred.commitment, "0xabc");
    assert.equal(cred.issuer, "dili1issuer");
    assert.equal(cred.holder, "dili1holder");
    assert.equal(cred.schemaHash, "0xschema");
    assert.equal(cred.status, "active");
  } finally {
    restore();
  }
});

test("ChainClient.getSchema returns CredentialSchema", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`) && url.includes("contract=credential") && url.includes("method=get_schema")) {
      return jsonResponse({ name: "KYC", version: "1.0", attributes: [{ name: "age", type: "u64" }] });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const schema = await client.getSchema("0xschema");
    assert.equal(schema.name, "KYC");
    assert.equal(schema.version, "1.0");
    assert.equal(schema.attributes.length, 1);
    assert.equal(schema.attributes[0].name, "age");
    assert.equal(schema.attributes[0].type, "u64");
  } finally {
    restore();
  }
});

test("ChainClient.listCredentialsByHolder returns Credential[]", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`) && url.includes("contract=credential") && url.includes("method=list_by_holder")) {
      return jsonResponse({ credentials: [{ commitment: "0xabc", issuer: "dili1issuer", holder: "dili1holder", schemaHash: "0xschema", status: "active" }] });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const creds = await client.listCredentialsByHolder("dili1holder");
    assert.equal(creds.length, 1);
    assert.equal(creds[0].commitment, "0xabc");
    assert.equal(creds[0].issuer, "dili1issuer");
    assert.equal(creds[0].holder, "dili1holder");
    assert.equal(creds[0].status, "active");
  } finally {
    restore();
  }
});

test("ChainClient.listCredentialsByIssuer returns Credential[]", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`) && url.includes("contract=credential") && url.includes("method=list_by_issuer")) {
      return jsonResponse({ credentials: [] });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const creds = await client.listCredentialsByIssuer("dili1issuer");
    assert.equal(creds.length, 0);
  } finally {
    restore();
  }
});

// ── Credentials (verifyCredentialProof via wallet) ───────────────────

test("verifyCredentialProof returns TransactionResult", async () => {
  installMockProvider();
  const wallet = createWalletClient();
  const result = await wallet.verifyCredentialProof("0xcred", "0xschema", "0xproof");
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_hash_abc123");
});

// ═══════════════════════════════════════════════════════════════════════
// LAYER 1: ZK PREDICATE / TRANSFER PROOF TESTS (0.5.0)
// ═══════════════════════════════════════════════════════════════════════

test("proveAgeOver returns predicate proof result", async () => {
  installMockProvider();
  const result = await proveAgeOver(2000, 2026, 18, 42);
  assert.equal(result.proof, "age_proof_hex");
  assert.equal(result.commitment, "age_commit_hex");
  assert.equal(result.min, 18);
  assert.equal(result.domainTag, 1);
});

test("verifyAgeOver returns true for valid proof", async () => {
  installMockProvider();
  const valid = await verifyAgeOver("age_proof_hex", "age_commit_hex", 18);
  assert.equal(valid, true);
});

test("verifyAgeOver returns false for invalid proof", async () => {
  installMockProvider();
  const valid = await verifyAgeOver("bad_proof", "age_commit_hex", 18);
  assert.equal(valid, false);
});

test("proveBalanceAbove returns predicate proof result", async () => {
  installMockProvider();
  const result = await proveBalanceAbove(5000, 42, 1000, 100000);
  assert.equal(result.proof, "bal_proof_hex");
  assert.equal(result.commitment, "bal_commit_hex");
  assert.equal(result.min, 1000);
  assert.equal(result.max, 100000);
  assert.equal(result.domainTag, 2);
});

test("verifyBalanceAbove returns true for valid proof", async () => {
  installMockProvider();
  const valid = await verifyBalanceAbove("bal_proof_hex", "bal_commit_hex", 1000, 100000);
  assert.equal(valid, true);
});

test("verifyBalanceAbove returns false for invalid proof", async () => {
  installMockProvider();
  const valid = await verifyBalanceAbove("bad_proof", "bal_commit_hex", 1000, 100000);
  assert.equal(valid, false);
});

test("proveTransfer returns transfer proof result", async () => {
  installMockProvider();
  const result = await proveTransfer(1000, 500, 200);
  assert.equal(result.proof, "xfer_proof_hex");
  assert.equal(result.senderPre, 1000);
  assert.equal(result.receiverPre, 500);
  assert.equal(result.senderPost, 800);
  assert.equal(result.receiverPost, 700);
});

test("verifyTransfer returns true for valid proof", async () => {
  installMockProvider();
  const valid = await verifyTransfer("xfer_proof_hex", "{}");
  assert.equal(valid, true);
});

test("verifyTransfer returns false for invalid proof", async () => {
  installMockProvider();
  const valid = await verifyTransfer("bad_proof", "{}");
  assert.equal(valid, false);
});

test("WalletClient.proveAgeOver delegates to provider", async () => {
  installMockProvider();
  const wallet = createWalletClient();
  const result = await wallet.proveAgeOver(2000, 2026, 18, 42);
  assert.equal(result.proof, "age_proof_hex");
});

test("WalletClient.verifyAgeOver delegates to provider", async () => {
  installMockProvider();
  const wallet = createWalletClient();
  const valid = await wallet.verifyAgeOver("age_proof_hex", "age_commit_hex", 18);
  assert.equal(valid, true);
});

test("WalletClient.proveBalanceAbove delegates to provider", async () => {
  installMockProvider();
  const wallet = createWalletClient();
  const result = await wallet.proveBalanceAbove(5000, 42, 1000, 100000);
  assert.equal(result.proof, "bal_proof_hex");
});

test("WalletClient.verifyBalanceAbove delegates to provider", async () => {
  installMockProvider();
  const wallet = createWalletClient();
  const valid = await wallet.verifyBalanceAbove("bal_proof_hex", "bal_commit_hex", 1000, 100000);
  assert.equal(valid, true);
});

test("WalletClient.proveTransfer delegates to provider", async () => {
  installMockProvider();
  const wallet = createWalletClient();
  const result = await wallet.proveTransfer(1000, 500, 200);
  assert.equal(result.proof, "xfer_proof_hex");
});

test("WalletClient.verifyTransfer delegates to provider", async () => {
  installMockProvider();
  const wallet = createWalletClient();
  const valid = await wallet.verifyTransfer("xfer_proof_hex", "{}");
  assert.equal(valid, true);
});

// ═══════════════════════════════════════════════════════════════════════
// LAYER 1: MULTISIG WALLET TESTS
// ═══════════════════════════════════════════════════════════════════════

test("createMultisig returns TransactionResult", async () => {
  installMockProvider();
  const result = await createMultisig(["dili1a", "dili1b", "dili1c"], 2);
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

test("proposeTx returns TransactionResult", async () => {
  installMockProvider();
  const result = await proposeTx("dili1multisig", { to: "dili1dest", value: 100 });
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

test("approveMultisigTx returns TransactionResult", async () => {
  installMockProvider();
  const result = await approveMultisigTx("dili1multisig", 0);
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

test("executeMultisigTx returns TransactionResult", async () => {
  installMockProvider();
  const result = await executeMultisigTx("dili1multisig", 0);
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

test("revokeMultisigApproval returns TransactionResult", async () => {
  installMockProvider();
  const result = await revokeMultisigApproval("dili1multisig", 0);
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

test("addMultisigSigner returns TransactionResult", async () => {
  installMockProvider();
  const result = await addMultisigSigner("dili1multisig", "dili1newsigner");
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

test("removeMultisigSigner returns TransactionResult", async () => {
  installMockProvider();
  const result = await removeMultisigSigner("dili1multisig", "dili1oldsigner");
  assert.equal(result.accepted, true);
  assert.equal(result.txHash, "tx_call_abc123");
});

// ═══════════════════════════════════════════════════════════════════════
// LAYER 2: MULTISIG CHAIN CLIENT TESTS
// ═══════════════════════════════════════════════════════════════════════

test("ChainClient.getMultisigWallet returns MultisigWallet", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`) && url.includes("contract=multisig") && url.includes("method=wallet")) {
      return jsonResponse({ address: "dili1multisig", signers: ["dili1a", "dili1b"], threshold: 2, nonce: 0 });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const wallet = await client.getMultisigWallet("dili1multisig");
    assert.equal(wallet.address, "dili1multisig");
    assert.deepEqual(wallet.signers, ["dili1a", "dili1b"]);
    assert.equal(wallet.threshold, 2);
    assert.equal(wallet.nonce, 0);
  } finally {
    restore();
  }
});

test("ChainClient.getMultisigTx returns MultisigTx", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`) && url.includes("contract=multisig") && url.includes("method=pending_tx")) {
      return jsonResponse({ txId: 0, wallet: "dili1multisig", to: "dili1dest", value: 100, approvals: ["dili1a"], executed: false });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const tx = await client.getMultisigTx("dili1multisig", 0);
    assert.equal(tx.txId, 0);
    assert.equal(tx.wallet, "dili1multisig");
    assert.equal(tx.to, "dili1dest");
    assert.equal(tx.value, 100);
    assert.deepEqual(tx.approvals, ["dili1a"]);
    assert.equal(tx.executed, false);
  } finally {
    restore();
  }
});

test("ChainClient.listMultisigPendingTxs returns MultisigTx[]", async () => {
  const restore = installMockFetch(async (url) => {
    if (url.startsWith(`${BASE_URL}/query?`) && url.includes("contract=multisig") && url.includes("method=list_pending_txs")) {
      return jsonResponse({ transactions: [{ txId: 0, wallet: "dili1multisig", to: "dili1dest", value: 100, approvals: ["dili1a"], executed: false }] });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  try {
    const client = createChainClient(RPC_URL);
    const txs = await client.listMultisigPendingTxs("dili1multisig");
    assert.equal(txs.length, 1);
    assert.equal(txs[0].txId, 0);
    assert.equal(txs[0].wallet, "dili1multisig");
    assert.equal(txs[0].executed, false);
  } finally {
    restore();
  }
});
