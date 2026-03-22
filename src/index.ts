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

export type SignedMessage = {
  algorithm: string;
  address: string;
  publicKey: string;
  message: string;
  signature: string;
};

export type SignedPayload = {
  algorithm: string;
  address: string;
  publicKey: string;
  signature: string;
  payload: Record<string, unknown>;
  payload_json: string;
};

export type SubmittedTransaction = {
  accepted: boolean;
  txHash: string;
};

export type AccountBalance = {
  balance: string;
  address: string;
};

export type TransactionReceipt = {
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

export type TransactionHistoryPage = {
  address: string;
  txHashes: string[];
  count: number;
  nextCursor: number | null;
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

export type ComplianceProofResult = {
  proof: string;
  publicInputs: string;
};

// ── Name Service Types ────────────────────────────────────────────────

export type NameRecord = {
  name: string;
  address: string;
  owner?: string;
  target?: string;
  records?: Record<string, string>;
  registeredAt?: number;
  expiresAt?: number;
};

export type RegistrationCost = {
  name: string;
  cost: number;
  duration?: number;
};

// ── Credential Types ─────────────────────────────────────────────────

export type SchemaAttribute = {
  name: string;
  type: "string" | "u64" | "bool";
};

export type CredentialSchema = {
  name: string;
  version?: string;
  attributes: SchemaAttribute[];
  schemaHash?: string;
};

export type Credential = {
  commitment: string;
  issuer: string;
  holder: string;
  schemaHash: string;
  status: "active" | "revoked";
};

export type SelectiveDisclosure = {
  attribute: string;
  type: "eq" | "gt" | "lt" | "range" | "membership" | "not_membership";
  value?: unknown;
  min?: number;
  max?: number;
  set?: unknown[];
};

export type ProofVerificationResult = {
  valid: boolean;
  commitment?: string;
  reason?: string;
};

// ── Multisig Types ───────────────────────────────────────────────────

export type MultisigWallet = {
  wallet_id: string;
  signers: string[];
  threshold: number;
  creator: string;
};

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

export type ChainClientOptions = {
  fetch?: typeof fetch;
  headers?: Record<string, string>;
};

export type AddChainConfig = {
  chainId: string;
  rpcUrl: string;
  networkLabel?: string;
};

export type TxOptions = {
  paymaster?: string;
};

export type SimulationRequest = Record<string, unknown>;
export type SimulationResult = Record<string, unknown>;
export type TransactionRequest = Record<string, unknown>;
export type ContractArguments = Record<string, unknown>;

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

export class BrowserSdkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class ProviderNotFoundError extends BrowserSdkError {}

export class HttpResponseError extends BrowserSdkError {
  readonly status: number;
  readonly body: string;

  constructor(status: number, body: string) {
    super(`HTTP ${status}: ${body}`);
    this.status = status;
    this.body = body;
  }
}

export class JsonRpcError extends BrowserSdkError {
  readonly code?: number;
  readonly data?: unknown;

  constructor(message: string, code?: number, data?: unknown) {
    super(message);
    this.code = code;
    this.data = data;
  }
}

declare global {
  interface Window {
    dilithia?: DilithiaProvider;
  }
}

export type DilithiaConnectResult = WalletSession;
export type DilithiaSignedMessage = SignedMessage;
export type DilithiaSignedPayload = SignedPayload;
export type TransactionResult = SubmittedTransaction;
export type BalanceResult = AccountBalance;
export type Receipt = TransactionReceipt;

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

export function getDilithiaProvider(): DilithiaProvider {
  return requireProvider();
}

export function hasDilithiaProvider(): boolean {
  return typeof window !== "undefined" && Boolean(window.dilithia && window.dilithia.isDilithia);
}

export class WalletClient {
  get provider(): DilithiaProvider {
    return requireProvider();
  }

  async connect(permissions?: WalletPermission[]): Promise<WalletSession> {
    return providerRequest<WalletSession>(
      "dilithia_connect",
      permissions ? { permissions } : {},
    );
  }

  async requestPermissions(permissions: WalletPermission[]): Promise<WalletPermission[]> {
    return providerRequest<WalletPermission[]>("dilithia_requestPermissions", { permissions });
  }

  async permissions(): Promise<WalletPermission[]> {
    return providerRequest<WalletPermission[]>("dilithia_permissions");
  }

  async disconnect(): Promise<void> {
    await providerRequest<void>("dilithia_disconnect");
  }

  async switchChain(chainId: string): Promise<WalletSession> {
    return providerRequest<WalletSession>("dilithia_switchChain", { chainId });
  }

  async addChain(config: AddChainConfig): Promise<void> {
    await providerRequest<void>("dilithia_addChain", config);
  }

  async getPublicKey(): Promise<string> {
    return providerRequest<string>("dilithia_getPublicKey");
  }

  async accounts(): Promise<string[]> {
    return providerRequest<string[]>("dilithia_accounts");
  }

  async signMessage(message: string): Promise<SignedMessage> {
    return providerRequest<SignedMessage>("dilithia_signMessage", { message });
  }

  async buildOwnershipProof(challenge: string): Promise<Record<string, unknown>> {
    return providerRequest<Record<string, unknown>>("dilithia_buildOwnershipProof", {
      challenge,
    });
  }

  async signPayload(
    payload: Record<string, unknown>,
    options: TxOptions = {},
  ): Promise<SignedPayload> {
    return providerRequest<SignedPayload>(
      "dilithia_signPayload",
      withTxOptions({ payload }, options),
    );
  }

  async sendTransaction(
    transaction: TransactionRequest,
    options: TxOptions = {},
  ): Promise<SubmittedTransaction> {
    return providerRequest<SubmittedTransaction>(
      "dilithia_sendTransaction",
      withTxOptions({ transaction }, options),
    );
  }

  async callContract(
    contract: string,
    method: string,
    args: ContractArguments = {},
    options: TxOptions = {},
  ): Promise<SubmittedTransaction> {
    return providerRequest<SubmittedTransaction>(
      "dilithia_callContract",
      withTxOptions({ contract, method, args }, options),
    );
  }

  async transfer(
    to: string,
    amount: number,
    options: TxOptions = {},
  ): Promise<SubmittedTransaction> {
    return this.callContract("token", "transfer", { to, amount }, options);
  }

  on<K extends DilithiaEventName>(
    eventName: K,
    handler: (detail: DilithiaEventPayloads[K]) => void,
  ): () => void {
    return this.provider.on(eventName, handler);
  }

  async shieldedDeposit(
    amount: number,
    options: TxOptions = {},
  ): Promise<ShieldedDepositResult> {
    return providerRequest<ShieldedDepositResult>(
      "dilithia_shieldedDeposit",
      withTxOptions({ amount }, options),
    );
  }

  async shieldedWithdraw(
    commitmentIndex: number,
    amount: number,
    recipient: string,
    options: TxOptions = {},
  ): Promise<ShieldedWithdrawResult> {
    return providerRequest<ShieldedWithdrawResult>(
      "dilithia_shieldedWithdraw",
      withTxOptions({ commitmentIndex, amount, recipient }, options),
    );
  }

  async shieldedComplianceProof(
    proofType: ComplianceProofType,
    params: Record<string, unknown>,
  ): Promise<ComplianceProofResult> {
    return providerRequest<ComplianceProofResult>("dilithia_shieldedComplianceProof", {
      proofType,
      ...params,
    });
  }

  // ── Name Service (mutations via wallet signing) ─────────────────────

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

  // ── Credentials (mutations via wallet signing) ──────────────────────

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

  // ── Multisig (mutations via wallet signing) ─────────────────────────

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
    args: Record<string, unknown>,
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

  /** Add a new signer to a multisig wallet. */
  async addMultisigSigner(walletId: string, signer: string): Promise<SubmittedTransaction> {
    return this.callContract("multisig", "add_signer", { wallet_id: walletId, signer });
  }

  /** Remove a signer from a multisig wallet. */
  async removeMultisigSigner(walletId: string, signer: string): Promise<SubmittedTransaction> {
    return this.callContract("multisig", "remove_signer", { wallet_id: walletId, signer });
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
}

export function createWalletClient(): WalletClient {
  return new WalletClient();
}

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
): Promise<Record<string, unknown>> {
  return createWalletClient().buildOwnershipProof(challenge);
}

export async function signPayload(
  payload: Record<string, unknown>,
  options: TxOptions = {},
): Promise<SignedPayload> {
  return createWalletClient().signPayload(payload, options);
}

export async function sendTransaction(
  transaction: TransactionRequest,
  options: TxOptions = {},
): Promise<SubmittedTransaction> {
  return createWalletClient().sendTransaction(transaction, options);
}

export async function callContract(
  contract: string,
  method: string,
  args: ContractArguments = {},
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

export class ChainClient {
  readonly rpcUrl: string;
  readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly defaultHeaders: Record<string, string>;

  constructor(rpcUrl: string, options: ChainClientOptions = {}) {
    this.rpcUrl = rpcUrl.replace(/\/+$/, "");
    this.baseUrl = this.rpcUrl.replace(/\/rpc\/?$/, "");
    this.fetchImpl = options.fetch ?? fetch;
    this.defaultHeaders = options.headers ?? {};
  }

  private async rpc<T>(
    method: string,
    params: Record<string, unknown> = {},
  ): Promise<T> {
    const res = await this.fetchImpl(this.rpcUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...this.defaultHeaders,
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    if (!res.ok) {
      throw new HttpResponseError(res.status, await res.text());
    }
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
  }

  private async get<T>(path: string): Promise<T> {
    const res = await this.fetchImpl(`${this.baseUrl}${path}`, {
      headers: this.defaultHeaders,
    });
    if (!res.ok) {
      throw new HttpResponseError(res.status, await res.text());
    }
    return res.json() as Promise<T>;
  }

  async getBalance(address: string): Promise<AccountBalance> {
    return this.get<AccountBalance>(`/balance/${encodeURIComponent(address)}`);
  }

  async getNextNonce(address: string): Promise<number> {
    const response = await this.get<{ next_nonce?: number; nextNonce?: number }>(
      `/nonce/${encodeURIComponent(address)}`,
    );
    return Number(response.next_nonce ?? response.nextNonce ?? 0);
  }

  async getNonce(address: string): Promise<number> {
    return this.getNextNonce(address);
  }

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

  async chainId(): Promise<string> {
    const info = await this.getNetworkInfo();
    return info.chainId;
  }

  async queryContract(
    contract: string,
    method: string,
    args: ContractArguments = {},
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

  async simulateCall(call: SimulationRequest): Promise<SimulationResult> {
    return this.rpc<SimulationResult>("qsc_simulate", call);
  }

  async estimateGas(_call?: SimulationRequest): Promise<GasEstimate> {
    const result = await this.rpc<Record<string, unknown>>("qsc_gasEstimate");
    const gasLimit = Number(result.gas_limit ?? result.gasLimit ?? 0);
    const baseFee = Number(result.base_fee ?? result.baseFee ?? 0);
    const estimatedCost = Number(
      result.estimated_cost ?? result.estimatedCost ?? gasLimit * baseFee,
    );
    return { gasLimit, baseFee, estimatedCost };
  }

  async getReceipt(txHash: string): Promise<TransactionReceipt> {
    const response = await this.get<Record<string, unknown>>(
      `/receipt/${encodeURIComponent(txHash)}`,
    );
    return normalizeReceipt(txHash, response);
  }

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

  async getCommitmentRoot(): Promise<string> {
    const result = await this.queryContract("shielded", "commitment_root");
    return String((result as Record<string, unknown>).root ?? "");
  }

  async isNullifierSpent(nullifier: string): Promise<boolean> {
    const result = await this.queryContract("shielded", "is_nullifier_spent", {
      nullifier,
    });
    return Boolean((result as Record<string, unknown>).spent);
  }

  // ── Name Service (read-only queries) ────────────────────────────────

  /** Resolve a .dili name to an address. */
  async resolveName(name: string): Promise<NameRecord> {
    const result = await this.queryContract("name_service", "resolve", { name });
    return result as NameRecord;
  }

  /** Reverse-resolve an address to a .dili name. */
  async reverseResolveName(address: string): Promise<NameRecord | null> {
    const result = await this.queryContract("name_service", "reverse_resolve", { address });
    return (result as NameRecord) ?? null;
  }

  /** Check if a name is available for registration. */
  async isNameAvailable(name: string): Promise<boolean> {
    const result = await this.queryContract("name_service", "available", { name });
    return Boolean((result as Record<string, unknown>).available);
  }

  /** Look up full name entry with owner, target, records. */
  async lookupName(name: string): Promise<NameRecord> {
    const result = await this.queryContract("name_service", "lookup", { name });
    return result as NameRecord;
  }

  /** Get all key-value records for a name (profile fields). */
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
    const result = await this.queryContract("name_service", "registration_cost", { name });
    return result as RegistrationCost;
  }

  // ── Credentials (read-only queries) ─────────────────────────────────

  /** Fetch a credential by commitment hash. */
  async getCredential(commitment: string): Promise<Credential> {
    const result = await this.queryContract("credential", "get_credential", { commitment });
    return result as Credential;
  }

  /** Fetch a credential schema by hash. */
  async getSchema(schemaHash: string): Promise<CredentialSchema> {
    const result = await this.queryContract("credential", "get_schema", { schema_hash: schemaHash });
    return result as CredentialSchema;
  }

  /** List all credentials held by an address. */
  async listCredentialsByHolder(holder: string): Promise<Credential[]> {
    const result = await this.queryContract("credential", "list_by_holder", { address: holder });
    const data = result as Record<string, unknown>;
    return (data.credentials ?? []) as Credential[];
  }

  /** List all credentials issued by an address. */
  async listCredentialsByIssuer(issuer: string): Promise<Credential[]> {
    const result = await this.queryContract("credential", "list_by_issuer", { address: issuer });
    const data = result as Record<string, unknown>;
    return (data.credentials ?? []) as Credential[];
  }

  // ── Multisig (read-only queries) ────────────────────────────────────

  /** Fetch a multisig wallet by ID. */
  async getMultisigWallet(walletId: string): Promise<MultisigWallet> {
    const result = await this.queryContract("multisig", "get_wallet", { wallet_id: walletId });
    return result as MultisigWallet;
  }

  /** Fetch a multisig transaction by wallet and tx ID. */
  async getMultisigTx(walletId: string, txId: number): Promise<MultisigTx> {
    const result = await this.queryContract("multisig", "get_tx", { wallet_id: walletId, tx_id: txId });
    return result as MultisigTx;
  }

  /** List all pending transactions for a multisig wallet. */
  async listMultisigPendingTxs(walletId: string): Promise<MultisigTx[]> {
    const result = await this.queryContract("multisig", "list_pending_txs", { wallet_id: walletId });
    const data = result as Record<string, unknown>;
    return (data.transactions ?? []) as MultisigTx[];
  }
}

// ── Name Service convenience exports ──────────────────────────────────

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

// ── Credential convenience exports ────────────────────────────────────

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

// ── Multisig convenience exports ──────────────────────────────────────

export async function createMultisig(
  walletId: string, signers: string[], threshold: number,
): Promise<SubmittedTransaction> {
  return createWalletClient().createMultisig(walletId, signers, threshold);
}

export async function proposeTx(
  walletId: string, contract: string, method: string, args: Record<string, unknown>,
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

export function createChainClient(
  rpcUrl: string,
  options: ChainClientOptions = {},
): ChainClient {
  return new ChainClient(rpcUrl, options);
}
