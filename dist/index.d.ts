export type WalletPermission = string;
export type DilithiaEventName = "accountsChanged" | "chainChanged" | "permissionsChanged" | "disconnect";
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
    on: <K extends DilithiaEventName>(eventName: K, handler: (detail: DilithiaEventPayloads[K]) => void) => () => void;
    removeListener: <K extends DilithiaEventName>(eventName: K, handler: (detail: DilithiaEventPayloads[K]) => void) => void;
};
export declare class BrowserSdkError extends Error {
    constructor(message: string);
}
export declare class ProviderNotFoundError extends BrowserSdkError {
}
export declare class HttpResponseError extends BrowserSdkError {
    readonly status: number;
    readonly body: string;
    constructor(status: number, body: string);
}
export declare class JsonRpcError extends BrowserSdkError {
    readonly code?: number;
    readonly data?: unknown;
    constructor(message: string, code?: number, data?: unknown);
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
export declare function getDilithiaProvider(): DilithiaProvider;
export declare function hasDilithiaProvider(): boolean;
export declare class WalletClient {
    get provider(): DilithiaProvider;
    connect(permissions?: WalletPermission[]): Promise<WalletSession>;
    requestPermissions(permissions: WalletPermission[]): Promise<WalletPermission[]>;
    permissions(): Promise<WalletPermission[]>;
    disconnect(): Promise<void>;
    switchChain(chainId: string): Promise<WalletSession>;
    addChain(config: AddChainConfig): Promise<void>;
    getPublicKey(): Promise<string>;
    accounts(): Promise<string[]>;
    signMessage(message: string): Promise<SignedMessage>;
    buildOwnershipProof(challenge: string): Promise<Record<string, unknown>>;
    signPayload(payload: Record<string, unknown>, options?: TxOptions): Promise<SignedPayload>;
    sendTransaction(transaction: TransactionRequest, options?: TxOptions): Promise<SubmittedTransaction>;
    callContract(contract: string, method: string, args?: ContractArguments, options?: TxOptions): Promise<SubmittedTransaction>;
    transfer(to: string, amount: number, options?: TxOptions): Promise<SubmittedTransaction>;
    on<K extends DilithiaEventName>(eventName: K, handler: (detail: DilithiaEventPayloads[K]) => void): () => void;
    shieldedDeposit(amount: number, options?: TxOptions): Promise<ShieldedDepositResult>;
    shieldedWithdraw(commitmentIndex: number, amount: number, recipient: string, options?: TxOptions): Promise<ShieldedWithdrawResult>;
    shieldedComplianceProof(proofType: ComplianceProofType, params: Record<string, unknown>): Promise<ComplianceProofResult>;
}
export declare function createWalletClient(): WalletClient;
export declare function connect(permissions?: WalletPermission[]): Promise<WalletSession>;
export declare function requestPermissions(permissions: WalletPermission[]): Promise<WalletPermission[]>;
export declare function permissions(): Promise<WalletPermission[]>;
export declare function disconnect(): Promise<void>;
export declare function switchChain(chainId: string): Promise<WalletSession>;
export declare function addChain(config: AddChainConfig): Promise<void>;
export declare function getPublicKey(): Promise<string>;
export declare function accounts(): Promise<string[]>;
export declare function signMessage(message: string): Promise<SignedMessage>;
export declare function buildOwnershipProof(challenge: string): Promise<Record<string, unknown>>;
export declare function signPayload(payload: Record<string, unknown>, options?: TxOptions): Promise<SignedPayload>;
export declare function sendTransaction(transaction: TransactionRequest, options?: TxOptions): Promise<SubmittedTransaction>;
export declare function callContract(contract: string, method: string, args?: ContractArguments, options?: TxOptions): Promise<SubmittedTransaction>;
export declare function transfer(to: string, amount: number, options?: TxOptions): Promise<SubmittedTransaction>;
export declare function on<K extends DilithiaEventName>(eventName: K, handler: (detail: DilithiaEventPayloads[K]) => void): () => void;
export declare function shieldedDeposit(amount: number, options?: TxOptions): Promise<ShieldedDepositResult>;
export declare function shieldedWithdraw(commitmentIndex: number, amount: number, recipient: string, options?: TxOptions): Promise<ShieldedWithdrawResult>;
export declare function shieldedComplianceProof(proofType: ComplianceProofType, params: Record<string, unknown>): Promise<ComplianceProofResult>;
export declare class ChainClient {
    readonly rpcUrl: string;
    readonly baseUrl: string;
    private readonly fetchImpl;
    private readonly defaultHeaders;
    constructor(rpcUrl: string, options?: ChainClientOptions);
    private rpc;
    private get;
    getBalance(address: string): Promise<AccountBalance>;
    getNextNonce(address: string): Promise<number>;
    getNonce(address: string): Promise<number>;
    getNetworkInfo(): Promise<NetworkInfo>;
    chainId(): Promise<string>;
    queryContract(contract: string, method: string, args?: ContractArguments): Promise<unknown>;
    simulateCall(call: SimulationRequest): Promise<SimulationResult>;
    estimateGas(_call?: SimulationRequest): Promise<GasEstimate>;
    getReceipt(txHash: string): Promise<TransactionReceipt>;
    waitForReceipt(txHash: string, maxAttempts?: number, delayMs?: number): Promise<TransactionReceipt>;
    getTransactionHistory(address: string, limit?: number, cursor?: number): Promise<TransactionHistoryPage>;
    getCommitmentRoot(): Promise<string>;
    isNullifierSpent(nullifier: string): Promise<boolean>;
}
export declare function createChainClient(rpcUrl: string, options?: ChainClientOptions): ChainClient;
