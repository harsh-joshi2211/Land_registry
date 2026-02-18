// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title LandRegistry
 * @notice Permissioned Land Registry with RBAC — stores only hashes & metadata on-chain.
 * @dev    Demo contract for Government Land Registry PoC.
 *
 * PRODUCTION NOTES:
 * - Deploy on a permissioned network (Hyperledger Besu IBFT2 / Quorum IBFT).
 * - Replace deployer private key with HSM-backed signer (AWS CloudHSM / Azure Key Vault).
 * - Add multi-sig for admin operations (OpenZeppelin Governor or Gnosis Safe).
 * - Consider upgradeable proxy pattern (TransparentUpgradeableProxy) for future amendments.
 */
contract LandRegistry is AccessControl {
    // -------------------------------------------------------------------------
    // Roles
    // -------------------------------------------------------------------------
    bytes32 public constant REGISTRAR_ROLE = keccak256("REGISTRAR_ROLE");

    // -------------------------------------------------------------------------
    // Data Structures
    // -------------------------------------------------------------------------
    struct Property {
        string parcelId;
        address owner;
        string docHash;       // SHA-256 of the latest deed / document
        bool encumbered;      // true if under bank lien / encumbrance
        string bankRef;       // reference string when encumbered
        uint256 createdAt;
        uint256 updatedAt;
    }

    struct TransferProposal {
        address buyer;
        string docHash;
        bool pending;
        uint256 proposedAt;
    }

    // -------------------------------------------------------------------------
    // State
    // -------------------------------------------------------------------------
    mapping(string => Property) private properties;
    mapping(string => TransferProposal) private transferProposals;
    mapping(string => bool) public propertyExists;

    string[] public parcelIds; // for enumeration (demo convenience)

    // -------------------------------------------------------------------------
    // Events — history is derived from events, keeping on-chain state minimal
    // -------------------------------------------------------------------------
    event PropertyCreated(
        string indexed parcelId,
        address indexed owner,
        string docHash,
        uint256 timestamp
    );

    event TransferProposed(
        string indexed parcelId,
        address indexed currentOwner,
        address indexed buyer,
        string docHash,
        uint256 timestamp
    );

    event TransferApproved(
        string indexed parcelId,
        address indexed previousOwner,
        address indexed newOwner,
        string docHash,
        uint256 timestamp
    );

    event EncumbranceUpdated(
        string indexed parcelId,
        bool encumbered,
        string bankRef,
        uint256 timestamp
    );

    event RegistrarGranted(address indexed account, uint256 timestamp);
    event RegistrarRevoked(address indexed account, uint256 timestamp);

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------
    /**
     * @dev Deployer receives DEFAULT_ADMIN_ROLE (Super Admin).
     */
    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    // -------------------------------------------------------------------------
    // Admin Functions
    // -------------------------------------------------------------------------

    /**
     * @notice Grant REGISTRAR_ROLE to an address.
     * @param account The address to grant registrar privileges.
     */
    function grantRegistrar(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        grantRole(REGISTRAR_ROLE, account);
        emit RegistrarGranted(account, block.timestamp);
    }

    /**
     * @notice Revoke REGISTRAR_ROLE from an address.
     * @param account The address to revoke.
     */
    function revokeRegistrar(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        revokeRole(REGISTRAR_ROLE, account);
        emit RegistrarRevoked(account, block.timestamp);
    }

    // -------------------------------------------------------------------------
    // Registrar Functions
    // -------------------------------------------------------------------------

    /**
     * @notice Create a new property record.
     * @param parcelId Unique parcel identifier (e.g., "MH-PUNE-2024-00001").
     * @param owner    Wallet address mapped to the property owner.
     * @param docHash  SHA-256 hash of the deed document.
     */
    function createProperty(
        string calldata parcelId,
        address owner,
        string calldata docHash
    ) external onlyRole(REGISTRAR_ROLE) {
        require(!propertyExists[parcelId], "Property already exists");
        require(owner != address(0), "Invalid owner address");
        require(bytes(docHash).length > 0, "Document hash required");

        properties[parcelId] = Property({
            parcelId: parcelId,
            owner: owner,
            docHash: docHash,
            encumbered: false,
            bankRef: "",
            createdAt: block.timestamp,
            updatedAt: block.timestamp
        });

        propertyExists[parcelId] = true;
        parcelIds.push(parcelId);

        emit PropertyCreated(parcelId, owner, docHash, block.timestamp);
    }

    /**
     * @notice Propose a transfer of ownership.
     * @param parcelId The property to transfer.
     * @param buyer    Address of the prospective buyer.
     * @param docHash  SHA-256 of the transfer deed.
     */
    function proposeTransfer(
        string calldata parcelId,
        address buyer,
        string calldata docHash
    ) external onlyRole(REGISTRAR_ROLE) {
        require(propertyExists[parcelId], "Property does not exist");
        require(buyer != address(0), "Invalid buyer address");
        require(!properties[parcelId].encumbered, "Property is encumbered");
        require(!transferProposals[parcelId].pending, "Transfer already pending");

        transferProposals[parcelId] = TransferProposal({
            buyer: buyer,
            docHash: docHash,
            pending: true,
            proposedAt: block.timestamp
        });

        emit TransferProposed(
            parcelId,
            properties[parcelId].owner,
            buyer,
            docHash,
            block.timestamp
        );
    }

    /**
     * @notice Approve a pending transfer — updates on-chain ownership.
     * @param parcelId The property being transferred.
     * @param newOwner Must match the buyer in the pending proposal.
     * @param docHash  Final approved deed hash.
     */
    function approveTransfer(
        string calldata parcelId,
        address newOwner,
        string calldata docHash
    ) external onlyRole(REGISTRAR_ROLE) {
        require(propertyExists[parcelId], "Property does not exist");
        TransferProposal storage proposal = transferProposals[parcelId];
        require(proposal.pending, "No pending transfer");
        require(proposal.buyer == newOwner, "Buyer mismatch");

        address previousOwner = properties[parcelId].owner;
        properties[parcelId].owner = newOwner;
        properties[parcelId].docHash = docHash;
        properties[parcelId].updatedAt = block.timestamp;

        proposal.pending = false;

        emit TransferApproved(
            parcelId,
            previousOwner,
            newOwner,
            docHash,
            block.timestamp
        );
    }

    /**
     * @notice Set or clear encumbrance (bank lien) on a property.
     * @param parcelId   The property parcel ID.
     * @param encumbered Whether the property is encumbered.
     * @param bankRef    Bank reference string (empty to clear).
     */
    function setEncumbrance(
        string calldata parcelId,
        bool encumbered,
        string calldata bankRef
    ) external onlyRole(REGISTRAR_ROLE) {
        require(propertyExists[parcelId], "Property does not exist");

        properties[parcelId].encumbered = encumbered;
        properties[parcelId].bankRef = bankRef;
        properties[parcelId].updatedAt = block.timestamp;

        emit EncumbranceUpdated(parcelId, encumbered, bankRef, block.timestamp);
    }

    // -------------------------------------------------------------------------
    // View Functions (public)
    // -------------------------------------------------------------------------

    /**
     * @notice Get full property details by parcel ID.
     */
    function getProperty(string calldata parcelId)
        external
        view
        returns (Property memory)
    {
        require(propertyExists[parcelId], "Property does not exist");
        return properties[parcelId];
    }

    /**
     * @notice Get pending transfer proposal for a parcel.
     */
    function getTransferProposal(string calldata parcelId)
        external
        view
        returns (TransferProposal memory)
    {
        return transferProposals[parcelId];
    }

    /**
     * @notice Get total number of registered properties.
     */
    function getPropertyCount() external view returns (uint256) {
        return parcelIds.length;
    }

    /**
     * @notice Check if an address has REGISTRAR_ROLE.
     */
    function isRegistrar(address account) external view returns (bool) {
        return hasRole(REGISTRAR_ROLE, account);
    }

    /**
     * @notice Check if an address has DEFAULT_ADMIN_ROLE.
     */
    function isAdmin(address account) external view returns (bool) {
        return hasRole(DEFAULT_ADMIN_ROLE, account);
    }
}
