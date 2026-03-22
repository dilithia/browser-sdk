# ChainClient (Layer 2)

Layer 2 of the SDK talks directly to a Dilithia RPC node over HTTP. No wallet extension is required -- you only need an `rpcUrl`.

Use the ChainClient for read-only operations: checking balances, querying contracts, estimating gas, fetching receipts, and inspecting the shielded pool's on-chain state.

---

## Creating a ChainClient

### `createChainClient(rpcUrl)`

Factory function that returns a new `ChainClient` instance.

```typescript
function createChainClient(rpcUrl: string): ChainClient
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `rpcUrl` | `string` | The RPC endpoint URL |

**Returns:** A `ChainClient` instance.

```typescript
import { createChainClient } from "@dilithia/browser-sdk";

// Use the rpcUrl from a wallet session
const session = await connect();
const chain = createChainClient(session.rpcUrl);

// Or provide your own
const chain = createChainClient("https://rpc.dilithia.network/rpc");
```

---

## Account and Network

### `getBalance(address)`

Get the native token balance for an address.

```typescript
async getBalance(address: string): Promise<BalanceResult>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `address` | `string` | Account address |

**Returns:** [`BalanceResult`](types.md#balanceresult) with `balance` and `address`.

```typescript
const { balance } = await chain.getBalance("dili1alice");
console.log("Balance:", balance, "DILI");
```

---

### `getNonce(address)`

Get the current nonce for an account.

```typescript
async getNonce(address: string): Promise<number>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `address` | `string` | Account address |

**Returns:** The next nonce as a number.

```typescript
const nonce = await chain.getNonce("dili1alice");
console.log("Next nonce:", nonce);
```

---

### `getNetworkInfo()`

Get information about the current network.

```typescript
async getNetworkInfo(): Promise<NetworkInfo>
```

**Returns:** [`NetworkInfo`](types.md#networkinfo) derived from `qsc_chain`, `qsc_head`, and `qsc_baseFee`.
Today `networkId` mirrors `chainId` and `networkLabel` is usually `null` unless a higher layer adds branding.

```typescript
const info = await chain.getNetworkInfo();
console.log(`Chain ${info.chainId} at block ${info.blockHeight}, base fee ${info.baseFee}`);
```

---

### `chainId()`

Convenience method that returns just the chain ID string.

```typescript
async chainId(): Promise<string>
```

**Returns:** The chain ID string.

```typescript
const id = await chain.chainId();
console.log("Chain ID:", id);
```

---

## Queries

### `queryContract(contract, method, args?)`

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
| `args` | `Record<string, unknown>` *(optional)* | Method arguments |

**Returns:** The return value from the contract method. The client unwraps the `{ ok, result }` envelope returned by `qsc-rs` `/query`.

```typescript
const totalSupply = await chain.queryContract("token", "totalSupply");

const allowance = await chain.queryContract("token", "allowance", {
  owner: "dili1alice",
  spender: "dili1dex",
});
```

---

## Simulation and Gas

### `simulateCall(call)`

Simulate a contract call without submitting it. Useful for previewing results or validating inputs.

```typescript
async simulateCall(call: Record<string, unknown>): Promise<unknown>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `call` | `Record<string, unknown>` | The call to simulate |

**Returns:** The simulated result.

```typescript
const result = await chain.simulateCall({
  contract: "token",
  method: "transfer",
  args: { to: "dili1bob", amount: 100 },
});
console.log("Simulation result:", result);
```

---

### `estimateGas(call)`

Estimate gas cost for a call before submitting.

```typescript
async estimateGas(call: Record<string, unknown>): Promise<GasEstimate>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `call` | `Record<string, unknown>` | The call to estimate |

**Returns:** [`GasEstimate`](types.md#gasestimate) with `gasLimit`, `baseFee`, and `estimatedCost`.

Note: this currently follows the node gas oracle (`qsc_gasEstimate`) and returns a network estimate, not a per-call execution trace.

```typescript
const estimate = await chain.estimateGas({
  contract: "token",
  method: "transfer",
  args: { to: "dili1bob", amount: 100 },
});
console.log("Estimated cost:", estimate.estimatedCost, "DILI");
```

---

## Receipts and History

### `getReceipt(txHash)`

Fetch the receipt for a completed transaction.

```typescript
async getReceipt(txHash: string): Promise<Receipt>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `txHash` | `string` | The transaction hash |

**Returns:** [`Receipt`](types.md#receipt) with status, block height, gas used, and fee paid.

**Throws:** If the transaction has not been included in a block yet.

```typescript
const receipt = await chain.getReceipt("0xabc123...");
console.log("Status:", receipt.status);
```

---

### `waitForReceipt(txHash, maxAttempts?, delayMs?)`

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
| `maxAttempts` | `number` *(optional)* | Maximum polling attempts. Default `30`. |
| `delayMs` | `number` *(optional)* | Delay between attempts in ms. Default `2000`. |

**Returns:** [`Receipt`](types.md#receipt) once the transaction is confirmed.

**Throws:** `Error` if the receipt is not found after `maxAttempts` attempts.

```typescript
const receipt = await chain.waitForReceipt(tx.txHash);
console.log("Confirmed at block", receipt.blockHeight);
```

Custom timeout (60 attempts, 1 s apart = 60 s max):

```typescript
const receipt = await chain.waitForReceipt(tx.txHash, 60, 1000);
```

---

### `getTransactionHistory(address, limit?, cursor?)`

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
| `address` | `string` | Account address |
| `limit` | `number` *(optional)* | Number of records to return. Default `20`. |
| `cursor` | `number` *(optional)* | Cursor for the next page. Default `0`. |

**Returns:** A [`TransactionHistoryPage`](types.md#transactionhistorypage) with `txHashes`, `count`, and `nextCursor`.

```typescript
const history = await chain.getTransactionHistory("dili1alice");
console.log(history.txHashes, history.nextCursor);
```

Paginated:

```typescript
const page2 = await chain.getTransactionHistory("dili1alice", 20, 20);
```

---

## Shielded Pool (Read-Only)

These methods query on-chain shielded pool state. They do not require a wallet.

### `getCommitmentRoot()`

Get the current Merkle root of the shielded pool commitment tree.

```typescript
async getCommitmentRoot(): Promise<string>
```

**Returns:** The commitment root hash as a string.

```typescript
const root = await chain.getCommitmentRoot();
console.log("Commitment root:", root);
```

---

### `isNullifierSpent(nullifier)`

Check whether a nullifier has already been spent (used in a withdrawal).

```typescript
async isNullifierSpent(nullifier: string): Promise<boolean>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `nullifier` | `string` | The nullifier hash to check |

**Returns:** `true` if the nullifier has been spent.

```typescript
const spent = await chain.isNullifierSpent(withdrawal.nullifier);
if (spent) {
  console.log("This commitment has already been withdrawn.");
}
```

---

## Name Service (Read-Only)

These methods query the on-chain name service. They do not require a wallet.

### `resolveName(name)`

Resolve a name to its target address.

```typescript
async resolveName(name: string): Promise<NameRecord>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `name` | `string` | The name to resolve |

**Returns:** [`NameRecord`](types.md#namerecord) with `name` and `address`.

```typescript
const record = await chain.resolveName("alice");
console.log("Address:", record.address);
```

---

### `reverseResolveName(address)`

Reverse-resolve an address to its registered name.

```typescript
async reverseResolveName(address: string): Promise<NameRecord>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `address` | `string` | The address to reverse-resolve |

**Returns:** [`NameRecord`](types.md#namerecord) with `name` and `address`.

```typescript
const record = await chain.reverseResolveName("dili1abc");
console.log("Name:", record.name);
```

---

### `isNameAvailable(name)`

Check whether a name is available for registration.

```typescript
async isNameAvailable(name: string): Promise<boolean>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `name` | `string` | The name to check |

**Returns:** `true` if the name is available.

```typescript
const available = await chain.isNameAvailable("alice");
if (available) {
  console.log("Name is available!");
}
```

---

### `lookupName(name)`

Look up detailed information about a registered name.

```typescript
async lookupName(name: string): Promise<NameRecord>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `name` | `string` | The name to look up |

**Returns:** [`NameRecord`](types.md#namerecord) with `name`, `address`, `owner`, and `target`.

```typescript
const record = await chain.lookupName("alice");
console.log("Owner:", record.owner, "Target:", record.target);
```

---

### `getNameRecords(name)`

Get all key-value records associated with a name.

```typescript
async getNameRecords(name: string): Promise<Record<string, string>>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `name` | `string` | The name to query |

**Returns:** An object mapping record keys to their values.

```typescript
const records = await chain.getNameRecords("alice");
console.log("Display name:", records.display_name);
```

---

### `getNamesByOwner(owner)`

Get all names owned by an address.

```typescript
async getNamesByOwner(owner: string): Promise<NameRecord[]>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `owner` | `string` | The owner address |

**Returns:** Array of [`NameRecord`](types.md#namerecord) objects.

```typescript
const names = await chain.getNamesByOwner("dili1abc");
names.forEach((n) => console.log(n.name));
```

---

### `getRegistrationCost(name)`

Get the registration cost for a name.

```typescript
async getRegistrationCost(name: string): Promise<RegistrationCost>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `name` | `string` | The name to check |

**Returns:** [`RegistrationCost`](types.md#registrationcost) with `name`, `cost`, and `duration`.

```typescript
const cost = await chain.getRegistrationCost("alice");
console.log("Cost:", cost.cost, "Duration:", cost.duration);
```

---

## Credentials (Read-Only)

These methods query on-chain credential state. They do not require a wallet.

### `getCredential(commitment)`

Fetch a credential by its commitment hash.

```typescript
async getCredential(commitment: string): Promise<Credential>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `commitment` | `string` | The credential commitment hash |

**Returns:** [`Credential`](types.md#credential) with `commitment`, `issuer`, `holder`, `schemaHash`, and `status`.

```typescript
const cred = await chain.getCredential("0xabc");
console.log("Issuer:", cred.issuer, "Status:", cred.status);
```

---

### `getSchema(schemaHash)`

Fetch a credential schema by its hash.

```typescript
async getSchema(schemaHash: string): Promise<CredentialSchema>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `schemaHash` | `string` | The schema hash |

**Returns:** [`CredentialSchema`](types.md#credentialschema) with `name`, `version`, and `attributes`.

```typescript
const schema = await chain.getSchema("0xschema");
console.log("Schema:", schema.name, schema.version);
```

---

### `listCredentialsByHolder(holder)`

List all credentials held by an address.

```typescript
async listCredentialsByHolder(holder: string): Promise<Credential[]>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `holder` | `string` | The holder address |

**Returns:** Array of [`Credential`](types.md#credential) objects.

```typescript
const creds = await chain.listCredentialsByHolder("dili1holder");
creds.forEach((c) => console.log(c.commitment, c.status));
```

---

### `listCredentialsByIssuer(issuer)`

List all credentials issued by an address.

```typescript
async listCredentialsByIssuer(issuer: string): Promise<Credential[]>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `issuer` | `string` | The issuer address |

**Returns:** Array of [`Credential`](types.md#credential) objects.

```typescript
const creds = await chain.listCredentialsByIssuer("dili1issuer");
creds.forEach((c) => console.log(c.commitment, c.holder));
```

---

## Multisig (Read-Only)

These methods query on-chain multisig wallet state. They do not require a wallet.

### `getMultisigWallet(address)`

Fetch multisig wallet details.

```typescript
async getMultisigWallet(address: string): Promise<MultisigWallet>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `address` | `string` | The multisig wallet address |

**Returns:** [`MultisigWallet`](types.md#multisigwallet) with `address`, `signers`, `threshold`, and `nonce`.

```typescript
const wallet = await chain.getMultisigWallet("dili1multisig");
console.log("Signers:", wallet.signers, "Threshold:", wallet.threshold);
```

---

### `getMultisigTx(wallet, txId)`

Fetch a specific multisig transaction.

```typescript
async getMultisigTx(wallet: string, txId: number): Promise<MultisigTx>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `wallet` | `string` | The multisig wallet address |
| `txId` | `number` | The transaction ID |

**Returns:** [`MultisigTx`](types.md#multisigtx) with `txId`, `wallet`, `to`, `value`, `approvals`, and `executed`.

```typescript
const tx = await chain.getMultisigTx("dili1multisig", 0);
console.log("Approvals:", tx.approvals, "Executed:", tx.executed);
```

---

### `listMultisigPendingTxs(wallet)`

List all pending (unexecuted) transactions for a multisig wallet.

```typescript
async listMultisigPendingTxs(wallet: string): Promise<MultisigTx[]>
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `wallet` | `string` | The multisig wallet address |

**Returns:** Array of [`MultisigTx`](types.md#multisigtx) objects.

```typescript
const pending = await chain.listMultisigPendingTxs("dili1multisig");
pending.forEach((tx) => console.log("TX", tx.txId, "approvals:", tx.approvals.length));
```
