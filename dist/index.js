// ── Core Types ───────────────────────────────────────────────────────
// ── Errors ───────────────────────────────────────────────────────────
/** Base error for all browser SDK errors. */
export class BrowserSdkError extends Error {
    constructor(message) {
        super(message);
        this.name = new.target.name;
    }
}
/** Thrown when the Dilithia Wallet extension is not installed. */
export class ProviderNotFoundError extends BrowserSdkError {
}
/** Thrown when the RPC endpoint returns a non-2xx HTTP response. */
export class HttpResponseError extends BrowserSdkError {
    status;
    body;
    constructor(status, body) {
        super(`HTTP ${status}: ${body}`);
        this.status = status;
        this.body = body;
    }
}
/** Thrown when a JSON-RPC response contains an error object. */
export class JsonRpcError extends BrowserSdkError {
    code;
    data;
    constructor(message, code, data) {
        super(message);
        this.code = code;
        this.data = data;
    }
}
// ── Internal helpers ─────────────────────────────────────────────────
function requireProvider() {
    if (typeof window === "undefined" || !window.dilithia) {
        throw new ProviderNotFoundError("Dilithia Wallet provider not found. Install the Dilithia Wallet extension.");
    }
    return window.dilithia;
}
async function providerRequest(method, params) {
    const provider = requireProvider();
    return provider.request({ method, params });
}
function withTxOptions(payload, options = {}) {
    if (options.paymaster) {
        return { ...payload, paymaster: options.paymaster };
    }
    return payload;
}
function normalizeReceipt(txHash, response) {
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
export function getDilithiaProvider() {
    return requireProvider();
}
/** Check if the Dilithia Wallet extension is installed. */
export function hasDilithiaProvider() {
    return typeof window !== "undefined" && Boolean(window.dilithia && window.dilithia.isDilithia);
}
/**
 * Wait for the provider to be injected (useful when script loads before extension).
 * Resolves true if found within timeoutMs, false otherwise.
 */
export function waitForProvider(timeoutMs = 3000) {
    if (hasDilithiaProvider())
        return Promise.resolve(true);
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
    get provider() {
        return requireProvider();
    }
    /** Check if the wallet is connected (provider exists). */
    get isAvailable() {
        return hasDilithiaProvider();
    }
    // ── Connection ──────────────────────────────────────────────────────
    /** Connect to the wallet. Optionally request specific permissions. */
    async connect(permissions) {
        return providerRequest("dilithia_connect", permissions ? { permissions } : {});
    }
    /** Request additional permissions from the user. */
    async requestPermissions(permissions) {
        return providerRequest("dilithia_requestPermissions", { permissions });
    }
    /** Get the current permission set. */
    async permissions() {
        return providerRequest("dilithia_permissions");
    }
    /** Disconnect from the wallet. */
    async disconnect() {
        await providerRequest("dilithia_disconnect");
    }
    /** Switch to a different chain. */
    async switchChain(chainId) {
        return providerRequest("dilithia_switchChain", { chainId });
    }
    /** Add a custom chain to the wallet. */
    async addChain(config) {
        await providerRequest("dilithia_addChain", config);
    }
    // ── Account ─────────────────────────────────────────────────────────
    /** Get the connected public key. */
    async getPublicKey() {
        return providerRequest("dilithia_getPublicKey");
    }
    /** Get the list of connected account addresses. */
    async accounts() {
        return providerRequest("dilithia_accounts");
    }
    // ── Signing (offchain, no gas) ──────────────────────────────────────
    /** Sign a plain text message. Offchain — no transaction, no gas. */
    async signMessage(message) {
        return providerRequest("dilithia_signMessage", { message });
    }
    /** Build an ownership proof for DiliScan verification. Offchain. */
    async buildOwnershipProof(challenge) {
        return providerRequest("dilithia_buildOwnershipProof", {
            challenge,
        });
    }
    /** Sign a structured payload. Offchain — no transaction, no gas. */
    async signPayload(payload, options = {}) {
        return providerRequest("dilithia_signPayload", withTxOptions({ payload }, options));
    }
    // ── Transactions (onchain, gas required) ────────────────────────────
    /** Submit a raw transaction. Requires user approval. */
    async sendTransaction(transaction, options = {}) {
        return providerRequest("dilithia_sendTransaction", withTxOptions({ transaction }, options));
    }
    /** Call a contract method as a signed transaction. */
    async callContract(contract, method, args = {}, options = {}) {
        return providerRequest("dilithia_callContract", withTxOptions({ contract, method, args }, options));
    }
    /** Transfer native tokens to an address. */
    async transfer(to, amount, options = {}) {
        return this.callContract("token", "transfer", { to, amount }, options);
    }
    // ── Events ──────────────────────────────────────────────────────────
    /** Subscribe to a provider event. Returns an unsubscribe function. */
    on(eventName, handler) {
        return requireProvider().on(eventName, handler);
    }
    // ── Shielded Pool ───────────────────────────────────────────────────
    /** Deposit tokens into the shielded pool. */
    async shieldedDeposit(amount, options = {}) {
        return providerRequest("dilithia_shieldedDeposit", {
            amount,
            ...(options.paymaster ? { paymaster: options.paymaster } : {}),
        });
    }
    /** Withdraw tokens from the shielded pool. */
    async shieldedWithdraw(commitmentIndex, amount, recipient, options = {}) {
        return providerRequest("dilithia_shieldedWithdraw", {
            commitmentIndex,
            amount,
            recipient,
            ...(options.paymaster ? { paymaster: options.paymaster } : {}),
        });
    }
    /** Get the shielded balance and commitments. */
    async shieldedBalance() {
        return providerRequest("dilithia_shieldedBalance");
    }
    /** Generate a compliance proof (balance range, sanctions, etc). */
    async shieldedComplianceProof(proofType, params) {
        return providerRequest("dilithia_shieldedComplianceProof", {
            proofType,
            ...params,
        });
    }
    // ── Name Service (mutations) ────────────────────────────────────────
    /** Register a .dili name. Cost depends on length, burned on-chain. */
    async registerName(name) {
        return this.callContract("name_service", "register_name", { name });
    }
    /** Renew an existing name registration. */
    async renewName(name) {
        return this.callContract("name_service", "renew", { name });
    }
    /** Transfer name ownership to another address. */
    async transferName(name, newOwner) {
        return this.callContract("name_service", "transfer_name", { name, new_owner: newOwner });
    }
    /** Set the resolution target address for a name. */
    async setNameTarget(name, target) {
        return this.callContract("name_service", "set_target", { name, target });
    }
    /** Set a key-value record on a name (profile field). */
    async setNameRecord(name, key, value) {
        return this.callContract("name_service", "set_record", { name, key, value });
    }
    /** Release a name, removing the registration. */
    async releaseName(name) {
        return this.callContract("name_service", "release", { name });
    }
    // ── Credentials (mutations) ─────────────────────────────────────────
    /** Register a credential schema with typed attributes. */
    async registerSchema(name, version, attributes) {
        return this.callContract("credential", "register_schema", { name, version, attributes });
    }
    /** Issue a credential to a holder. */
    async issueCredential(holder, schemaHash, commitment) {
        return this.callContract("credential", "issue", { holder, schema_hash: schemaHash, commitment });
    }
    /** Revoke a credential by commitment hash. Only callable by issuer. */
    async revokeCredential(commitment) {
        return this.callContract("credential", "revoke", { commitment });
    }
    /** Verify a selective disclosure proof against the credential contract. */
    async verifyCredentialProof(commitment, schemaHash, proof, revealedAttributes, predicates) {
        return providerRequest("dilithia_sendTransaction", {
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
    async createMultisig(walletId, signers, threshold) {
        return this.callContract("multisig", "create", { wallet_id: walletId, signers, threshold });
    }
    /** Propose a new transaction on a multisig wallet. */
    async proposeTx(walletId, contract, method, args) {
        return this.callContract("multisig", "propose_tx", { wallet_id: walletId, contract, method, args });
    }
    /** Approve a pending multisig transaction. */
    async approveMultisigTx(walletId, txId) {
        return this.callContract("multisig", "approve", { wallet_id: walletId, tx_id: txId });
    }
    /** Execute a multisig transaction once threshold approvals are met. */
    async executeMultisigTx(walletId, txId) {
        return this.callContract("multisig", "execute", { wallet_id: walletId, tx_id: txId });
    }
    /** Revoke a previously given approval on a multisig transaction. */
    async revokeMultisigApproval(walletId, txId) {
        return this.callContract("multisig", "revoke", { wallet_id: walletId, tx_id: txId });
    }
    /** Add a new signer to a multisig wallet. Must be called via multisig governance. */
    async addMultisigSigner(walletId, signer) {
        return this.callContract("multisig", "add_signer", { wallet_id: walletId, signer });
    }
    /** Remove a signer from a multisig wallet. Must be called via multisig governance. */
    async removeMultisigSigner(walletId, signer) {
        return this.callContract("multisig", "remove_signer", { wallet_id: walletId, signer });
    }
}
/** Create a new WalletClient instance. */
export function createWalletClient() {
    return new WalletClient();
}
// ── Top-level convenience functions ──────────────────────────────────
export async function connect(permissions) {
    return createWalletClient().connect(permissions);
}
export async function requestPermissions(permissions) {
    return createWalletClient().requestPermissions(permissions);
}
export async function permissions() {
    return createWalletClient().permissions();
}
export async function disconnect() {
    await createWalletClient().disconnect();
}
export async function switchChain(chainId) {
    return createWalletClient().switchChain(chainId);
}
export async function addChain(config) {
    await createWalletClient().addChain(config);
}
export async function getPublicKey() {
    return createWalletClient().getPublicKey();
}
export async function accounts() {
    return createWalletClient().accounts();
}
export async function signMessage(message) {
    return createWalletClient().signMessage(message);
}
export async function buildOwnershipProof(challenge) {
    return createWalletClient().buildOwnershipProof(challenge);
}
export async function signPayload(payload, options = {}) {
    return createWalletClient().signPayload(payload, options);
}
export async function sendTransaction(transaction, options = {}) {
    return createWalletClient().sendTransaction(transaction, options);
}
export async function callContract(contract, method, args = {}, options = {}) {
    return createWalletClient().callContract(contract, method, args, options);
}
export async function transfer(to, amount, options = {}) {
    return createWalletClient().transfer(to, amount, options);
}
export function on(eventName, handler) {
    return createWalletClient().on(eventName, handler);
}
export async function shieldedDeposit(amount, options = {}) {
    return createWalletClient().shieldedDeposit(amount, options);
}
export async function shieldedWithdraw(commitmentIndex, amount, recipient, options = {}) {
    return createWalletClient().shieldedWithdraw(commitmentIndex, amount, recipient, options);
}
export async function shieldedComplianceProof(proofType, params) {
    return createWalletClient().shieldedComplianceProof(proofType, params);
}
export async function registerName(name) {
    return createWalletClient().registerName(name);
}
export async function renewName(name) {
    return createWalletClient().renewName(name);
}
export async function transferName(name, newOwner) {
    return createWalletClient().transferName(name, newOwner);
}
export async function setNameTarget(name, target) {
    return createWalletClient().setNameTarget(name, target);
}
export async function setNameRecord(name, key, value) {
    return createWalletClient().setNameRecord(name, key, value);
}
export async function releaseName(name) {
    return createWalletClient().releaseName(name);
}
export async function registerSchema(name, version, attributes) {
    return createWalletClient().registerSchema(name, version, attributes);
}
export async function issueCredential(holder, schemaHash, commitment) {
    return createWalletClient().issueCredential(holder, schemaHash, commitment);
}
export async function revokeCredential(commitment) {
    return createWalletClient().revokeCredential(commitment);
}
export async function createMultisig(walletId, signers, threshold) {
    return createWalletClient().createMultisig(walletId, signers, threshold);
}
export async function proposeTx(walletId, contract, method, args) {
    return createWalletClient().proposeTx(walletId, contract, method, args);
}
export async function approveMultisigTx(walletId, txId) {
    return createWalletClient().approveMultisigTx(walletId, txId);
}
export async function executeMultisigTx(walletId, txId) {
    return createWalletClient().executeMultisigTx(walletId, txId);
}
export async function revokeMultisigApproval(walletId, txId) {
    return createWalletClient().revokeMultisigApproval(walletId, txId);
}
export async function addMultisigSigner(walletId, signer) {
    return createWalletClient().addMultisigSigner(walletId, signer);
}
export async function removeMultisigSigner(walletId, signer) {
    return createWalletClient().removeMultisigSigner(walletId, signer);
}
// ═════════════════════════════════════════════════════════════════════
// LAYER 2: CHAIN CLIENT (direct RPC, no wallet needed)
// ═════════════════════════════════════════════════════════════════════
export class ChainClient {
    rpcUrl;
    baseUrl;
    fetchImpl;
    defaultHeaders;
    timeoutMs;
    constructor(rpcUrl, options = {}) {
        this.rpcUrl = rpcUrl.replace(/\/+$/, "");
        this.baseUrl = this.rpcUrl.replace(/\/rpc\/?$/, "");
        this.fetchImpl = options.fetch ?? fetch;
        this.defaultHeaders = options.headers ?? {};
        this.timeoutMs = options.timeoutMs ?? 30_000;
    }
    // ── Internal HTTP ───────────────────────────────────────────────────
    async rpc(method, params = {}) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), this.timeoutMs);
        try {
            const res = await this.fetchImpl(this.rpcUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json", ...this.defaultHeaders },
                body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
                signal: controller.signal,
            });
            if (!res.ok)
                throw new HttpResponseError(res.status, await res.text());
            const json = (await res.json());
            if (json.error) {
                throw new JsonRpcError(json.error.message ?? JSON.stringify(json.error), json.error.code, json.error.data);
            }
            return json.result;
        }
        finally {
            clearTimeout(timer);
        }
    }
    async get(path) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), this.timeoutMs);
        try {
            const res = await this.fetchImpl(`${this.baseUrl}${path}`, {
                headers: this.defaultHeaders,
                signal: controller.signal,
            });
            if (!res.ok)
                throw new HttpResponseError(res.status, await res.text());
            return res.json();
        }
        finally {
            clearTimeout(timer);
        }
    }
    // ── Chain Queries ───────────────────────────────────────────────────
    /** Fetch the balance for an address. */
    async getBalance(address) {
        return this.get(`/balance/${encodeURIComponent(address)}`);
    }
    /** Fetch the next nonce for an address. */
    async getNextNonce(address) {
        const response = await this.get(`/nonce/${encodeURIComponent(address)}`);
        return Number(response.next_nonce ?? response.nextNonce ?? 0);
    }
    /** @deprecated Use getNextNonce */
    async getNonce(address) {
        return this.getNextNonce(address);
    }
    /** Fetch network information (chain ID, block height, base fee). */
    async getNetworkInfo() {
        const [head, chain, baseFeePayload] = await Promise.all([
            this.rpc("qsc_head"),
            this.rpc("qsc_chain"),
            this.rpc("qsc_baseFee"),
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
    async chainId() {
        const info = await this.getNetworkInfo();
        return info.chainId;
    }
    /** Query a contract (read-only, no gas). */
    async queryContract(contract, method, args = {}) {
        const encoded = encodeURIComponent(JSON.stringify(args));
        const response = await this.get(`/query?contract=${encodeURIComponent(contract)}&method=${encodeURIComponent(method)}&args=${encoded}`);
        if (response.ok === false) {
            throw new BrowserSdkError(response.error ?? "query failed");
        }
        if (Object.prototype.hasOwnProperty.call(response, "result")) {
            return response.result;
        }
        return response;
    }
    /** Simulate a contract call without committing. */
    async simulateCall(call) {
        return this.rpc("qsc_simulate", call);
    }
    /** Estimate gas for the current block. */
    async estimateGas() {
        const result = await this.rpc("qsc_gasEstimate");
        const gasLimit = Number(result.gas_limit ?? result.gasLimit ?? 0);
        const baseFee = Number(result.base_fee ?? result.baseFee ?? 0);
        const estimatedCost = Number(result.estimated_cost ?? result.estimatedCost ?? gasLimit * baseFee);
        return { gasLimit, baseFee, estimatedCost };
    }
    /** Fetch a transaction receipt by hash. */
    async getReceipt(txHash) {
        const response = await this.get(`/receipt/${encodeURIComponent(txHash)}`);
        return normalizeReceipt(txHash, response);
    }
    /** Poll for a transaction receipt until found or max attempts reached. */
    async waitForReceipt(txHash, maxAttempts = 30, delayMs = 2_000) {
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            try {
                return await this.getReceipt(txHash);
            }
            catch (error) {
                if (attempt === maxAttempts - 1) {
                    throw new BrowserSdkError(`Receipt not found after ${maxAttempts} attempts for tx ${txHash}`);
                }
                await new Promise((resolve) => setTimeout(resolve, delayMs));
            }
        }
        throw new BrowserSdkError("unreachable");
    }
    /** Fetch transaction history for an address. */
    async getTransactionHistory(address, limit = 20, cursor = 0) {
        const response = await this.get(`/address/${encodeURIComponent(address)}/txs?limit=${limit}&cursor=${Math.max(0, cursor)}`);
        return {
            address: String(response.address ?? address),
            txHashes: Array.isArray(response.tx_hashes)
                ? response.tx_hashes.map((value) => String(value))
                : [],
            count: Number(response.count ?? 0),
            nextCursor: response.next_cursor === null || response.next_cursor === undefined
                ? null
                : Number(response.next_cursor),
        };
    }
    // ── Shielded Pool (queries) ─────────────────────────────────────────
    /** Get the shielded pool commitment Merkle root. */
    async getCommitmentRoot() {
        const result = await this.queryContract("shielded", "commitment_root");
        return String(result.root ?? "");
    }
    /** Check if a shielded nullifier has been spent. */
    async isNullifierSpent(nullifier) {
        const result = await this.queryContract("shielded", "is_nullifier_spent", {
            nullifier,
        });
        return Boolean(result.spent);
    }
    // ── Name Service (queries) ──────────────────────────────────────────
    /** Resolve a .dili name to an address. */
    async resolveName(name) {
        return (await this.queryContract("name_service", "resolve", { name }));
    }
    /** Reverse-resolve an address to a .dili name. */
    async reverseResolveName(address) {
        return (await this.queryContract("name_service", "reverse_resolve", { address })) ?? null;
    }
    /** Check if a name is available for registration. */
    async isNameAvailable(name) {
        const result = await this.queryContract("name_service", "available", { name });
        return Boolean(result.available);
    }
    /** Look up a full name entry (owner, target, records). */
    async lookupName(name) {
        return (await this.queryContract("name_service", "lookup", { name }));
    }
    /** Get all key-value records for a name (profile). */
    async getNameRecords(name) {
        const result = await this.queryContract("name_service", "get_records", { name });
        const data = result;
        return (data.records ?? data);
    }
    /** Get all names owned by an address. */
    async getNamesByOwner(address) {
        const result = await this.queryContract("name_service", "names_by_owner", { address });
        const data = result;
        return (data.names ?? []);
    }
    /** Query the registration cost for a name. */
    async getRegistrationCost(name) {
        return (await this.queryContract("name_service", "registration_cost", { name }));
    }
    // ── Credentials (queries) ───────────────────────────────────────────
    /** Fetch a credential by commitment hash. */
    async getCredential(commitment) {
        return (await this.queryContract("credential", "get_credential", { commitment }));
    }
    /** Fetch a credential schema by hash. */
    async getSchema(schemaHash) {
        return (await this.queryContract("credential", "get_schema", { schema_hash: schemaHash }));
    }
    /** List all credentials held by an address. */
    async listCredentialsByHolder(holder) {
        const result = await this.queryContract("credential", "list_by_holder", { address: holder });
        return (result.credentials ?? []);
    }
    /** List all credentials issued by an address. */
    async listCredentialsByIssuer(issuer) {
        const result = await this.queryContract("credential", "list_by_issuer", { address: issuer });
        return (result.credentials ?? []);
    }
    // ── Multisig (queries) ──────────────────────────────────────────────
    /** Fetch a multisig wallet by ID. */
    async getMultisigWallet(walletId) {
        return (await this.queryContract("multisig", "wallet", { wallet_id: walletId }));
    }
    /** Fetch a multisig transaction by wallet ID and tx ID. */
    async getMultisigTx(walletId, txId) {
        return (await this.queryContract("multisig", "pending_tx", { wallet_id: walletId, tx_id: txId }));
    }
    /** List all pending transactions for a multisig wallet. */
    async listMultisigPendingTxs(walletId) {
        const result = await this.queryContract("multisig", "list_pending_txs", { wallet_id: walletId });
        return (result.transactions ?? []);
    }
}
/** Create a new ChainClient for direct RPC access (no wallet needed). */
export function createChainClient(rpcUrl, options = {}) {
    return new ChainClient(rpcUrl, options);
}
