# Dilithia Browser SDK

Browser SDK for building dapps that integrate with the [Dilithia Wallet](https://github.com/dilithia/dilithia-wallet-extension) Chrome extension.

**Package:** `@dilithia/browser-sdk` | **Version:** 0.2.0

[Documentation](https://dilithia.github.io/languages-sdk/) | [Wallet Extension](https://github.com/dilithia/dilithia-wallet-extension)

---

## Install

```bash
npm install @dilithia/browser-sdk
```

---

## Quick Start

```typescript
import {
  createWalletClient,
  hasDilithiaProvider,
  createChainClient,
} from "@dilithia/browser-sdk";

// 1. Detect the wallet extension
if (!hasDilithiaProvider()) {
  throw new Error("Please install the Dilithia Wallet extension.");
}

// 2. Create the recommended wallet client
const wallet = createWalletClient();

// 3. Connect and request permissions
const session = await wallet.connect(["dilithia_signPayload"]);
console.log("Connected:", session.address, "on chain", session.chainId);

// 4. Create a read-only chain client
const chain = createChainClient(session.rpcUrl);

// 5. Check balance
const { balance } = await chain.getBalance(session.address);
console.log("Balance:", balance);

// 6. Transfer tokens
const tx = await wallet.transfer("dili1recipient", 50);
console.log("Submitted:", tx.txHash);

// 7. Wait for confirmation
const receipt = await chain.waitForReceipt(tx.txHash);
console.log("Confirmed at block", receipt.blockHeight, "| status:", receipt.status);
```

---

## Recommended API Shape

For most applications, the cleanest setup is:

- `WalletClient` for wallet-facing operations such as `connect()`, `signMessage()`, `sendTransaction()`, and shielded flows.
- `ChainClient` for read-only RPC and REST access such as balances, receipts, queries, history, and gas estimates.

The package also exports flat convenience helpers such as `connect()` and `transfer()`. They are useful for quick scripts, but `createWalletClient()` and `createChainClient()` are the preferred long-lived API surface for apps and frameworks.

---

## API Reference

### Client Factories

#### `createWalletClient()`

Create a typed wallet-facing client.

```typescript
function createWalletClient(): WalletClient
```

```typescript
const wallet = createWalletClient();
const session = await wallet.connect();
const signature = await wallet.signMessage("hello");
```

---

#### `createChainClient(rpcUrl, options?)`

Create a read-only client for node RPC and REST APIs.

```typescript
function createChainClient(
  rpcUrl: string,
  options?: ChainClientOptions,
): ChainClient
```

```typescript
const chain = createChainClient("http://127.0.0.1:8000/rpc");
const network = await chain.getNetworkInfo();
```

---

### Provider Detection

#### `hasDilithiaProvider()`

Check whether the Dilithia Wallet extension is installed and injected.

```typescript
function hasDilithiaProvider(): boolean
```

**Returns:** `true` if `window.dilithia` exists and has `isDilithia === true`.

---

#### `getDilithiaProvider()`

Get the raw provider object for advanced use cases.

```typescript
function getDilithiaProvider(): DilithiaProvider
```

**Returns:** The `DilithiaProvider` object attached to `window.dilithia`.

**Throws:** If the provider is not found.

---

### Connection & Network

#### `connect(permissions?)`

Connect to the wallet. The wallet prompts the user for approval.

```typescript
function connect(permissions?: string[]): Promise<DilithiaConnectResult>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `permissions` | `string[]` (optional) | Permissions to request on connect |

**Returns:** `DilithiaConnectResult` with the connected account details.

```typescript
const session = await connect(["dilithia_signPayload"]);
// session.address, session.publicKey, session.chainId, ...
```

---

#### `requestPermissions(permissions)`

Request additional permissions after connecting.

```typescript
function requestPermissions(permissions: string[]): Promise<string[]>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `permissions` | `string[]` | Permissions to request |

**Returns:** The granted permissions array.

---

#### `permissions()`

Get the current set of granted permissions.

```typescript
function permissions(): Promise<string[]>
```

**Returns:** Array of permission strings.

---

#### `disconnect()`

Disconnect from the wallet. Clears the active session.

```typescript
function disconnect(): Promise<void>
```

---

#### `switchChain(chainId)`

Switch the wallet to a different chain.

```typescript
function switchChain(chainId: string): Promise<DilithiaConnectResult>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `chainId` | `string` | The chain ID to switch to |

**Returns:** Updated `DilithiaConnectResult` reflecting the new chain.

---

#### `addChain(config)`

Register a new chain with the wallet.

```typescript
function addChain(config: {
  chainId: string;
  rpcUrl: string;
  networkLabel?: string;
}): Promise<void>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `config.chainId` | `string` | Chain identifier |
| `config.rpcUrl` | `string` | RPC endpoint URL |
| `config.networkLabel` | `string` (optional) | Human-readable name |

---

### Account Info

#### `getPublicKey()`

Get the active account's post-quantum public key (ML-DSA-65).

```typescript
function getPublicKey(): Promise<string>
```

**Returns:** Hex-encoded public key string.

---

#### `ChainClient.getNonce(address)`

Get the current nonce for an account.

```typescript
async getNonce(address: string): Promise<number>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `address` | `string` | Account address. |

---

#### `ChainClient.chainId()`

Get the current chain ID.

```typescript
async chainId(): Promise<string>
```

**Returns:** The chain ID string.

---

#### `accounts()`

List all connected accounts.

```typescript
function accounts(): Promise<string[]>
```

**Returns:** Array of account address strings.

---

#### `ChainClient.getBalance(address)`

Get the native token balance for an account.

```typescript
async getBalance(address: string): Promise<BalanceResult>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `address` | `string` | Account address. |

**Returns:** `BalanceResult` with `balance` and `address` fields.

```typescript
const chain = createChainClient(session.rpcUrl);
const { balance, address } = await chain.getBalance(session.address);
console.log(`${address} holds ${balance} DILI`);
```

---

#### `ChainClient.getNetworkInfo()`

Get information about the current network.

```typescript
async getNetworkInfo(): Promise<NetworkInfo>
```

**Returns:** `NetworkInfo` derived from `qsc_chain`, `qsc_head`, and `qsc_baseFee`.
Today `networkId` mirrors `chainId` and `networkLabel` is usually `null` unless a higher layer adds branding.

---

### Signing

#### `signMessage(message)`

Sign a text message with the active account's private key (ML-DSA-65).

```typescript
function signMessage(message: string): Promise<DilithiaSignedMessage>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `message` | `string` | The message to sign |

**Returns:** `DilithiaSignedMessage` with the algorithm, address, public key, original message, and signature.

---

#### `buildOwnershipProof(challenge)`

Build a proof of wallet ownership for authentication flows.

```typescript
function buildOwnershipProof(challenge: string): Promise<Record<string, unknown>>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `challenge` | `string` | Server-issued challenge string |

**Returns:** Proof object suitable for server-side verification.

---

#### `signPayload(payload, options?)`

Sign a structured payload (e.g., a contract call). Supports gas sponsorship.

```typescript
function signPayload(
  payload: Record<string, unknown>,
  options?: TxOptions,
): Promise<DilithiaSignedPayload>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `payload` | `Record<string, unknown>` | The structured data to sign |
| `options` | `TxOptions` (optional) | Transaction options (e.g., `{ paymaster }`) |

**Returns:** `DilithiaSignedPayload` with algorithm, address, public key, signature, payload, and JSON-serialized payload.

```typescript
// Without sponsor
const signed = await signPayload({ contract: "token", method: "transfer", args: { to: "dili1bob", amount: 50 } });

// With gas sponsor
const signed = await signPayload(
  { contract: "token", method: "transfer", args: { to: "dili1bob", amount: 50 } },
  { paymaster: "dili1sponsor" },
);
```

---

### Transactions

#### `ChainClient.simulateCall(call)`

Simulate a contract call without submitting it to the network. Useful for previewing results or validating inputs.

```typescript
async simulateCall(
  call: Record<string, unknown>,
): Promise<unknown>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `call` | `Record<string, unknown>` | The call to simulate |
**Returns:** The simulated result.

---

#### `sendTransaction(transaction, options?)`

Submit a pre-built transaction to the network.

```typescript
function sendTransaction(
  transaction: Record<string, unknown>,
  options?: TxOptions,
): Promise<TransactionResult>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `transaction` | `Record<string, unknown>` | The transaction object |
| `options` | `TxOptions` (optional) | Transaction options (e.g., `{ paymaster }`) |

**Returns:** `TransactionResult` with `accepted` and `txHash`.

```typescript
const result = await sendTransaction(
  { to: "dili1contract", data: "0x..." },
  { paymaster: "dili1sponsor" },
);
```

---

#### `ChainClient.estimateGas(call)`

Estimate gas cost for a call before submitting.

```typescript
async estimateGas(
  call: Record<string, unknown>,
): Promise<GasEstimate>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `call` | `Record<string, unknown>` | The call to estimate |
**Returns:** `GasEstimate` with `gasLimit`, `baseFee`, and `estimatedCost`.

Note: this currently follows the node gas oracle (`qsc_gasEstimate`) and returns a network estimate, not a per-call execution trace.

```typescript
const chain = createChainClient(session.rpcUrl);
const estimate = await chain.estimateGas({ contract: "token", method: "transfer", args: { to: "dili1bob", amount: 100 } });
console.log("Estimated cost:", estimate.estimatedCost);
```

---

#### `ChainClient.getReceipt(txHash)`

Fetch the receipt for a completed transaction.

```typescript
async getReceipt(txHash: string): Promise<Receipt>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `txHash` | `string` | The transaction hash |

**Returns:** `Receipt` with status, block height, gas used, and fee paid.

**Throws:** If the transaction has not been included in a block yet.

---

#### `ChainClient.waitForReceipt(txHash, maxAttempts?, delayMs?)`

Poll for a transaction receipt until it appears or timeout.

```typescript
async waitForReceipt(
  txHash: string,
  maxAttempts?: number,  // default: 30
  delayMs?: number,      // default: 2000
): Promise<Receipt>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `txHash` | `string` | The transaction hash |
| `maxAttempts` | `number` (optional) | Maximum polling attempts. Default `30`. |
| `delayMs` | `number` (optional) | Delay between attempts in ms. Default `2000`. |

**Returns:** `Receipt` once the transaction is confirmed.

**Throws:** If the receipt is not found after `maxAttempts` attempts.

```typescript
const receipt = await chain.waitForReceipt(tx.txHash);
// or with custom timeout (60 attempts, 1s apart = 60s max)
const receipt = await chain.waitForReceipt(tx.txHash, 60, 1000);
```

---

#### `callContract(contract, method, args?, options?)`

Build, sign, and submit a contract call in one step. The wallet handles nonce, signing, and submission.

```typescript
function callContract(
  contract: string,
  method: string,
  args?: Record<string, unknown>,
  options?: TxOptions,
): Promise<TransactionResult>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `contract` | `string` | Contract address or name |
| `method` | `string` | Method to invoke |
| `args` | `Record<string, unknown>` (optional) | Method arguments |
| `options` | `TxOptions` (optional) | Transaction options (e.g., `{ paymaster }`) |

**Returns:** `TransactionResult` with `accepted` and `txHash`.

```typescript
// Without sponsor
const tx = await callContract("token", "approve", { spender: "dili1dex", amount: 1000 });

// With gas sponsor
const tx = await callContract(
  "token", "approve",
  { spender: "dili1dex", amount: 1000 },
  { paymaster: "dili1sponsor" },
);
```

---

#### `ChainClient.queryContract(contract, method, args?)`

Query a contract (read-only). No signing, no gas cost.

```typescript
async queryContract(
  contract: string,
  method: string,
  args?: Record<string, unknown>,
): Promise<unknown>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `contract` | `string` | Contract address or name |
| `method` | `string` | Method to call |
| `args` | `Record<string, unknown>` (optional) | Method arguments |

**Returns:** The return value from the contract method. The client unwraps the `{ ok, result }` envelope returned by `qsc-rs` `/query`.

```typescript
const chain = createChainClient(session.rpcUrl);
const totalSupply = await chain.queryContract("token", "totalSupply");
const allowance = await chain.queryContract("token", "allowance", { owner: "dili1alice", spender: "dili1dex" });
```

---

#### `transfer(to, amount, options?)`

Transfer native DILI tokens to a recipient. Convenience wrapper around `callContract`.

```typescript
function transfer(
  to: string,
  amount: number,
  options?: TxOptions,
): Promise<TransactionResult>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `to` | `string` | Recipient address |
| `amount` | `number` | Amount of DILI to send |
| `options` | `TxOptions` (optional) | Transaction options (e.g., `{ paymaster }`) |

**Returns:** `TransactionResult` with `accepted` and `txHash`.

```typescript
const tx = await transfer("dili1bob", 100);
const chain = createChainClient(session.rpcUrl);
const receipt = await chain.waitForReceipt(tx.txHash);
```

---

#### `ChainClient.getTransactionHistory(address, limit?, cursor?)`

Fetch transaction history for an account.

```typescript
async getTransactionHistory(
  address: string,
  limit?: number,   // default: 20
  cursor?: number,  // default: 0
): Promise<TransactionHistoryPage>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `address` | `string` | Account address. |
| `limit` | `number` (optional) | Number of records to return. Default `20`. |
| `cursor` | `number` (optional) | Cursor for the next page. Default `0`. |

**Returns:** A `TransactionHistoryPage` with `txHashes`, `count`, and `nextCursor`. Use `getReceipt()` for full transaction details.

---

### Events

#### `on(eventName, handler)`

Subscribe to wallet events. Returns an unsubscribe function.

```typescript
function on(
  eventName: DilithiaEventName,
  handler: (detail: unknown) => void,
): () => void
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `eventName` | `DilithiaEventName` | One of `"accountsChanged"`, `"chainChanged"`, `"permissionsChanged"`, `"disconnect"` |
| `handler` | `(detail: unknown) => void` | Callback invoked when the event fires |

**Returns:** A function that, when called, removes the listener.

```typescript
const unsubscribe = on("accountsChanged", (accounts) => {
  console.log("Active accounts:", accounts);
});

// Later, to stop listening:
unsubscribe();
```

---

### Shielded Pool / ZK

#### `shieldedDeposit(amount, options?)`

Deposit tokens into the shielded pool. The wallet generates the Poseidon hash commitment internally and stores the secret/nonce locally for later withdrawal.

```typescript
function shieldedDeposit(
  amount: number,
  options?: TxOptions,
): Promise<ShieldedDepositResult>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `amount` | `number` | Amount to deposit |
| `options` | `TxOptions` (optional) | Transaction options (e.g., `{ paymaster }`) |

**Returns:** `ShieldedDepositResult` with `commitment` and `txHash`.

```typescript
const chain = createChainClient(session.rpcUrl);
const deposit = await shieldedDeposit(500);
console.log("Commitment:", deposit.commitment);
const receipt = await chain.waitForReceipt(deposit.txHash);
```

---

#### `shieldedWithdraw(commitmentIndex, amount, recipient, options?)`

Withdraw from the shielded pool. The wallet generates the STARK proof internally (WASM prover, ~200ms), computes the nullifier, signs the transaction, and submits.

```typescript
function shieldedWithdraw(
  commitmentIndex: number,
  amount: number,
  recipient: string,
  options?: TxOptions,
): Promise<ShieldedWithdrawResult>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `commitmentIndex` | `number` | Index of the commitment to spend |
| `amount` | `number` | Amount to withdraw |
| `recipient` | `string` | Recipient address |
| `options` | `TxOptions` (optional) | Transaction options (e.g., `{ paymaster }`) |

**Returns:** `ShieldedWithdrawResult` with `nullifier`, `proof`, and `txHash`.

```typescript
const chain = createChainClient(session.rpcUrl);
const withdrawal = await shieldedWithdraw(0, 500, "dili1alice");
const receipt = await chain.waitForReceipt(withdrawal.txHash);
```

---

#### `shieldedBalance()`

List the user's shielded commitments (unspent deposits). Tracked locally by the wallet -- not queryable on-chain without the secret.

```typescript
function shieldedBalance(): Promise<ShieldedBalanceResult>
```

**Returns:** `ShieldedBalanceResult` with `commitments` array and `totalValue`.

```typescript
const { commitments, totalValue } = await shieldedBalance();
console.log(`${commitments.length} commitments, total: ${totalValue} DILI`);
```

---

#### `shieldedComplianceProof(proofType, params)`

Generate a ZK compliance proof. Proves a statement about shielded history without revealing details.

```typescript
function shieldedComplianceProof(
  proofType: ComplianceProofType,
  params: Record<string, unknown>,
): Promise<{ proof: string; publicInputs: string }>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `proofType` | `ComplianceProofType` | One of `"not_on_sanctions"`, `"tax_paid"`, `"balance_range"` |
| `params` | `Record<string, unknown>` | Proof-specific parameters |

**Returns:** Object with `proof` and `publicInputs` strings.

```typescript
const { proof, publicInputs } = await shieldedComplianceProof("balance_range", {
  min: 0,
  max: 10000,
});
```

---

## Types Reference

### `DilithiaConnectResult`

Returned by `connect()` and `switchChain()`.

```typescript
type DilithiaConnectResult = {
  address: string;        // Connected account address
  publicKey: string;      // ML-DSA-65 public key (hex)
  networkId: string;      // Network identifier
  networkLabel: string | null; // Human-readable network name
  permissions: string[];  // Granted permissions
  chainId: string;        // Chain ID
  rpcUrl: string;         // RPC endpoint URL
  mode: string;           // Wallet mode
};
```

### `DilithiaSignedMessage`

Returned by `signMessage()`.

```typescript
type DilithiaSignedMessage = {
  algorithm: string;  // Signing algorithm (e.g., "ML-DSA-65")
  address: string;    // Signer address
  publicKey: string;  // Signer public key
  message: string;    // Original message
  signature: string;  // Signature (hex)
};
```

### `DilithiaSignedPayload`

Returned by `signPayload()`.

```typescript
type DilithiaSignedPayload = {
  algorithm: string;              // Signing algorithm
  address: string;                // Signer address
  publicKey: string;              // Signer public key
  signature: string;              // Signature (hex)
  payload: Record<string, unknown>; // Original payload object
  payload_json: string;           // JSON-serialized payload
};
```

### `TxOptions`

Accepted by all transactional functions.

```typescript
type TxOptions = {
  paymaster?: string;  // Gas sponsor contract address
};
```

### `TransactionResult`

Returned by `sendTransaction()`, `callContract()`, and `transfer()`.

```typescript
type TransactionResult = {
  accepted: boolean;  // Whether the network accepted the transaction
  txHash: string;     // Transaction hash
};
```

### `BalanceResult`

Returned by `ChainClient.getBalance()`.

```typescript
type BalanceResult = {
  balance: string;  // Balance as a string (to preserve precision)
  address: string;  // Account address
};
```

### `Receipt`

Returned by `ChainClient.getReceipt()` and `ChainClient.waitForReceipt()`.

```typescript
type Receipt = {
  txHash: string;      // Transaction hash
  blockHeight: number; // Block in which the tx was included
  status: string;      // Node status string
  result?: unknown;    // Execution result (if any)
  error?: string;      // Error message (if failed)
  gasUsed: number;     // Gas consumed
  feePaid: number;     // Fee paid in DILI
};
```

### `GasEstimate`

Returned by `ChainClient.estimateGas()`.

```typescript
type GasEstimate = {
  gasLimit: number;     // Maximum gas units
  baseFee: number;      // Current base fee per gas unit
  estimatedCost: number; // Estimated total cost in DILI
};
```

### `NetworkInfo`

Returned by `ChainClient.getNetworkInfo()`.

```typescript
type NetworkInfo = {
  chainId: string;          // Chain ID
  blockHeight: number;      // Current block height
  baseFee: number;          // Current base fee
  networkId: string;        // Network identifier
  networkLabel: string | null; // Human-readable network name
};
```

### `ShieldedDepositResult`

Returned by `shieldedDeposit()`.

```typescript
type ShieldedDepositResult = {
  commitment: string;  // Poseidon hash commitment
  txHash: string;      // Transaction hash
};
```

### `ShieldedWithdrawResult`

Returned by `shieldedWithdraw()`.

```typescript
type ShieldedWithdrawResult = {
  nullifier: string;  // Nullifier to prevent double-spending
  proof: string;      // STARK proof
  txHash: string;     // Transaction hash
};
```

### `ShieldedBalanceResult`

Returned by `shieldedBalance()`.

```typescript
type ShieldedBalanceResult = {
  commitments: string[];  // Unspent commitment hashes
  totalValue: number;     // Total shielded balance in DILI
};
```

### `ComplianceProofType`

Accepted by `shieldedComplianceProof()`.

```typescript
type ComplianceProofType = "not_on_sanctions" | "tax_paid" | "balance_range";
```

### `DilithiaEventName`

Accepted by `on()`.

```typescript
type DilithiaEventName = "accountsChanged" | "chainChanged" | "permissionsChanged" | "disconnect";
```

### `DilithiaProvider`

The raw provider object available at `window.dilithia`. Returned by `getDilithiaProvider()`.

```typescript
type DilithiaProvider = {
  isDilithia: true;
  providerVersion?: string;
  supportedMethods?: string[];
  enable: () => Promise<DilithiaConnectResult>;
  request: (args: { method: string; params?: Record<string, unknown> }) => Promise<unknown>;
  on: (eventName: DilithiaEventName, handler: (detail: unknown) => void) => () => void;
  removeListener: (eventName: DilithiaEventName, handler: (detail: unknown) => void) => void;
};
```

---

## Gas Sponsor (Paymaster)

All transactional functions accept a `TxOptions` object with an optional `paymaster` field. When set, gas fees are paid by the sponsor contract instead of the user.

Functions that support `paymaster`:

- `signPayload`
- `simulateCall`
- `sendTransaction`
- `estimateGas`
- `callContract`
- `transfer`
- `shieldedDeposit`
- `shieldedWithdraw`

### Example: Sponsored Transfer

```typescript
import { createChainClient, transfer } from "@dilithia/browser-sdk";

const SPONSOR = "dili1myappsponsor";
const chain = createChainClient(session.rpcUrl);

// User pays no gas -- the sponsor contract covers it
const tx = await transfer("dili1bob", 100, { paymaster: SPONSOR });
const receipt = await chain.waitForReceipt(tx.txHash);
console.log("Fee paid by sponsor:", receipt.feePaid);
```

### Example: Sponsored Contract Call

```typescript
import { callContract, createChainClient } from "@dilithia/browser-sdk";

const chain = createChainClient(session.rpcUrl);

const tx = await callContract(
  "dili1nftcontract",
  "mint",
  { tokenId: 42, metadata: "ipfs://Qm..." },
  { paymaster: "dili1myappsponsor" },
);
const receipt = await chain.waitForReceipt(tx.txHash);
```

---

## Error Handling

The SDK throws standard JavaScript `Error` objects. Handle them with try/catch.

### Provider Not Found

Thrown by any function that calls the provider when the wallet extension is not installed.

```typescript
try {
  const session = await connect();
} catch (err) {
  if (err.message.includes("provider not found")) {
    // Prompt user to install the Dilithia Wallet extension
    window.open("https://github.com/dilithia/dilithia-wallet-extension", "_blank");
  }
}
```

### Permission Denied

Thrown when the user rejects a connection or signing request in the wallet popup.

```typescript
try {
  const session = await connect(["dilithia_signPayload"]);
} catch (err) {
  if (err.message.includes("denied") || err.message.includes("rejected")) {
    console.log("User rejected the connection request.");
  }
}
```

### Transaction Failed

Check the receipt status after confirmation.

```typescript
const tx = await callContract("token", "transfer", { to: "dili1bob", amount: 999999 });
const chain = createChainClient(session.rpcUrl);
const receipt = await chain.waitForReceipt(tx.txHash);

if (receipt.status !== "success") {
  console.error("Transaction failed:", receipt.error);
}
```

### Receipt Timeout

Thrown by `waitForReceipt` when the transaction is not confirmed within the polling window.

```typescript
try {
  const chain = createChainClient(session.rpcUrl);
  const receipt = await chain.waitForReceipt(tx.txHash, 10, 1000); // 10 attempts, 1s apart
} catch (err) {
  if (err.message.includes("Receipt not found after")) {
    console.error("Transaction may still be pending. Check later with getReceipt().");
  }
}
```

---

## Complete Dapp Example

A full example showing a dapp that connects to the wallet, checks balance, estimates gas, sends a sponsored contract call, waits for the receipt, and displays the result.

```typescript
import {
  hasDilithiaProvider,
  connect,
  createChainClient,
  callContract,
  on,
  disconnect,
} from "@dilithia/browser-sdk";

const SPONSOR = "dili1myappsponsor";

async function main() {
  // ── Step 1: Check for wallet ──────────────────────────────
  if (!hasDilithiaProvider()) {
    document.getElementById("status")!.textContent =
      "Dilithia Wallet not detected. Please install the extension.";
    return;
  }

  // ── Step 2: Connect ───────────────────────────────────────
  const session = await connect(["dilithia_signPayload"]);
  const chain = createChainClient(session.rpcUrl);
  document.getElementById("address")!.textContent = session.address;
  document.getElementById("chain")!.textContent = session.chainId;

  // ── Step 3: Listen for account changes ────────────────────
  const unsubscribe = on("accountsChanged", (accounts) => {
    console.log("Accounts changed:", accounts);
    // Re-fetch balance, update UI, etc.
  });

  // ── Step 4: Check balance ─────────────────────────────────
  const { balance } = await chain.getBalance(session.address);
  document.getElementById("balance")!.textContent = `${balance} DILI`;

  // ── Step 5: Estimate gas for the contract call ────────────
  const call = {
    contract: "dili1nftcontract",
    method: "mint",
    args: { tokenId: 1, metadata: "ipfs://QmExample" },
  };

  const estimate = await chain.estimateGas(call);
  console.log("Gas limit:", estimate.gasLimit);
  console.log("Estimated cost:", estimate.estimatedCost);

  // ── Step 6: Send the sponsored contract call ──────────────
  const tx = await callContract(
    call.contract,
    call.method,
    call.args,
    { paymaster: SPONSOR },
  );

  if (!tx.accepted) {
    document.getElementById("status")!.textContent = "Transaction was not accepted.";
    return;
  }

  document.getElementById("status")!.textContent = `Submitted: ${tx.txHash}`;

  // ── Step 7: Wait for receipt ──────────────────────────────
  const receipt = await chain.waitForReceipt(tx.txHash);

  if (receipt.status === "success") {
    document.getElementById("status")!.textContent =
      `Confirmed at block ${receipt.blockHeight} | Gas used: ${receipt.gasUsed} | Fee: ${receipt.feePaid} DILI`;
  } else {
    document.getElementById("status")!.textContent = `Failed: ${receipt.error}`;
  }

  // ── Cleanup (on page unload, etc.) ────────────────────────
  // unsubscribe();
  // await disconnect();
}

main().catch(console.error);
```

---

## Related

- [@dilithia/sdk-node](https://github.com/dilithia/languages-sdk) -- Server-side SDK (RPC client, crypto, contracts)
- [Dilithia Wallet Extension](https://github.com/dilithia/dilithia-wallet-extension) -- The Chrome extension this SDK connects to
- [Documentation](https://dilithia.github.io/languages-sdk/) -- Full SDK documentation

## License

MIT OR Apache-2.0
