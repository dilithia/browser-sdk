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
}

export function createChainClient(
  rpcUrl: string,
  options: ChainClientOptions = {},
): ChainClient {
  return new ChainClient(rpcUrl, options);
}
