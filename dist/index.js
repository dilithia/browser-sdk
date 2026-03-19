// ═══ LAYER 1: WALLET ═══════════════════════════════════════════════════

function requireProvider() {
  if (typeof window === "undefined" || !window.dilithia) {
    throw new Error("Dilithia Wallet provider not found. Install the Dilithia Wallet extension.");
  }
  return window.dilithia;
}

export function getDilithiaProvider() { return requireProvider(); }
export function hasDilithiaProvider() { return typeof window !== "undefined" && Boolean(window.dilithia && window.dilithia.isDilithia); }

// Connection
export async function connect(permissions) { return requireProvider().request({ method: "dilithia_connect", params: permissions ? { permissions } : {} }); }
export async function requestPermissions(permissions) { return requireProvider().request({ method: "dilithia_requestPermissions", params: { permissions } }); }
export async function permissions() { return requireProvider().request({ method: "dilithia_permissions" }); }
export async function disconnect() { await requireProvider().request({ method: "dilithia_disconnect" }); }
export async function switchChain(chainId) { return requireProvider().request({ method: "dilithia_switchChain", params: { chainId } }); }
export async function addChain(config) { await requireProvider().request({ method: "dilithia_addChain", params: config }); }

// Account (wallet-only)
export async function getPublicKey() { return requireProvider().request({ method: "dilithia_getPublicKey" }); }
export async function accounts() { return requireProvider().request({ method: "dilithia_accounts" }); }

// Signing
export async function signMessage(message) { return requireProvider().request({ method: "dilithia_signMessage", params: { message } }); }
export async function buildOwnershipProof(challenge) { return requireProvider().request({ method: "dilithia_buildOwnershipProof", params: { challenge } }); }
export async function signPayload(payload, options = {}) {
  const params = { payload };
  if (options.paymaster) params.paymaster = options.paymaster;
  return requireProvider().request({ method: "dilithia_signPayload", params });
}

// Transactions (sign + submit)
export async function sendTransaction(transaction, options = {}) {
  const params = { transaction };
  if (options.paymaster) params.paymaster = options.paymaster;
  return requireProvider().request({ method: "dilithia_sendTransaction", params });
}
export async function callContract(contract, method, args = {}, options = {}) {
  const params = { contract, method, args };
  if (options.paymaster) params.paymaster = options.paymaster;
  return requireProvider().request({ method: "dilithia_callContract", params });
}
export async function transfer(to, amount, options = {}) { return callContract("token", "transfer", { to, amount }, options); }

// Events
export function on(eventName, handler) { return requireProvider().on(eventName, handler); }

// Shielded (wallet generates proofs + signs)
export async function shieldedDeposit(amount, options = {}) {
  const params = { amount };
  if (options.paymaster) params.paymaster = options.paymaster;
  return requireProvider().request({ method: "dilithia_shieldedDeposit", params });
}
export async function shieldedWithdraw(commitmentIndex, amount, recipient, options = {}) {
  const params = { commitmentIndex, amount, recipient };
  if (options.paymaster) params.paymaster = options.paymaster;
  return requireProvider().request({ method: "dilithia_shieldedWithdraw", params });
}
export async function shieldedComplianceProof(proofType, params) {
  return requireProvider().request({ method: "dilithia_shieldedComplianceProof", params: { proofType, ...params } });
}

// ═══ LAYER 2: CHAIN CLIENT ════════════════════════════════════════════

export class ChainClient {
  constructor(rpcUrl) {
    this.rpcUrl = rpcUrl.replace(/\/+$/, "");
    this.baseUrl = this.rpcUrl.replace(/\/rpc\/?$/, "");
  }

  async rpc(method, params = {}) {
    const res = await fetch(this.rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    const json = await res.json();
    if (json.error) throw new Error(json.error.message ?? JSON.stringify(json.error));
    return json.result;
  }

  async get(path) {
    const res = await fetch(`${this.baseUrl}${path}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
    return res.json();
  }

  async getBalance(address) { return this.get(`/rpc/balance/${address}`); }
  async getNonce(address) { return this.get(`/rpc/nonce/${address}`); }
  async getNetworkInfo() {
    const head = await this.rpc("qsc_head", { full: false });
    return {
      chainId: String(head.chain_id ?? ""),
      blockHeight: Number(head.height ?? 0),
      baseFee: Number(head.base_fee ?? 0),
      networkId: String(head.network_id ?? ""),
      networkLabel: head.network_label ?? null,
    };
  }
  async chainId() { return (await this.getNetworkInfo()).chainId; }

  async queryContract(contract, method, args = {}) {
    const encoded = encodeURIComponent(JSON.stringify(args));
    return this.get(`/query?contract=${encodeURIComponent(contract)}&method=${encodeURIComponent(method)}&args=${encoded}`);
  }

  async simulateCall(call) { return this.rpc("qsc_simulate", call); }
  async estimateGas(call) { return this.rpc("qsc_estimateGas", call); }

  async getReceipt(txHash) { return this.get(`/rpc/receipt/${txHash}`); }
  async waitForReceipt(txHash, maxAttempts = 30, delayMs = 2000) {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try { return await this.getReceipt(txHash); } catch {
        if (attempt === maxAttempts - 1) throw new Error(`Receipt not found after ${maxAttempts} attempts for tx ${txHash}`);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
    throw new Error("unreachable");
  }
  async getTransactionHistory(address, limit = 20, offset = 0) { return this.get(`/rpc/history/${address}?limit=${limit}&offset=${offset}`); }

  async getCommitmentRoot() {
    const result = await this.queryContract("shielded", "commitment_root");
    return String(result.root ?? "");
  }
  async isNullifierSpent(nullifier) {
    const result = await this.queryContract("shielded", "is_nullifier_spent", { nullifier });
    return Boolean(result.spent);
  }
}

export function createChainClient(rpcUrl) { return new ChainClient(rpcUrl); }
