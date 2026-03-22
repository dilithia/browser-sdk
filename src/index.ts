// ── Core Types ───────────────────────────────────────────────────────

export type WalletPermission = string;

export type DilithiaEventName =
  | "accountsChanged"
  | "chainChanged"
  | "permissionsChanged"
  | "disconnect";

export type DilithiaEventPayloads = {
  accountsChanged: string[];
  chainChanged: string;
  permissionsChanged: WalletPermission[];
  disconnect: unknown;
};

/** Session returned after connecting to the wallet. */
export type WalletSession = {
  address: string;
  publicKey: string;
  networkId: string;
  networkLabel: string | null;
  permissions: WalletPermission[];
  chainId: string;
  rpcUrl: string;
  mode: string;
};

/** Result of signing a plain text message. */
export type SignedMessage = {
  algorithm: string;
  address: string;
  publicKey: string;
  message: string;
  signature: string;
};

/** Result of signing a structured payload. */
export type SignedPayload = {
  algorithm: string;
  address: string;
  publicKey: string;
  signature: string;
  payload: Record<string, unknown>;
  payloadJson: string;
};

/** Result of submitting a transaction. */
export type SubmittedTransaction = {
  accepted: boolean;
  txHash: string;
};

/** Account balance from the chain. */
export type AccountBalance = {
  balance: string;
  address: string;
  staked?: string;
};

/** Transaction receipt from the chain. */
export type TransactionReceipt = {
  txHash: string;
  blockHeight: number;
  status: string;
  result?: unknown;
  error?: string;
  gasUsed: number;
  feePaid: number;
};

/** Gas estimation result. */
export type GasEstimate = {
  gasLimit: number;
  baseFee: number;
  estimatedCost: number;
};

/** Network information from the chain. */
export type NetworkInfo = {
  chainId: string;
  blockHeight: number;
  baseFee: number;
  networkId: string;
  networkLabel: string | null;
};

/** Page of transaction history. */
export type TransactionHistoryPage = {
  address: string;
  txHashes: string[];
  count: number;
  nextCursor: number | null;
};

/** Shielded deposit result. */
export type ShieldedDepositResult = {
  commitment: string;
  txHash: string;
};

/** Shielded withdrawal result. */
export type ShieldedWithdrawResult = {
  nullifier: string;
  proof: string;
  txHash: string;
};

/** Shielded balance result. */
export type ShieldedBalanceResult = {
  commitments: string[];
  totalValue: number;
};

export type ComplianceProofType = "not_on_sanctions" | "tax_paid" | "balance_range";

/** Compliance proof result. */
export type ComplianceProofResult = {
  proof: string;
  publicInputs: string;
};

/** Ownership proof payload. */
export type OwnershipProof = {
  kind: string;
  address: string;
  publicKey: string;
  challenge: string;
  chainId: string;
  origin: string;
  signature: string;
  issuedAt?: string;
  expiresAt?: string;
};

// ── Name Service Types ────────────────────────────────────────────────

/** A name service entry. */
export type NameRecord = {
  name: string;
  address: string;
  owner?: string;
  target?: string;
  records?: Record<string, string>;
  registeredAt?: number;
  expiresAt?: number;
};

/** Registration cost for a .dili name. */
export type RegistrationCost = {
  name: string;
  cost: number;
  duration?: number;
};

// ── Credential Types ─────────────────────────────────────────────────

/** A typed attribute in a credential schema. */
export type SchemaAttribute = {
  name: string;
  type: "string" | "u64" | "bool";
};

/** A registered credential schema. */
export type CredentialSchema = {
  name: string;
  version?: string;
  attributes: SchemaAttribute[];
  schemaHash?: string;
};

/** An on-chain credential. */
export type Credential = {
  commitment: string;
  issuer: string;
  holder: string;
  schemaHash: string;
  status: "active" | "revoked";
};

/** A selective disclosure predicate for credential proofs. */
export type SelectiveDisclosure = {
  attribute: string;
  type: "eq" | "gt" | "lt" | "range" | "membership" | "not_membership";
  value?: unknown;
  min?: number;
  max?: number;
  set?: unknown[];
};

/** Result of verifying a credential proof. */
export type ProofVerificationResult = {
  valid: boolean;
  commitment?: string;
  reason?: string;
};

// ── Multisig Types ───────────────────────────────────────────────────

/** A multisig wallet with signers and threshold. */
export type MultisigWallet = {
  wallet_id: string;
  signers: string[];
  threshold: number;
  creator: string;
};

/** A multisig transaction with approval tracking. */
export type MultisigTx = {
  tx_id: number;
  wallet_id: string;
  proposer: string;
  contract: string;
  method: string;
  args: Record<string, unknown>;
  approvals: string[];
  status: "pending" | "executed" | "failed";
  error?: string;
};

// ── Configuration ────────────────────────────────────────────────────

/** Options for creating a ChainClient. */
export type ChainClientOptions = {
  /** Custom fetch implementation (for testing or Node.js). */
  fetch?: typeof fetch;
  /** Default headers sent with every request. */
  headers?: Record<string, string>;
  /** Request timeout in milliseconds (default: 30000). */
  timeoutMs?: number;
};

/** Configuration for adding a custom chain. */
export type AddChainConfig = {
  chainId: string;
  rpcUrl: string;
  networkLabel?: string;
};

/** Options for transaction methods. */
export type TxOptions = {
  /** Paymaster contract address for gas sponsorship. */
  paymaster?: string;
};

/** Arguments for a contract call. */
export type ContractCallArgs = Record<string, unknown>;

// ── Provider ─────────────────────────────────────────────────────────

export type DilithiaProvider = {
  isDilithia: true;
  providerVersion?: string;
  supportedMethods?: string[];
  enable?: () => Promise<WalletSession>;
  request: (args: {
    method: string;
    params?: Record<string, unknown>;
  }) => Promise<unknown>;
  on: <K extends DilithiaEventName>(
    eventName: K,
    handler: (detail: DilithiaEventPayloads[K]) => void,
  ) => () => void;
  removeListener: <K extends DilithiaEventName>(
    eventName: K,
    handler: (detail: DilithiaEventPayloads[K]) => void,
  ) => void;
};

// ── Errors ───────────────────────────────────────────────────────────

/** Base error for all browser SDK errors. */
export class BrowserSdkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** Thrown when the Dilithia Wallet extension is not installed. */
export class ProviderNotFoundError extends BrowserSdkError {}

/** Thrown when the RPC endpoint returns a non-2xx HTTP response. */
export class HttpResponseError extends BrowserSdkError {
  readonly status: number;
  readonly body: string;

  constructor(status: number, body: string) {
    super(`HTTP ${status}: ${body}`);
    this.status = status;
    this.body = body;
  }
}

/** Thrown when a JSON-RPC response contains an error object. */
export class JsonRpcError extends BrowserSdkError {
  readonly code?: number;
  readonly data?: unknown;

  constructor(message: string, code?: number, data?: unknown) {
    super(message);
    this.code = code;
    this.data = data;
  }
}

// ── Backwards-compatible aliases (deprecated) ────────────────────────

/** @deprecated Use WalletSession */
export type DilithiaConnectResult = WalletSession;
/** @deprecated Use SignedMessage */
export type DilithiaSignedMessage = SignedMessage;
/** @deprecated Use SignedPayload */
export type DilithiaSignedPayload = SignedPayload;
/** @deprecated Use SubmittedTransaction */
export type TransactionResult = SubmittedTransaction;
/** @deprecated Use AccountBalance */
export type BalanceResult = AccountBalance;
/** @deprecated Use TransactionReceipt */
export type Receipt = TransactionReceipt;
/** @deprecated Use ContractCallArgs */
export type ContractArguments = ContractCallArgs;
/** @deprecated Use ContractCallArgs */
export type SimulationRequest = ContractCallArgs;
/** @deprecated Use Record<string, unknown> */
export type SimulationResult = Record<string, unknown>;
/** @deprecated Use Record<string, unknown> */
export type TransactionRequest = Record<string, unknown>;

// ── Global ───────────────────────────────────────────────────────────

declare global {
  interface Window {
    dilithia?: DilithiaProvider;
  }
}

// ── Internal helpers ─────────────────────────────────────────────────

function requireProvider(): DilithiaProvider {
  if (typeof window === "undefined" || !window.dilithia) {
    throw new ProviderNotFoundError(
      "Dilithia Wallet provider not found. Install the Dilithia Wallet extension.",
    );
  }
  return window.dilithia;
}

async function providerRequest<T>(
  method: string,
  params?: Record<string, unknown>,
): Promise<T> {
  const provider = requireProvider();
  return provider.request({ method, params }) as Promise<T>;
}

function withTxOptions(
  payload: Record<string, unknown>,
  options: TxOptions = {},
): Record<string, unknown> {
  if (options.paymaster) {
    return { ...payload, paymaster: options.paymaster };
  }
  return payload;
}

function normalizeReceipt(
  txHash: string,
  response: Record<string, unknown>,
): TransactionReceipt {
  return {
    txHash: String(response.tx_hash ?? response.txHash ?? txHash),
    blockHeight: Number(response.block_height ?? response.blockHeight ?? 0),
    status: String(response.status ?? "unknown"),
    result: response.result,
    error: typeof response.error === "string" ? response.error : undefined,
    gasUsed: Number(response.gas_used ?? response.gasUsed ?? 0),
    feePaid: Number(response.fee_paid ?? response.feePaid ?? 0),
  };
}

// ── Provider detection ───────────────────────────────────────────────

/** Get the raw Dilithia provider object. Throws if not installed. */
export function getDilithiaProvider(): DilithiaProvider {
  return requireProvider();
}

/** Check if the Dilithia Wallet extension is installed. */
export function hasDilithiaProvider(): boolean {
  return typeof window !== "undefined" && Boolean(window.dilithia && window.dilithia.isDilithia);
}

/**
 * Wait for the provider to be injected (useful when script loads before extension).
 * Resolves true if found within timeoutMs, false otherwise.
 */
export function waitForProvider(timeoutMs = 3000): Promise<boolean> {
  if (hasDilithiaProvider()) return Promise.resolve(true);
  return new Promise((resolve) => {
    const handler = () => { resolve(true); cleanup(); };
    const timer = setTimeout(() => { resolve(false); cleanup(); }, timeoutMs);
    const cleanup = () => { clearTimeout(timer); window.removeEventListener("dilithia#initialized", handler); };
    window.addEventListener("dilithia#initialized", handler);
  });
}

// ═════════════════════════════════════════════════════════════════════
// LAYER 1: WALLET CLIENT (signs via window.dilithia provider)
// ═════════════════════════════════════════════════════════════════════

export class WalletClient {
  /** Access the raw provider. Throws if not installed. */
  get provider(): DilithiaProvider {
    return requireProvider();
  }

  /** Check if the wallet is connected (provider exists). */
  get isAvailable(): boolean {
    return hasDilithiaProvider();
  }

  // ── Connection ──────────────────────────────────────────────────────

  /** Connect to the wallet. Optionally request specific permissions. */
  async connect(permissions?: WalletPermission[]): Promise<WalletSession> {
    return providerRequest<WalletSession>(
      "dilithia_connect",
      permissions ? { permissions } : {},
    );
  }

  /** Request additional permissions from the user. */
  async requestPermissions(permissions: WalletPermission[]): Promise<WalletPermission[]> {
    return providerRequest<WalletPermission[]>("dilithia_requestPermissions", { permissions });
  }

  /** Get the current permission set. */
  async permissions(): Promise<WalletPermission[]> {
    return providerRequest<WalletPermission[]>("dilithia_permissions");
  }

  /** Disconnect from the wallet. */
  async disconnect(): Promise<void> {
    await providerRequest<void>("dilithia_disconnect");
  }

  /** Switch to a different chain. */
  async switchChain(chainId: string): Promise<WalletSession> {
    return providerRequest<WalletSession>("dilithia_switchChain", { chainId });
  }

  /** Add a custom chain to the wallet. */
  async addChain(config: AddChainConfig): Promise<void> {
    await providerRequest<void>("dilithia_addChain", config);
  }

  // ── Account ─────────────────────────────────────────────────────────

  /** Get the connected public key. */
  async getPublicKey(): Promise<string> {
    return providerRequest<string>("dilithia_getPublicKey");
  }

  /** Get the list of connected account addresses. */
  async accounts(): Promise<string[]> {
    return providerRequest<string[]>("dilithia_accounts");
  }

  // ── Signing (offchain, no gas) ──────────────────────────────────────

  /** Sign a plain text message. Offchain — no transaction, no gas. */
  async signMessage(message: string): Promise<SignedMessage> {
    return providerRequest<SignedMessage>("dilithia_signMessage", { message });
  }

  /** Build an ownership proof for DiliScan verification. Offchain. */
  async buildOwnershipProof(challenge: string): Promise<OwnershipProof> {
    return providerRequest<OwnershipProof>("dilithia_buildOwnershipProof", {
      challenge,
    });
  }

  /** Sign a structured payload. Offchain — no transaction, no gas. */
  async signPayload(
    payload: Record<string, unknown>,
    options: TxOptions = {},
  ): Promise<SignedPayload> {
    return providerRequest<SignedPayload>(
      "dilithia_signPayload",
      withTxOptions({ payload }, options),
    );
  }

  // ── Transactions (onchain, gas required) ────────────────────────────

  /** Submit a raw transaction. Requires user approval. */
  async sendTransaction(
    transaction: Record<string, unknown>,
    options: TxOptions = {},
  ): Promise<SubmittedTransaction> {
    return providerRequest<SubmittedTransaction>(
      "dilithia_sendTransaction",
      withTxOptions({ transaction }, options),
    );
  }

  /** Call a contract method as a signed transaction. */
  async callContract(
    contract: string,
    method: string,
    args: ContractCallArgs = {},
    options: TxOptions = {},
  ): Promise<SubmittedTransaction> {
    return providerRequest<SubmittedTransaction>(
      "dilithia_callContract",
      withTxOptions({ contract, method, args }, options),
    );
  }

  /** Transfer native tokens to an address. */
  async transfer(
    to: string,
    amount: number,
    options: TxOptions = {},
  ): Promise<SubmittedTransaction> {
    return this.callContract("token", "transfer", { to, amount }, options);
  }

  // ── Events ──────────────────────────────────────────────────────────

  /** Subscribe to a provider event. Returns an unsubscribe function. */
  on<K extends DilithiaEventName>(
    eventName: K,
    handler: (detail: DilithiaEventPayloads[K]) => void,
  ): () => void {
    return requireProvider().on(eventName, handler);
  }

  // ── Shielded Pool ───────────────────────────────────────────────────

  /** Deposit tokens into the shielded pool. */
  async shieldedDeposit(amount: number, options: TxOptions = {}): Promise<ShieldedDepositResult> {
    return providerRequest<ShieldedDepositResult>("dilithia_shieldedDeposit", {
      amount,
      ...(options.paymaster ? { paymaster: options.paymaster } : {}),
    });
  }

  /** Withdraw tokens from the shielded pool. */
  async shieldedWithdraw(
    commitmentIndex: number,
    amount: number,
    recipient: string,
    options: TxOptions = {},
  ): Promise<ShieldedWithdrawResult> {
    return providerRequest<ShieldedWithdrawResult>("dilithia_shieldedWithdraw", {
      commitmentIndex,
      amount,
      recipient,
      ...(options.paymaster ? { paymaster: options.paymaster } : {}),
    });
  }

  /** Get the shielded balance and commitments. */
  async shieldedBalance(): Promise<ShieldedBalanceResult> {
    return providerRequest<ShieldedBalanceResult>("dilithia_shieldedBalance");
  }

  /** Generate a compliance proof (balance range, sanctions, etc). */
  async shieldedComplianceProof(
    proofType: ComplianceProofType,
    params: Record<string, unknown>,
  ): Promise<ComplianceProofResult> {
    return providerRequest<ComplianceProofResult>("dilithia_shieldedComplianceProof", {
      proofType,
      ...params,
    });
  }

  // ── ZK Predicate Proofs (0.5.0) ──────────────────────────────────────
  // These convenience methods delegate to the wallet provider which holds
  // the native ZK adapter. If the wallet does not support these methods,
  // a native ZK adapter must be used directly on the server side.

  /**
   * Prove that the connected account holder's age is at least {@link minAge}.
   * Requires the wallet to support the native ZK adapter.
   */
  async proveAgeOver(
    birthYear: number,
    currentYear: number,
    minAge: number,
    blinding: number,
  ): Promise<Record<string, unknown>> {
    return providerRequest<Record<string, unknown>>("dilithia_proveAgeOver", {
      birthYear,
      currentYear,
      minAge,
      blinding,
    });
  }

  /** Verify an age-over proof via the wallet provider. */
  async verifyAgeOver(
    proofHex: string,
    commitmentHex: string,
    minAge: number,
  ): Promise<boolean> {
    return providerRequest<boolean>("dilithia_verifyAgeOver", {
      proofHex,
      commitmentHex,
      minAge,
    });
  }

  /**
   * Prove that the connected account's balance is above a threshold.
   * Requires the wallet to support the native ZK adapter.
   */
  async proveBalanceAbove(
    balance: number,
    blinding: number,
    minBalance: number,
    maxBalance: number,
  ): Promise<Record<string, unknown>> {
    return providerRequest<Record<string, unknown>>("dilithia_proveBalanceAbove", {
      balance,
      blinding,
      minBalance,
      maxBalance,
    });
  }

  /** Verify a balance-above proof via the wallet provider. */
  async verifyBalanceAbove(
    proofHex: string,
    commitmentHex: string,
    minBalance: number,
    maxBalance: number,
  ): Promise<boolean> {
    return providerRequest<boolean>("dilithia_verifyBalanceAbove", {
      proofHex,
      commitmentHex,
      minBalance,
      maxBalance,
    });
  }

  /**
   * Prove a transfer between sender and receiver balances.
   * Requires the wallet to support the native ZK adapter.
   */
  async proveTransfer(
    senderPre: number,
    receiverPre: number,
    amount: number,
  ): Promise<Record<string, unknown>> {
    return providerRequest<Record<string, unknown>>("dilithia_proveTransfer", {
      senderPre,
      receiverPre,
      amount,
    });
  }

  /** Verify a transfer proof via the wallet provider. */
  async verifyTransfer(
    proofHex: string,
    inputsJson: string,
  ): Promise<boolean> {
    return providerRequest<boolean>("dilithia_verifyTransfer", {
      proofHex,
      inputsJson,
    });
  }

  // ── Name Service (mutations) ────────────────────────────────────────

  /** Register a .dili name. Cost depends on length, burned on-chain. */
  async registerName(name: string): Promise<SubmittedTransaction> {
    return this.callContract("name_service", "register_name", { name });
  }

  /** Renew an existing name registration. */
  async renewName(name: string): Promise<SubmittedTransaction> {
    return this.callContract("name_service", "renew", { name });
  }

  /** Transfer name ownership to another address. */
  async transferName(name: string, newOwner: string): Promise<SubmittedTransaction> {
    return this.callContract("name_service", "transfer_name", { name, new_owner: newOwner });
  }

  /** Set the resolution target address for a name. */
  async setNameTarget(name: string, target: string): Promise<SubmittedTransaction> {
    return this.callContract("name_service", "set_target", { name, target });
  }

  /** Set a key-value record on a name (profile field). */
  async setNameRecord(name: string, key: string, value: string): Promise<SubmittedTransaction> {
    return this.callContract("name_service", "set_record", { name, key, value });
  }

  /** Release a name, removing the registration. */
  async releaseName(name: string): Promise<SubmittedTransaction> {
    return this.callContract("name_service", "release", { name });
  }

  // ── Credentials (mutations) ─────────────────────────────────────────

  /** Register a credential schema with typed attributes. */
  async registerSchema(
    name: string,
    version: string,
    attributes: SchemaAttribute[],
  ): Promise<SubmittedTransaction> {
    return this.callContract("credential", "register_schema", { name, version, attributes });
  }

  /** Issue a credential to a holder. */
  async issueCredential(
    holder: string,
    schemaHash: string,
    commitment: string,
  ): Promise<SubmittedTransaction> {
    return this.callContract("credential", "issue", { holder, schema_hash: schemaHash, commitment });
  }

  /** Revoke a credential by commitment hash. Only callable by issuer. */
  async revokeCredential(commitment: string): Promise<SubmittedTransaction> {
    return this.callContract("credential", "revoke", { commitment });
  }

  /** Verify a selective disclosure proof against the credential contract. */
  async verifyCredentialProof(
    commitment: string,
    schemaHash: string,
    proof: string,
    revealedAttributes?: Record<string, unknown>,
    predicates?: SelectiveDisclosure[],
  ): Promise<ProofVerificationResult> {
    return providerRequest<ProofVerificationResult>("dilithia_sendTransaction", {
      transaction: {
        contract: "credential",
        method: "verify",
        args: {
          commitment,
          schema_hash: schemaHash,
          proof,
          revealed_attributes: revealedAttributes ?? {},
          predicates: predicates ?? [],
        },
      },
    });
  }

  // ── Multisig (mutations) ────────────────────────────────────────────

  /** Create a new multisig wallet with the given signers and threshold. */
  async createMultisig(
    walletId: string,
    signers: string[],
    threshold: number,
  ): Promise<SubmittedTransaction> {
    return this.callContract("multisig", "create", { wallet_id: walletId, signers, threshold });
  }

  /** Propose a new transaction on a multisig wallet. */
  async proposeTx(
    walletId: string,
    contract: string,
    method: string,
    args: ContractCallArgs,
  ): Promise<SubmittedTransaction> {
    return this.callContract("multisig", "propose_tx", { wallet_id: walletId, contract, method, args });
  }

  /** Approve a pending multisig transaction. */
  async approveMultisigTx(walletId: string, txId: number): Promise<SubmittedTransaction> {
    return this.callContract("multisig", "approve", { wallet_id: walletId, tx_id: txId });
  }

  /** Execute a multisig transaction once threshold approvals are met. */
  async executeMultisigTx(walletId: string, txId: number): Promise<SubmittedTransaction> {
    return this.callContract("multisig", "execute", { wallet_id: walletId, tx_id: txId });
  }

  /** Revoke a previously given approval on a multisig transaction. */
  async revokeMultisigApproval(walletId: string, txId: number): Promise<SubmittedTransaction> {
    return this.callContract("multisig", "revoke", { wallet_id: walletId, tx_id: txId });
  }

  /** Add a new signer to a multisig wallet. Must be called via multisig governance. */
  async addMultisigSigner(walletId: string, signer: string): Promise<SubmittedTransaction> {
    return this.callContract("multisig", "add_signer", { wallet_id: walletId, signer });
  }

  /** Remove a signer from a multisig wallet. Must be called via multisig governance. */
  async removeMultisigSigner(walletId: string, signer: string): Promise<SubmittedTransaction> {
    return this.callContract("multisig", "remove_signer", { wallet_id: walletId, signer });
  }
}

/** Create a new WalletClient instance. */
export function createWalletClient(): WalletClient {
  return new WalletClient();
}

// ── Top-level convenience functions ──────────────────────────────────

export async function connect(permissions?: WalletPermission[]): Promise<WalletSession> {
  return createWalletClient().connect(permissions);
}

export async function requestPermissions(
  permissions: WalletPermission[],
): Promise<WalletPermission[]> {
  return createWalletClient().requestPermissions(permissions);
}

export async function permissions(): Promise<WalletPermission[]> {
  return createWalletClient().permissions();
}

export async function disconnect(): Promise<void> {
  await createWalletClient().disconnect();
}

export async function switchChain(chainId: string): Promise<WalletSession> {
  return createWalletClient().switchChain(chainId);
}

export async function addChain(config: AddChainConfig): Promise<void> {
  await createWalletClient().addChain(config);
}

export async function getPublicKey(): Promise<string> {
  return createWalletClient().getPublicKey();
}

export async function accounts(): Promise<string[]> {
  return createWalletClient().accounts();
}

export async function signMessage(message: string): Promise<SignedMessage> {
  return createWalletClient().signMessage(message);
}

export async function buildOwnershipProof(
  challenge: string,
): Promise<OwnershipProof> {
  return createWalletClient().buildOwnershipProof(challenge);
}

export async function signPayload(
  payload: Record<string, unknown>,
  options: TxOptions = {},
): Promise<SignedPayload> {
  return createWalletClient().signPayload(payload, options);
}

export async function sendTransaction(
  transaction: Record<string, unknown>,
  options: TxOptions = {},
): Promise<SubmittedTransaction> {
  return createWalletClient().sendTransaction(transaction, options);
}

export async function callContract(
  contract: string,
  method: string,
  args: ContractCallArgs = {},
  options: TxOptions = {},
): Promise<SubmittedTransaction> {
  return createWalletClient().callContract(contract, method, args, options);
}

export async function transfer(
  to: string,
  amount: number,
  options: TxOptions = {},
): Promise<SubmittedTransaction> {
  return createWalletClient().transfer(to, amount, options);
}

export function on<K extends DilithiaEventName>(
  eventName: K,
  handler: (detail: DilithiaEventPayloads[K]) => void,
): () => void {
  return createWalletClient().on(eventName, handler);
}

export async function shieldedDeposit(
  amount: number,
  options: TxOptions = {},
): Promise<ShieldedDepositResult> {
  return createWalletClient().shieldedDeposit(amount, options);
}

export async function shieldedWithdraw(
  commitmentIndex: number,
  amount: number,
  recipient: string,
  options: TxOptions = {},
): Promise<ShieldedWithdrawResult> {
  return createWalletClient().shieldedWithdraw(
    commitmentIndex,
    amount,
    recipient,
    options,
  );
}

export async function shieldedComplianceProof(
  proofType: ComplianceProofType,
  params: Record<string, unknown>,
): Promise<ComplianceProofResult> {
  return createWalletClient().shieldedComplianceProof(proofType, params);
}

export async function proveAgeOver(
  birthYear: number, currentYear: number, minAge: number, blinding: number,
): Promise<Record<string, unknown>> {
  return createWalletClient().proveAgeOver(birthYear, currentYear, minAge, blinding);
}

export async function verifyAgeOver(
  proofHex: string, commitmentHex: string, minAge: number,
): Promise<boolean> {
  return createWalletClient().verifyAgeOver(proofHex, commitmentHex, minAge);
}

export async function proveBalanceAbove(
  balance: number, blinding: number, minBalance: number, maxBalance: number,
): Promise<Record<string, unknown>> {
  return createWalletClient().proveBalanceAbove(balance, blinding, minBalance, maxBalance);
}

export async function verifyBalanceAbove(
  proofHex: string, commitmentHex: string, minBalance: number, maxBalance: number,
): Promise<boolean> {
  return createWalletClient().verifyBalanceAbove(proofHex, commitmentHex, minBalance, maxBalance);
}

export async function proveTransfer(
  senderPre: number, receiverPre: number, amount: number,
): Promise<Record<string, unknown>> {
  return createWalletClient().proveTransfer(senderPre, receiverPre, amount);
}

export async function verifyTransfer(
  proofHex: string, inputsJson: string,
): Promise<boolean> {
  return createWalletClient().verifyTransfer(proofHex, inputsJson);
}

export async function registerName(name: string): Promise<SubmittedTransaction> {
  return createWalletClient().registerName(name);
}

export async function renewName(name: string): Promise<SubmittedTransaction> {
  return createWalletClient().renewName(name);
}

export async function transferName(name: string, newOwner: string): Promise<SubmittedTransaction> {
  return createWalletClient().transferName(name, newOwner);
}

export async function setNameTarget(name: string, target: string): Promise<SubmittedTransaction> {
  return createWalletClient().setNameTarget(name, target);
}

export async function setNameRecord(name: string, key: string, value: string): Promise<SubmittedTransaction> {
  return createWalletClient().setNameRecord(name, key, value);
}

export async function releaseName(name: string): Promise<SubmittedTransaction> {
  return createWalletClient().releaseName(name);
}

export async function registerSchema(
  name: string, version: string, attributes: SchemaAttribute[],
): Promise<SubmittedTransaction> {
  return createWalletClient().registerSchema(name, version, attributes);
}

export async function issueCredential(
  holder: string, schemaHash: string, commitment: string,
): Promise<SubmittedTransaction> {
  return createWalletClient().issueCredential(holder, schemaHash, commitment);
}

export async function revokeCredential(commitment: string): Promise<SubmittedTransaction> {
  return createWalletClient().revokeCredential(commitment);
}

export async function createMultisig(
  walletId: string, signers: string[], threshold: number,
): Promise<SubmittedTransaction> {
  return createWalletClient().createMultisig(walletId, signers, threshold);
}

export async function proposeTx(
  walletId: string, contract: string, method: string, args: ContractCallArgs,
): Promise<SubmittedTransaction> {
  return createWalletClient().proposeTx(walletId, contract, method, args);
}

export async function approveMultisigTx(walletId: string, txId: number): Promise<SubmittedTransaction> {
  return createWalletClient().approveMultisigTx(walletId, txId);
}

export async function executeMultisigTx(walletId: string, txId: number): Promise<SubmittedTransaction> {
  return createWalletClient().executeMultisigTx(walletId, txId);
}

export async function revokeMultisigApproval(walletId: string, txId: number): Promise<SubmittedTransaction> {
  return createWalletClient().revokeMultisigApproval(walletId, txId);
}

export async function addMultisigSigner(walletId: string, signer: string): Promise<SubmittedTransaction> {
  return createWalletClient().addMultisigSigner(walletId, signer);
}

export async function removeMultisigSigner(walletId: string, signer: string): Promise<SubmittedTransaction> {
  return createWalletClient().removeMultisigSigner(walletId, signer);
}

// ═════════════════════════════════════════════════════════════════════
// LAYER 2: CHAIN CLIENT (direct RPC, no wallet needed)
// ═════════════════════════════════════════════════════════════════════

export class ChainClient {
  readonly rpcUrl: string;
  readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly defaultHeaders: Record<string, string>;
  private readonly timeoutMs: number;

  constructor(rpcUrl: string, options: ChainClientOptions = {}) {
    this.rpcUrl = rpcUrl.replace(/\/+$/, "");
    this.baseUrl = this.rpcUrl.replace(/\/rpc\/?$/, "");
    this.fetchImpl = options.fetch ?? fetch;
    this.defaultHeaders = options.headers ?? {};
    this.timeoutMs = options.timeoutMs ?? 30_000;
  }

  // ── Internal HTTP ───────────────────────────────────────────────────

  private async rpc<T>(
    method: string,
    params: Record<string, unknown> = {},
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await this.fetchImpl(this.rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...this.defaultHeaders },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        signal: controller.signal,
      });
      if (!res.ok) throw new HttpResponseError(res.status, await res.text());
      const json = (await res.json()) as {
        error?: { code?: number; message?: string; data?: unknown };
        result?: T;
      };
      if (json.error) {
        throw new JsonRpcError(
          json.error.message ?? JSON.stringify(json.error),
          json.error.code,
          json.error.data,
        );
      }
      return json.result as T;
    } finally {
      clearTimeout(timer);
    }
  }

  private async get<T>(path: string): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await this.fetchImpl(`${this.baseUrl}${path}`, {
        headers: this.defaultHeaders,
        signal: controller.signal,
      });
      if (!res.ok) throw new HttpResponseError(res.status, await res.text());
      return res.json() as Promise<T>;
    } finally {
      clearTimeout(timer);
    }
  }

  // ── Chain Queries ───────────────────────────────────────────────────

  /** Fetch the balance for an address. */
  async getBalance(address: string): Promise<AccountBalance> {
    return this.get<AccountBalance>(`/balance/${encodeURIComponent(address)}`);
  }

  /** Fetch the next nonce for an address. */
  async getNextNonce(address: string): Promise<number> {
    const response = await this.get<{ next_nonce?: number; nextNonce?: number }>(
      `/nonce/${encodeURIComponent(address)}`,
    );
    return Number(response.next_nonce ?? response.nextNonce ?? 0);
  }

  /** @deprecated Use getNextNonce */
  async getNonce(address: string): Promise<number> {
    return this.getNextNonce(address);
  }

  /** Fetch network information (chain ID, block height, base fee). */
  async getNetworkInfo(): Promise<NetworkInfo> {
    const [head, chain, baseFeePayload] = await Promise.all([
      this.rpc<Record<string, unknown>>("qsc_head"),
      this.rpc<Record<string, unknown>>("qsc_chain"),
      this.rpc<Record<string, unknown>>("qsc_baseFee"),
    ]);
    return {
      chainId: String(chain.chain_id ?? head.chain_id ?? ""),
      blockHeight: Number(head.height ?? 0),
      baseFee: Number(baseFeePayload.base_fee ?? head.base_fee ?? 0),
      networkId: String(chain.chain_id ?? head.chain_id ?? ""),
      networkLabel: null,
    };
  }

  /** Get the current chain ID. */
  async chainId(): Promise<string> {
    const info = await this.getNetworkInfo();
    return info.chainId;
  }

  /** Query a contract (read-only, no gas). */
  async queryContract(
    contract: string,
    method: string,
    args: ContractCallArgs = {},
  ): Promise<unknown> {
    const encoded = encodeURIComponent(JSON.stringify(args));
    const response = await this.get<{ ok?: boolean; result?: unknown; error?: string }>(
      `/query?contract=${encodeURIComponent(contract)}&method=${encodeURIComponent(method)}&args=${encoded}`,
    );
    if (response.ok === false) {
      throw new BrowserSdkError(response.error ?? "query failed");
    }
    if (Object.prototype.hasOwnProperty.call(response, "result")) {
      return response.result;
    }
    return response;
  }

  /** Simulate a contract call without committing. */
  async simulateCall(call: ContractCallArgs): Promise<Record<string, unknown>> {
    return this.rpc<Record<string, unknown>>("qsc_simulate", call);
  }

  /** Estimate gas for the current block. */
  async estimateGas(): Promise<GasEstimate> {
    const result = await this.rpc<Record<string, unknown>>("qsc_gasEstimate");
    const gasLimit = Number(result.gas_limit ?? result.gasLimit ?? 0);
    const baseFee = Number(result.base_fee ?? result.baseFee ?? 0);
    const estimatedCost = Number(
      result.estimated_cost ?? result.estimatedCost ?? gasLimit * baseFee,
    );
    return { gasLimit, baseFee, estimatedCost };
  }

  /** Fetch a transaction receipt by hash. */
  async getReceipt(txHash: string): Promise<TransactionReceipt> {
    const response = await this.get<Record<string, unknown>>(
      `/receipt/${encodeURIComponent(txHash)}`,
    );
    return normalizeReceipt(txHash, response);
  }

  /** Poll for a transaction receipt until found or max attempts reached. */
  async waitForReceipt(
    txHash: string,
    maxAttempts = 30,
    delayMs = 2_000,
  ): Promise<TransactionReceipt> {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await this.getReceipt(txHash);
      } catch (error) {
        if (attempt === maxAttempts - 1) {
          throw new BrowserSdkError(
            `Receipt not found after ${maxAttempts} attempts for tx ${txHash}`,
          );
        }
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
    throw new BrowserSdkError("unreachable");
  }

  /** Fetch transaction history for an address. */
  async getTransactionHistory(
    address: string,
    limit = 20,
    cursor = 0,
  ): Promise<TransactionHistoryPage> {
    const response = await this.get<Record<string, unknown>>(
      `/address/${encodeURIComponent(address)}/txs?limit=${limit}&cursor=${Math.max(0, cursor)}`,
    );
    return {
      address: String(response.address ?? address),
      txHashes: Array.isArray(response.tx_hashes)
        ? response.tx_hashes.map((value) => String(value))
        : [],
      count: Number(response.count ?? 0),
      nextCursor:
        response.next_cursor === null || response.next_cursor === undefined
          ? null
          : Number(response.next_cursor),
    };
  }

  // ── Shielded Pool (queries) ─────────────────────────────────────────

  /** Get the shielded pool commitment Merkle root. */
  async getCommitmentRoot(): Promise<string> {
    const result = await this.queryContract("shielded", "commitment_root");
    return String((result as Record<string, unknown>).root ?? "");
  }

  /** Check if a shielded nullifier has been spent. */
  async isNullifierSpent(nullifier: string): Promise<boolean> {
    const result = await this.queryContract("shielded", "is_nullifier_spent", {
      nullifier,
    });
    return Boolean((result as Record<string, unknown>).spent);
  }

  // ── Name Service (queries) ──────────────────────────────────────────

  /** Resolve a .dili name to an address. */
  async resolveName(name: string): Promise<NameRecord> {
    return (await this.queryContract("name_service", "resolve", { name })) as NameRecord;
  }

  /** Reverse-resolve an address to a .dili name. */
  async reverseResolveName(address: string): Promise<NameRecord | null> {
    return ((await this.queryContract("name_service", "reverse_resolve", { address })) as NameRecord) ?? null;
  }

  /** Check if a name is available for registration. */
  async isNameAvailable(name: string): Promise<boolean> {
    const result = await this.queryContract("name_service", "available", { name });
    return Boolean((result as Record<string, unknown>).available);
  }

  /** Look up a full name entry (owner, target, records). */
  async lookupName(name: string): Promise<NameRecord> {
    return (await this.queryContract("name_service", "lookup", { name })) as NameRecord;
  }

  /** Get all key-value records for a name (profile). */
  async getNameRecords(name: string): Promise<Record<string, string>> {
    const result = await this.queryContract("name_service", "get_records", { name });
    const data = result as Record<string, unknown>;
    return (data.records ?? data) as Record<string, string>;
  }

  /** Get all names owned by an address. */
  async getNamesByOwner(address: string): Promise<NameRecord[]> {
    const result = await this.queryContract("name_service", "names_by_owner", { address });
    const data = result as Record<string, unknown>;
    return (data.names ?? []) as NameRecord[];
  }

  /** Query the registration cost for a name. */
  async getRegistrationCost(name: string): Promise<RegistrationCost> {
    return (await this.queryContract("name_service", "registration_cost", { name })) as RegistrationCost;
  }

  // ── Credentials (queries) ───────────────────────────────────────────

  /** Fetch a credential by commitment hash. */
  async getCredential(commitment: string): Promise<Credential> {
    return (await this.queryContract("credential", "get_credential", { commitment })) as Credential;
  }

  /** Fetch a credential schema by hash. */
  async getSchema(schemaHash: string): Promise<CredentialSchema> {
    return (await this.queryContract("credential", "get_schema", { schema_hash: schemaHash })) as CredentialSchema;
  }

  /** List all credentials held by an address. */
  async listCredentialsByHolder(holder: string): Promise<Credential[]> {
    const result = await this.queryContract("credential", "list_by_holder", { address: holder });
    return ((result as Record<string, unknown>).credentials ?? []) as Credential[];
  }

  /** List all credentials issued by an address. */
  async listCredentialsByIssuer(issuer: string): Promise<Credential[]> {
    const result = await this.queryContract("credential", "list_by_issuer", { address: issuer });
    return ((result as Record<string, unknown>).credentials ?? []) as Credential[];
  }

  // ── Multisig (queries) ──────────────────────────────────────────────

  /** Fetch a multisig wallet by ID. */
  async getMultisigWallet(walletId: string): Promise<MultisigWallet> {
    return (await this.queryContract("multisig", "wallet", { wallet_id: walletId })) as MultisigWallet;
  }

  /** Fetch a multisig transaction by wallet ID and tx ID. */
  async getMultisigTx(walletId: string, txId: number): Promise<MultisigTx> {
    return (await this.queryContract("multisig", "pending_tx", { wallet_id: walletId, tx_id: txId })) as MultisigTx;
  }

  /** List all pending transactions for a multisig wallet. */
  async listMultisigPendingTxs(walletId: string): Promise<MultisigTx[]> {
    const result = await this.queryContract("multisig", "list_pending_txs", { wallet_id: walletId });
    return ((result as Record<string, unknown>).transactions ?? []) as MultisigTx[];
  }
}

/** Create a new ChainClient for direct RPC access (no wallet needed). */
export function createChainClient(
  rpcUrl: string,
  options: ChainClientOptions = {},
): ChainClient {
  return new ChainClient(rpcUrl, options);
}
