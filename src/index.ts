// ── Types ────────────────────────────────────────────────────────────

export type DilithiaEventName = "accountsChanged" | "chainChanged" | "permissionsChanged" | "disconnect";

export type DilithiaConnectResult = {
  address: string;
  publicKey: string;
  networkId: string;
  networkLabel: string | null;
  permissions: string[];
  chainId: string;
  rpcUrl: string;
  mode: string;
};

export type DilithiaSignedMessage = {
  algorithm: string;
  address: string;
  publicKey: string;
  message: string;
  signature: string;
};

export type DilithiaSignedPayload = {
  algorithm: string;
  address: string;
  publicKey: string;
  signature: string;
  payload: Record<string, unknown>;
  payload_json: string;
};

export type DilithiaProvider = {
  isDilithia: true;
  providerVersion?: string;
  supportedMethods?: string[];
  enable: () => Promise<DilithiaConnectResult>;
  request: (args: { method: string; params?: Record<string, unknown> }) => Promise<unknown>;
  on: (eventName: DilithiaEventName, handler: (detail: unknown) => void) => () => void;
  removeListener: (eventName: DilithiaEventName, handler: (detail: unknown) => void) => void;
};

export type TxOptions = {
  paymaster?: string;
};

export type TransactionResult = {
  accepted: boolean;
  txHash: string;
};

export type BalanceResult = {
  balance: string;
  address: string;
};

export type Receipt = {
  txHash: string;
  blockHeight: number;
  status: string;
  result?: unknown;
  error?: string;
  gasUsed: number;
  feePaid: number;
};

export type GasEstimate = {
  gasLimit: number;
  baseFee: number;
  estimatedCost: number;
};

export type NetworkInfo = {
  chainId: string;
  blockHeight: number;
  baseFee: number;
  networkId: string;
  networkLabel: string | null;
};

export type ShieldedDepositResult = {
  commitment: string;
  txHash: string;
};

export type ShieldedWithdrawResult = {
  nullifier: string;
  proof: string;
  txHash: string;
};

export type ShieldedBalanceResult = {
  commitments: string[];
  totalValue: number;
};

export type ComplianceProofType = "not_on_sanctions" | "tax_paid" | "balance_range";

declare global {
  interface Window {
    dilithia?: DilithiaProvider;
  }
}

// ═══════════════════════════════════════════════════════════════════════
// LAYER 1: WALLET — requires the Dilithia Wallet browser extension
// Everything that needs the user's private key
// ═══════════════════════════════════════════════════════════════════════

function requireProvider(): DilithiaProvider {
  if (typeof window === "undefined" || !window.dilithia) {
    throw new Error("Dilithia Wallet provider not found. Install the Dilithia Wallet extension.");
  }
  return window.dilithia;
}

// ── Provider Detection ───────────────────────────────────────────────

export function getDilithiaProvider(): DilithiaProvider {
  return requireProvider();
}

export function hasDilithiaProvider(): boolean {
  return typeof window !== "undefined" && Boolean(window.dilithia && window.dilithia.isDilithia);
}

// ── Connection ───────────────────────────────────────────────────────

export async function connect(permissions?: string[]): Promise<DilithiaConnectResult> {
  return requireProvider().request({
    method: "dilithia_connect",
    params: permissions ? { permissions } : {},
  }) as Promise<DilithiaConnectResult>;
}

export async function requestPermissions(permissions: string[]): Promise<string[]> {
  return requireProvider().request({
    method: "dilithia_requestPermissions",
    params: { permissions },
  }) as Promise<string[]>;
}

export async function permissions(): Promise<string[]> {
  return requireProvider().request({ method: "dilithia_permissions" }) as Promise<string[]>;
}

export async function disconnect(): Promise<void> {
  await requireProvider().request({ method: "dilithia_disconnect" });
}

export async function switchChain(chainId: string): Promise<DilithiaConnectResult> {
  return requireProvider().request({
    method: "dilithia_switchChain",
    params: { chainId },
  }) as Promise<DilithiaConnectResult>;
}

export async function addChain(config: {
  chainId: string;
  rpcUrl: string;
  networkLabel?: string;
}): Promise<void> {
  await requireProvider().request({ method: "dilithia_addChain", params: config });
}

// ── Account (wallet-only) ────────────────────────────────────────────

export async function getPublicKey(): Promise<string> {
  return requireProvider().request({ method: "dilithia_getPublicKey" }) as Promise<string>;
}

export async function accounts(): Promise<string[]> {
  return requireProvider().request({ method: "dilithia_accounts" }) as Promise<string[]>;
}

// ── Signing ──────────────────────────────────────────────────────────

export async function signMessage(message: string): Promise<DilithiaSignedMessage> {
  return requireProvider().request({
    method: "dilithia_signMessage",
    params: { message },
  }) as Promise<DilithiaSignedMessage>;
}

export async function buildOwnershipProof(challenge: string): Promise<Record<string, unknown>> {
  return requireProvider().request({
    method: "dilithia_buildOwnershipProof",
    params: { challenge },
  }) as Promise<Record<string, unknown>>;
}

export async function signPayload(
  payload: Record<string, unknown>,
  options: TxOptions = {},
): Promise<DilithiaSignedPayload> {
  const params: Record<string, unknown> = { payload };
  if (options.paymaster) params.paymaster = options.paymaster;
  return requireProvider().request({ method: "dilithia_signPayload", params }) as Promise<DilithiaSignedPayload>;
}

// ── Transactions (sign + submit via wallet) ──────────────────────────

export async function sendTransaction(
  transaction: Record<string, unknown>,
  options: TxOptions = {},
): Promise<TransactionResult> {
  const params: Record<string, unknown> = { transaction };
  if (options.paymaster) params.paymaster = options.paymaster;
  return requireProvider().request({ method: "dilithia_sendTransaction", params }) as Promise<TransactionResult>;
}

export async function callContract(
  contract: string,
  method: string,
  args: Record<string, unknown> = {},
  options: TxOptions = {},
): Promise<TransactionResult> {
  const params: Record<string, unknown> = { contract, method, args };
  if (options.paymaster) params.paymaster = options.paymaster;
  return requireProvider().request({ method: "dilithia_callContract", params }) as Promise<TransactionResult>;
}

export async function transfer(
  to: string,
  amount: number,
  options: TxOptions = {},
): Promise<TransactionResult> {
  return callContract("token", "transfer", { to, amount }, options);
}

// ── Events ───────────────────────────────────────────────────────────

export function on(eventName: DilithiaEventName, handler: (detail: unknown) => void): () => void {
  return requireProvider().on(eventName, handler);
}

// ── Shielded Pool (wallet generates proofs + signs) ──────────────────

export async function shieldedDeposit(
  amount: number,
  options: TxOptions = {},
): Promise<ShieldedDepositResult> {
  const params: Record<string, unknown> = { amount };
  if (options.paymaster) params.paymaster = options.paymaster;
  return requireProvider().request({ method: "dilithia_shieldedDeposit", params }) as Promise<ShieldedDepositResult>;
}

export async function shieldedWithdraw(
  commitmentIndex: number,
  amount: number,
  recipient: string,
  options: TxOptions = {},
): Promise<ShieldedWithdrawResult> {
  const params: Record<string, unknown> = { commitmentIndex, amount, recipient };
  if (options.paymaster) params.paymaster = options.paymaster;
  return requireProvider().request({ method: "dilithia_shieldedWithdraw", params }) as Promise<ShieldedWithdrawResult>;
}

export async function shieldedComplianceProof(
  proofType: ComplianceProofType,
  params: Record<string, unknown>,
): Promise<{ proof: string; publicInputs: string }> {
  return requireProvider().request({
    method: "dilithia_shieldedComplianceProof",
    params: { proofType, ...params },
  }) as Promise<{ proof: string; publicInputs: string }>;
}

// ═══════════════════════════════════════════════════════════════════════
// LAYER 2: CHAIN CLIENT — direct RPC, no wallet needed
// Only needs a rpcUrl. For reads, queries, and simulations.
// ═══════════════════════════════════════════════════════════════════════

export class ChainClient {
  private rpcUrl: string;
  private baseUrl: string;

  constructor(rpcUrl: string) {
    this.rpcUrl = rpcUrl.replace(/\/+$/, "");
    this.baseUrl = this.rpcUrl.replace(/\/rpc\/?$/, "");
  }

  private async rpc(method: string, params: Record<string, unknown> = {}): Promise<unknown> {
    const res = await fetch(this.rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    const json = await res.json();
    if (json.error) throw new Error(json.error.message ?? JSON.stringify(json.error));
    return json.result;
  }

  private async get(path: string): Promise<unknown> {
    const res = await fetch(`${this.baseUrl}${path}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
    return res.json();
  }

  // ── Account & Network ────────────────────────────────────────────

  async getBalance(address: string): Promise<BalanceResult> {
    return this.get(`/rpc/balance/${address}`) as Promise<BalanceResult>;
  }

  async getNonce(address: string): Promise<{ next_nonce: number }> {
    return this.get(`/rpc/nonce/${address}`) as Promise<{ next_nonce: number }>;
  }

  async getNetworkInfo(): Promise<NetworkInfo> {
    const head = await this.rpc("qsc_head", { full: false }) as Record<string, unknown>;
    return {
      chainId: String(head.chain_id ?? ""),
      blockHeight: Number(head.height ?? 0),
      baseFee: Number(head.base_fee ?? 0),
      networkId: String(head.network_id ?? ""),
      networkLabel: (head.network_label as string | null) ?? null,
    };
  }

  async chainId(): Promise<string> {
    const info = await this.getNetworkInfo();
    return info.chainId;
  }

  // ── Queries (read-only, no gas) ──────────────────────────────────

  async queryContract(contract: string, method: string, args: Record<string, unknown> = {}): Promise<unknown> {
    const encoded = encodeURIComponent(JSON.stringify(args));
    return this.get(`/query?contract=${encodeURIComponent(contract)}&method=${encodeURIComponent(method)}&args=${encoded}`);
  }

  // ── Simulation & Gas ─────────────────────────────────────────────

  async simulateCall(call: Record<string, unknown>): Promise<unknown> {
    return this.rpc("qsc_simulate", call);
  }

  async estimateGas(call: Record<string, unknown>): Promise<GasEstimate> {
    return this.rpc("qsc_estimateGas", call) as Promise<GasEstimate>;
  }

  // ── Receipts & History ───────────────────────────────────────────

  async getReceipt(txHash: string): Promise<Receipt> {
    return this.get(`/rpc/receipt/${txHash}`) as Promise<Receipt>;
  }

  async waitForReceipt(txHash: string, maxAttempts = 30, delayMs = 2_000): Promise<Receipt> {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await this.getReceipt(txHash);
      } catch {
        if (attempt === maxAttempts - 1) {
          throw new Error(`Receipt not found after ${maxAttempts} attempts for tx ${txHash}`);
        }
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
    throw new Error("unreachable");
  }

  async getTransactionHistory(address: string, limit = 20, offset = 0): Promise<Receipt[]> {
    return this.get(`/rpc/history/${address}?limit=${limit}&offset=${offset}`) as Promise<Receipt[]>;
  }

  // ── Shielded Pool (read-only queries) ────────────────────────────

  async getCommitmentRoot(): Promise<string> {
    const result = await this.queryContract("shielded", "commitment_root");
    return String((result as Record<string, unknown>).root ?? "");
  }

  async isNullifierSpent(nullifier: string): Promise<boolean> {
    const result = await this.queryContract("shielded", "is_nullifier_spent", { nullifier });
    return Boolean((result as Record<string, unknown>).spent);
  }
}

/**
 * Create a chain client for direct RPC access.
 * Use the rpcUrl from connect() or provide your own.
 */
export function createChainClient(rpcUrl: string): ChainClient {
  return new ChainClient(rpcUrl);
}
