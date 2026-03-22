export type WalletPermission = string;
export type DilithiaEventName = "accountsChanged" | "chainChanged" | "permissionsChanged" | "disconnect";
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
/** Base error for all browser SDK errors. */
export declare class BrowserSdkError extends Error {
    constructor(message: string);
}
/** Thrown when the Dilithia Wallet extension is not installed. */
export declare class ProviderNotFoundError extends BrowserSdkError {
}
/** Thrown when the RPC endpoint returns a non-2xx HTTP response. */
export declare class HttpResponseError extends BrowserSdkError {
    readonly status: number;
    readonly body: string;
    constructor(status: number, body: string);
}
/** Thrown when a JSON-RPC response contains an error object. */
export declare class JsonRpcError extends BrowserSdkError {
    readonly code?: number;
    readonly data?: unknown;
    constructor(message: string, code?: number, data?: unknown);
}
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
declare global {
    interface Window {
        dilithia?: DilithiaProvider;
    }
}
/** Get the raw Dilithia provider object. Throws if not installed. */
export declare function getDilithiaProvider(): DilithiaProvider;
/** Check if the Dilithia Wallet extension is installed. */
export declare function hasDilithiaProvider(): boolean;
/**
 * Wait for the provider to be injected (useful when script loads before extension).
 * Resolves true if found within timeoutMs, false otherwise.
 */
export declare function waitForProvider(timeoutMs?: number): Promise<boolean>;
export declare class WalletClient {
    /** Access the raw provider. Throws if not installed. */
    get provider(): DilithiaProvider;
    /** Check if the wallet is connected (provider exists). */
    get isAvailable(): boolean;
    /** Connect to the wallet. Optionally request specific permissions. */
    connect(permissions?: WalletPermission[]): Promise<WalletSession>;
    /** Request additional permissions from the user. */
    requestPermissions(permissions: WalletPermission[]): Promise<WalletPermission[]>;
    /** Get the current permission set. */
    permissions(): Promise<WalletPermission[]>;
    /** Disconnect from the wallet. */
    disconnect(): Promise<void>;
    /** Switch to a different chain. */
    switchChain(chainId: string): Promise<WalletSession>;
    /** Add a custom chain to the wallet. */
    addChain(config: AddChainConfig): Promise<void>;
    /** Get the connected public key. */
    getPublicKey(): Promise<string>;
    /** Get the list of connected account addresses. */
    accounts(): Promise<string[]>;
    /** Sign a plain text message. Offchain — no transaction, no gas. */
    signMessage(message: string): Promise<SignedMessage>;
    /** Build an ownership proof for DiliScan verification. Offchain. */
    buildOwnershipProof(challenge: string): Promise<OwnershipProof>;
    /** Sign a structured payload. Offchain — no transaction, no gas. */
    signPayload(payload: Record<string, unknown>, options?: TxOptions): Promise<SignedPayload>;
    /** Submit a raw transaction. Requires user approval. */
    sendTransaction(transaction: Record<string, unknown>, options?: TxOptions): Promise<SubmittedTransaction>;
    /** Call a contract method as a signed transaction. */
    callContract(contract: string, method: string, args?: ContractCallArgs, options?: TxOptions): Promise<SubmittedTransaction>;
    /** Transfer native tokens to an address. */
    transfer(to: string, amount: number, options?: TxOptions): Promise<SubmittedTransaction>;
    /** Subscribe to a provider event. Returns an unsubscribe function. */
    on<K extends DilithiaEventName>(eventName: K, handler: (detail: DilithiaEventPayloads[K]) => void): () => void;
    /** Deposit tokens into the shielded pool. */
    shieldedDeposit(amount: number, options?: TxOptions): Promise<ShieldedDepositResult>;
    /** Withdraw tokens from the shielded pool. */
    shieldedWithdraw(commitmentIndex: number, amount: number, recipient: string, options?: TxOptions): Promise<ShieldedWithdrawResult>;
    /** Get the shielded balance and commitments. */
    shieldedBalance(): Promise<ShieldedBalanceResult>;
    /** Generate a compliance proof (balance range, sanctions, etc). */
    shieldedComplianceProof(proofType: ComplianceProofType, params: Record<string, unknown>): Promise<ComplianceProofResult>;
    /** Register a .dili name. Cost depends on length, burned on-chain. */
    registerName(name: string): Promise<SubmittedTransaction>;
    /** Renew an existing name registration. */
    renewName(name: string): Promise<SubmittedTransaction>;
    /** Transfer name ownership to another address. */
    transferName(name: string, newOwner: string): Promise<SubmittedTransaction>;
    /** Set the resolution target address for a name. */
    setNameTarget(name: string, target: string): Promise<SubmittedTransaction>;
    /** Set a key-value record on a name (profile field). */
    setNameRecord(name: string, key: string, value: string): Promise<SubmittedTransaction>;
    /** Release a name, removing the registration. */
    releaseName(name: string): Promise<SubmittedTransaction>;
    /** Register a credential schema with typed attributes. */
    registerSchema(name: string, version: string, attributes: SchemaAttribute[]): Promise<SubmittedTransaction>;
    /** Issue a credential to a holder. */
    issueCredential(holder: string, schemaHash: string, commitment: string): Promise<SubmittedTransaction>;
    /** Revoke a credential by commitment hash. Only callable by issuer. */
    revokeCredential(commitment: string): Promise<SubmittedTransaction>;
    /** Verify a selective disclosure proof against the credential contract. */
    verifyCredentialProof(commitment: string, schemaHash: string, proof: string, revealedAttributes?: Record<string, unknown>, predicates?: SelectiveDisclosure[]): Promise<ProofVerificationResult>;
    /** Create a new multisig wallet with the given signers and threshold. */
    createMultisig(walletId: string, signers: string[], threshold: number): Promise<SubmittedTransaction>;
    /** Propose a new transaction on a multisig wallet. */
    proposeTx(walletId: string, contract: string, method: string, args: ContractCallArgs): Promise<SubmittedTransaction>;
    /** Approve a pending multisig transaction. */
    approveMultisigTx(walletId: string, txId: number): Promise<SubmittedTransaction>;
    /** Execute a multisig transaction once threshold approvals are met. */
    executeMultisigTx(walletId: string, txId: number): Promise<SubmittedTransaction>;
    /** Revoke a previously given approval on a multisig transaction. */
    revokeMultisigApproval(walletId: string, txId: number): Promise<SubmittedTransaction>;
    /** Add a new signer to a multisig wallet. Must be called via multisig governance. */
    addMultisigSigner(walletId: string, signer: string): Promise<SubmittedTransaction>;
    /** Remove a signer from a multisig wallet. Must be called via multisig governance. */
    removeMultisigSigner(walletId: string, signer: string): Promise<SubmittedTransaction>;
}
/** Create a new WalletClient instance. */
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
export declare function buildOwnershipProof(challenge: string): Promise<OwnershipProof>;
export declare function signPayload(payload: Record<string, unknown>, options?: TxOptions): Promise<SignedPayload>;
export declare function sendTransaction(transaction: Record<string, unknown>, options?: TxOptions): Promise<SubmittedTransaction>;
export declare function callContract(contract: string, method: string, args?: ContractCallArgs, options?: TxOptions): Promise<SubmittedTransaction>;
export declare function transfer(to: string, amount: number, options?: TxOptions): Promise<SubmittedTransaction>;
export declare function on<K extends DilithiaEventName>(eventName: K, handler: (detail: DilithiaEventPayloads[K]) => void): () => void;
export declare function shieldedDeposit(amount: number, options?: TxOptions): Promise<ShieldedDepositResult>;
export declare function shieldedWithdraw(commitmentIndex: number, amount: number, recipient: string, options?: TxOptions): Promise<ShieldedWithdrawResult>;
export declare function shieldedComplianceProof(proofType: ComplianceProofType, params: Record<string, unknown>): Promise<ComplianceProofResult>;
export declare function registerName(name: string): Promise<SubmittedTransaction>;
export declare function renewName(name: string): Promise<SubmittedTransaction>;
export declare function transferName(name: string, newOwner: string): Promise<SubmittedTransaction>;
export declare function setNameTarget(name: string, target: string): Promise<SubmittedTransaction>;
export declare function setNameRecord(name: string, key: string, value: string): Promise<SubmittedTransaction>;
export declare function releaseName(name: string): Promise<SubmittedTransaction>;
export declare function registerSchema(name: string, version: string, attributes: SchemaAttribute[]): Promise<SubmittedTransaction>;
export declare function issueCredential(holder: string, schemaHash: string, commitment: string): Promise<SubmittedTransaction>;
export declare function revokeCredential(commitment: string): Promise<SubmittedTransaction>;
export declare function createMultisig(walletId: string, signers: string[], threshold: number): Promise<SubmittedTransaction>;
export declare function proposeTx(walletId: string, contract: string, method: string, args: ContractCallArgs): Promise<SubmittedTransaction>;
export declare function approveMultisigTx(walletId: string, txId: number): Promise<SubmittedTransaction>;
export declare function executeMultisigTx(walletId: string, txId: number): Promise<SubmittedTransaction>;
export declare function revokeMultisigApproval(walletId: string, txId: number): Promise<SubmittedTransaction>;
export declare function addMultisigSigner(walletId: string, signer: string): Promise<SubmittedTransaction>;
export declare function removeMultisigSigner(walletId: string, signer: string): Promise<SubmittedTransaction>;
export declare class ChainClient {
    readonly rpcUrl: string;
    readonly baseUrl: string;
    private readonly fetchImpl;
    private readonly defaultHeaders;
    private readonly timeoutMs;
    constructor(rpcUrl: string, options?: ChainClientOptions);
    private rpc;
    private get;
    /** Fetch the balance for an address. */
    getBalance(address: string): Promise<AccountBalance>;
    /** Fetch the next nonce for an address. */
    getNextNonce(address: string): Promise<number>;
    /** @deprecated Use getNextNonce */
    getNonce(address: string): Promise<number>;
    /** Fetch network information (chain ID, block height, base fee). */
    getNetworkInfo(): Promise<NetworkInfo>;
    /** Get the current chain ID. */
    chainId(): Promise<string>;
    /** Query a contract (read-only, no gas). */
    queryContract(contract: string, method: string, args?: ContractCallArgs): Promise<unknown>;
    /** Simulate a contract call without committing. */
    simulateCall(call: ContractCallArgs): Promise<Record<string, unknown>>;
    /** Estimate gas for the current block. */
    estimateGas(): Promise<GasEstimate>;
    /** Fetch a transaction receipt by hash. */
    getReceipt(txHash: string): Promise<TransactionReceipt>;
    /** Poll for a transaction receipt until found or max attempts reached. */
    waitForReceipt(txHash: string, maxAttempts?: number, delayMs?: number): Promise<TransactionReceipt>;
    /** Fetch transaction history for an address. */
    getTransactionHistory(address: string, limit?: number, cursor?: number): Promise<TransactionHistoryPage>;
    /** Get the shielded pool commitment Merkle root. */
    getCommitmentRoot(): Promise<string>;
    /** Check if a shielded nullifier has been spent. */
    isNullifierSpent(nullifier: string): Promise<boolean>;
    /** Resolve a .dili name to an address. */
    resolveName(name: string): Promise<NameRecord>;
    /** Reverse-resolve an address to a .dili name. */
    reverseResolveName(address: string): Promise<NameRecord | null>;
    /** Check if a name is available for registration. */
    isNameAvailable(name: string): Promise<boolean>;
    /** Look up a full name entry (owner, target, records). */
    lookupName(name: string): Promise<NameRecord>;
    /** Get all key-value records for a name (profile). */
    getNameRecords(name: string): Promise<Record<string, string>>;
    /** Get all names owned by an address. */
    getNamesByOwner(address: string): Promise<NameRecord[]>;
    /** Query the registration cost for a name. */
    getRegistrationCost(name: string): Promise<RegistrationCost>;
    /** Fetch a credential by commitment hash. */
    getCredential(commitment: string): Promise<Credential>;
    /** Fetch a credential schema by hash. */
    getSchema(schemaHash: string): Promise<CredentialSchema>;
    /** List all credentials held by an address. */
    listCredentialsByHolder(holder: string): Promise<Credential[]>;
    /** List all credentials issued by an address. */
    listCredentialsByIssuer(issuer: string): Promise<Credential[]>;
    /** Fetch a multisig wallet by ID. */
    getMultisigWallet(walletId: string): Promise<MultisigWallet>;
    /** Fetch a multisig transaction by wallet ID and tx ID. */
    getMultisigTx(walletId: string, txId: number): Promise<MultisigTx>;
    /** List all pending transactions for a multisig wallet. */
    listMultisigPendingTxs(walletId: string): Promise<MultisigTx[]>;
}
/** Create a new ChainClient for direct RPC access (no wallet needed). */
export declare function createChainClient(rpcUrl: string, options?: ChainClientOptions): ChainClient;
