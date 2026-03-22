export class BrowserSdkError extends Error {
    constructor(message) {
        super(message);
        this.name = new.target.name;
    }
}
export class ProviderNotFoundError extends BrowserSdkError {
}
export class HttpResponseError extends BrowserSdkError {
    status;
    body;
    constructor(status, body) {
        super(`HTTP ${status}: ${body}`);
        this.status = status;
        this.body = body;
    }
}
export class JsonRpcError extends BrowserSdkError {
    code;
    data;
    constructor(message, code, data) {
        super(message);
        this.code = code;
        this.data = data;
    }
}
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
export function getDilithiaProvider() {
    return requireProvider();
}
export function hasDilithiaProvider() {
    return typeof window !== "undefined" && Boolean(window.dilithia && window.dilithia.isDilithia);
}
export class WalletClient {
    get provider() {
        return requireProvider();
    }
    async connect(permissions) {
        return providerRequest("dilithia_connect", permissions ? { permissions } : {});
    }
    async requestPermissions(permissions) {
        return providerRequest("dilithia_requestPermissions", { permissions });
    }
    async permissions() {
        return providerRequest("dilithia_permissions");
    }
    async disconnect() {
        await providerRequest("dilithia_disconnect");
    }
    async switchChain(chainId) {
        return providerRequest("dilithia_switchChain", { chainId });
    }
    async addChain(config) {
        await providerRequest("dilithia_addChain", config);
    }
    async getPublicKey() {
        return providerRequest("dilithia_getPublicKey");
    }
    async accounts() {
        return providerRequest("dilithia_accounts");
    }
    async signMessage(message) {
        return providerRequest("dilithia_signMessage", { message });
    }
    async buildOwnershipProof(challenge) {
        return providerRequest("dilithia_buildOwnershipProof", {
            challenge,
        });
    }
    async signPayload(payload, options = {}) {
        return providerRequest("dilithia_signPayload", withTxOptions({ payload }, options));
    }
    async sendTransaction(transaction, options = {}) {
        return providerRequest("dilithia_sendTransaction", withTxOptions({ transaction }, options));
    }
    async callContract(contract, method, args = {}, options = {}) {
        return providerRequest("dilithia_callContract", withTxOptions({ contract, method, args }, options));
    }
    async transfer(to, amount, options = {}) {
        return this.callContract("token", "transfer", { to, amount }, options);
    }
    on(eventName, handler) {
        return this.provider.on(eventName, handler);
    }
    async shieldedDeposit(amount, options = {}) {
        return providerRequest("dilithia_shieldedDeposit", withTxOptions({ amount }, options));
    }
    async shieldedWithdraw(commitmentIndex, amount, recipient, options = {}) {
        return providerRequest("dilithia_shieldedWithdraw", withTxOptions({ commitmentIndex, amount, recipient }, options));
    }
    async shieldedComplianceProof(proofType, params) {
        return providerRequest("dilithia_shieldedComplianceProof", {
            proofType,
            ...params,
        });
    }
    // ── Name Service (mutations via wallet signing) ─────────────────────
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
    // ── Credentials (mutations via wallet signing) ──────────────────────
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
    // ── Multisig (mutations via wallet signing) ─────────────────────────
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
    /** Add a new signer to a multisig wallet. */
    async addMultisigSigner(walletId, signer) {
        return this.callContract("multisig", "add_signer", { wallet_id: walletId, signer });
    }
    /** Remove a signer from a multisig wallet. */
    async removeMultisigSigner(walletId, signer) {
        return this.callContract("multisig", "remove_signer", { wallet_id: walletId, signer });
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
}
export function createWalletClient() {
    return new WalletClient();
}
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
export class ChainClient {
    rpcUrl;
    baseUrl;
    fetchImpl;
    defaultHeaders;
    constructor(rpcUrl, options = {}) {
        this.rpcUrl = rpcUrl.replace(/\/+$/, "");
        this.baseUrl = this.rpcUrl.replace(/\/rpc\/?$/, "");
        this.fetchImpl = options.fetch ?? fetch;
        this.defaultHeaders = options.headers ?? {};
    }
    async rpc(method, params = {}) {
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
        const json = (await res.json());
        if (json.error) {
            throw new JsonRpcError(json.error.message ?? JSON.stringify(json.error), json.error.code, json.error.data);
        }
        return json.result;
    }
    async get(path) {
        const res = await this.fetchImpl(`${this.baseUrl}${path}`, {
            headers: this.defaultHeaders,
        });
        if (!res.ok) {
            throw new HttpResponseError(res.status, await res.text());
        }
        return res.json();
    }
    async getBalance(address) {
        return this.get(`/balance/${encodeURIComponent(address)}`);
    }
    async getNextNonce(address) {
        const response = await this.get(`/nonce/${encodeURIComponent(address)}`);
        return Number(response.next_nonce ?? response.nextNonce ?? 0);
    }
    async getNonce(address) {
        return this.getNextNonce(address);
    }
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
    async chainId() {
        const info = await this.getNetworkInfo();
        return info.chainId;
    }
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
    async simulateCall(call) {
        return this.rpc("qsc_simulate", call);
    }
    async estimateGas(_call) {
        const result = await this.rpc("qsc_gasEstimate");
        const gasLimit = Number(result.gas_limit ?? result.gasLimit ?? 0);
        const baseFee = Number(result.base_fee ?? result.baseFee ?? 0);
        const estimatedCost = Number(result.estimated_cost ?? result.estimatedCost ?? gasLimit * baseFee);
        return { gasLimit, baseFee, estimatedCost };
    }
    async getReceipt(txHash) {
        const response = await this.get(`/receipt/${encodeURIComponent(txHash)}`);
        return normalizeReceipt(txHash, response);
    }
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
    async getCommitmentRoot() {
        const result = await this.queryContract("shielded", "commitment_root");
        return String(result.root ?? "");
    }
    async isNullifierSpent(nullifier) {
        const result = await this.queryContract("shielded", "is_nullifier_spent", {
            nullifier,
        });
        return Boolean(result.spent);
    }
    // ── Name Service (read-only queries) ────────────────────────────────
    /** Resolve a .dili name to an address. */
    async resolveName(name) {
        const result = await this.queryContract("name_service", "resolve", { name });
        return result;
    }
    /** Reverse-resolve an address to a .dili name. */
    async reverseResolveName(address) {
        const result = await this.queryContract("name_service", "reverse_resolve", { address });
        return result ?? null;
    }
    /** Check if a name is available for registration. */
    async isNameAvailable(name) {
        const result = await this.queryContract("name_service", "available", { name });
        return Boolean(result.available);
    }
    /** Look up full name entry with owner, target, records. */
    async lookupName(name) {
        const result = await this.queryContract("name_service", "lookup", { name });
        return result;
    }
    /** Get all key-value records for a name (profile fields). */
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
        const result = await this.queryContract("name_service", "registration_cost", { name });
        return result;
    }
    // ── Credentials (read-only queries) ─────────────────────────────────
    /** Fetch a credential by commitment hash. */
    async getCredential(commitment) {
        const result = await this.queryContract("credential", "get_credential", { commitment });
        return result;
    }
    /** Fetch a credential schema by hash. */
    async getSchema(schemaHash) {
        const result = await this.queryContract("credential", "get_schema", { schema_hash: schemaHash });
        return result;
    }
    /** List all credentials held by an address. */
    async listCredentialsByHolder(holder) {
        const result = await this.queryContract("credential", "list_by_holder", { address: holder });
        const data = result;
        return (data.credentials ?? []);
    }
    /** List all credentials issued by an address. */
    async listCredentialsByIssuer(issuer) {
        const result = await this.queryContract("credential", "list_by_issuer", { address: issuer });
        const data = result;
        return (data.credentials ?? []);
    }
    // ── Multisig (read-only queries) ────────────────────────────────────
    /** Fetch a multisig wallet by ID. */
    async getMultisigWallet(walletId) {
        const result = await this.queryContract("multisig", "get_wallet", { wallet_id: walletId });
        return result;
    }
    /** Fetch a multisig transaction by wallet and tx ID. */
    async getMultisigTx(walletId, txId) {
        const result = await this.queryContract("multisig", "get_tx", { wallet_id: walletId, tx_id: txId });
        return result;
    }
    /** List all pending transactions for a multisig wallet. */
    async listMultisigPendingTxs(walletId) {
        const result = await this.queryContract("multisig", "list_pending_txs", { wallet_id: walletId });
        const data = result;
        return (data.transactions ?? []);
    }
}
// ── Name Service convenience exports ──────────────────────────────────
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
// ── Credential convenience exports ────────────────────────────────────
export async function registerSchema(name, version, attributes) {
    return createWalletClient().registerSchema(name, version, attributes);
}
export async function issueCredential(holder, schemaHash, commitment) {
    return createWalletClient().issueCredential(holder, schemaHash, commitment);
}
export async function revokeCredential(commitment) {
    return createWalletClient().revokeCredential(commitment);
}
// ── Multisig convenience exports ──────────────────────────────────────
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
export function createChainClient(rpcUrl, options = {}) {
    return new ChainClient(rpcUrl, options);
}
