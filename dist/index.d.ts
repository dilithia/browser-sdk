// Types
export type DilithiaEventName = "accountsChanged" | "chainChanged" | "permissionsChanged" | "disconnect";
export type DilithiaConnectResult = { address: string; publicKey: string; networkId: string; networkLabel: string | null; permissions: string[]; chainId: string; rpcUrl: string; mode: string; };
export type DilithiaSignedMessage = { algorithm: string; address: string; publicKey: string; message: string; signature: string; };
export type DilithiaSignedPayload = { algorithm: string; address: string; publicKey: string; signature: string; payload: Record<string, unknown>; payload_json: string; };
export type DilithiaProvider = { isDilithia: true; providerVersion?: string; supportedMethods?: string[]; enable: () => Promise<DilithiaConnectResult>; request: (args: { method: string; params?: Record<string, unknown> }) => Promise<unknown>; on: (eventName: DilithiaEventName, handler: (detail: unknown) => void) => () => void; removeListener: (eventName: DilithiaEventName, handler: (detail: unknown) => void) => void; };
export type TxOptions = { paymaster?: string; };
export type TransactionResult = { accepted: boolean; txHash: string; };
export type BalanceResult = { balance: string; address: string; };
export type Receipt = { txHash: string; blockHeight: number; status: string; result?: unknown; error?: string; gasUsed: number; feePaid: number; };
export type GasEstimate = { gasLimit: number; baseFee: number; estimatedCost: number; };
export type NetworkInfo = { chainId: string; blockHeight: number; baseFee: number; networkId: string; networkLabel: string | null; };
export type ShieldedDepositResult = { commitment: string; txHash: string; };
export type ShieldedWithdrawResult = { nullifier: string; proof: string; txHash: string; };
export type ShieldedBalanceResult = { commitments: string[]; totalValue: number; };
export type ComplianceProofType = "not_on_sanctions" | "tax_paid" | "balance_range";

declare global { interface Window { dilithia?: DilithiaProvider; } }

// Layer 1: Wallet
export declare function getDilithiaProvider(): DilithiaProvider;
export declare function hasDilithiaProvider(): boolean;
export declare function connect(permissions?: string[]): Promise<DilithiaConnectResult>;
export declare function requestPermissions(permissions: string[]): Promise<string[]>;
export declare function permissions(): Promise<string[]>;
export declare function disconnect(): Promise<void>;
export declare function switchChain(chainId: string): Promise<DilithiaConnectResult>;
export declare function addChain(config: { chainId: string; rpcUrl: string; networkLabel?: string; }): Promise<void>;
export declare function getPublicKey(): Promise<string>;
export declare function accounts(): Promise<string[]>;
export declare function signMessage(message: string): Promise<DilithiaSignedMessage>;
export declare function buildOwnershipProof(challenge: string): Promise<Record<string, unknown>>;
export declare function signPayload(payload: Record<string, unknown>, options?: TxOptions): Promise<DilithiaSignedPayload>;
export declare function sendTransaction(transaction: Record<string, unknown>, options?: TxOptions): Promise<TransactionResult>;
export declare function callContract(contract: string, method: string, args?: Record<string, unknown>, options?: TxOptions): Promise<TransactionResult>;
export declare function transfer(to: string, amount: number, options?: TxOptions): Promise<TransactionResult>;
export declare function on(eventName: DilithiaEventName, handler: (detail: unknown) => void): () => void;
export declare function shieldedDeposit(amount: number, options?: TxOptions): Promise<ShieldedDepositResult>;
export declare function shieldedWithdraw(commitmentIndex: number, amount: number, recipient: string, options?: TxOptions): Promise<ShieldedWithdrawResult>;
export declare function shieldedComplianceProof(proofType: ComplianceProofType, params: Record<string, unknown>): Promise<{ proof: string; publicInputs: string }>;

// Layer 2: Chain Client
export declare class ChainClient {
  constructor(rpcUrl: string);
  getBalance(address: string): Promise<BalanceResult>;
  getNonce(address: string): Promise<{ next_nonce: number }>;
  getNetworkInfo(): Promise<NetworkInfo>;
  chainId(): Promise<string>;
  queryContract(contract: string, method: string, args?: Record<string, unknown>): Promise<unknown>;
  simulateCall(call: Record<string, unknown>): Promise<unknown>;
  estimateGas(call: Record<string, unknown>): Promise<GasEstimate>;
  getReceipt(txHash: string): Promise<Receipt>;
  waitForReceipt(txHash: string, maxAttempts?: number, delayMs?: number): Promise<Receipt>;
  getTransactionHistory(address: string, limit?: number, offset?: number): Promise<Receipt[]>;
  getCommitmentRoot(): Promise<string>;
  isNullifierSpent(nullifier: string): Promise<boolean>;
}
export declare function createChainClient(rpcUrl: string): ChainClient;
