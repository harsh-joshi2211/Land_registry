/**
 * @file LandRegistry.test.js
 * @description Hardhat unit tests for LandRegistry.sol — RBAC, property CRUD, transfers, encumbrances.
 */
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("LandRegistry", function () {
  let registry;
  let admin, registrar, citizen, outsider;
  const REGISTRAR_ROLE = ethers.keccak256(ethers.toUtf8Bytes("REGISTRAR_ROLE"));
  const DEFAULT_ADMIN_ROLE = "0x0000000000000000000000000000000000000000000000000000000000000000";

  beforeEach(async function () {
    [admin, registrar, citizen, outsider] = await ethers.getSigners();
    const LandRegistry = await ethers.getContractFactory("LandRegistry");
    registry = await LandRegistry.deploy();
    await registry.waitForDeployment();
    // Grant registrar role
    await registry.connect(admin).grantRegistrar(registrar.address);
  });

  // ---------------------------------------------------------------------------
  // RBAC
  // ---------------------------------------------------------------------------
  describe("Access Control", function () {
    it("deployer should have DEFAULT_ADMIN_ROLE", async function () {
      expect(await registry.isAdmin(admin.address)).to.be.true;
    });

    it("grantRegistrar should assign REGISTRAR_ROLE", async function () {
      expect(await registry.isRegistrar(registrar.address)).to.be.true;
    });

    it("revokeRegistrar should remove REGISTRAR_ROLE", async function () {
      await registry.connect(admin).revokeRegistrar(registrar.address);
      expect(await registry.isRegistrar(registrar.address)).to.be.false;
    });

    it("non-admin cannot grant registrar", async function () {
      await expect(
        registry.connect(citizen).grantRegistrar(outsider.address)
      ).to.be.reverted;
    });

    it("non-registrar cannot createProperty", async function () {
      await expect(
        registry.connect(citizen).createProperty("PARCEL-001", citizen.address, "abc123hash")
      ).to.be.reverted;
    });

    it("non-registrar cannot approveTransfer", async function () {
      await registry.connect(registrar).createProperty("PARCEL-001", citizen.address, "hash1");
      await registry.connect(registrar).proposeTransfer("PARCEL-001", outsider.address, "hash2");
      await expect(
        registry.connect(citizen).approveTransfer("PARCEL-001", outsider.address, "hash2")
      ).to.be.reverted;
    });
  });

  // ---------------------------------------------------------------------------
  // Property Creation
  // ---------------------------------------------------------------------------
  describe("createProperty", function () {
    it("registrar can create a property", async function () {
      const tx = await registry.connect(registrar).createProperty(
        "MH-PUNE-2024-00001",
        citizen.address,
        "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
      );
      await expect(tx).to.emit(registry, "PropertyCreated");

      const prop = await registry.getProperty("MH-PUNE-2024-00001");
      expect(prop.owner).to.equal(citizen.address);
      expect(prop.encumbered).to.be.false;
    });

    it("cannot create duplicate parcel", async function () {
      await registry.connect(registrar).createProperty("PARCEL-DUP", citizen.address, "hash1");
      await expect(
        registry.connect(registrar).createProperty("PARCEL-DUP", citizen.address, "hash2")
      ).to.be.revertedWith("Property already exists");
    });

    it("cannot create for zero address", async function () {
      await expect(
        registry
          .connect(registrar)
          .createProperty("PARCEL-ZERO", ethers.ZeroAddress, "hash1")
      ).to.be.revertedWith("Invalid owner address");
    });
  });

  // ---------------------------------------------------------------------------
  // Transfer
  // ---------------------------------------------------------------------------
  describe("proposeTransfer & approveTransfer", function () {
    beforeEach(async function () {
      await registry.connect(registrar).createProperty("PARCEL-T", citizen.address, "hashOriginal");
    });

    it("registrar can propose and approve transfer", async function () {
      const proposeTx = await registry
        .connect(registrar)
        .proposeTransfer("PARCEL-T", outsider.address, "hashTransfer");
      await expect(proposeTx).to.emit(registry, "TransferProposed");

      const approveTx = await registry
        .connect(registrar)
        .approveTransfer("PARCEL-T", outsider.address, "hashTransferFinal");
      await expect(approveTx).to.emit(registry, "TransferApproved");

      const prop = await registry.getProperty("PARCEL-T");
      expect(prop.owner).to.equal(outsider.address);
    });

    it("cannot approve with buyer mismatch", async function () {
      await registry
        .connect(registrar)
        .proposeTransfer("PARCEL-T", outsider.address, "hashTransfer");
      await expect(
        registry
          .connect(registrar)
          .approveTransfer("PARCEL-T", citizen.address, "hashTransferFinal")
      ).to.be.revertedWith("Buyer mismatch");
    });

    it("cannot propose transfer on encumbered property", async function () {
      await registry
        .connect(registrar)
        .setEncumbrance("PARCEL-T", true, "BANK-REF-001");
      await expect(
        registry
          .connect(registrar)
          .proposeTransfer("PARCEL-T", outsider.address, "hashTransfer")
      ).to.be.revertedWith("Property is encumbered");
    });

    it("cannot propose duplicate transfer while pending", async function () {
      await registry
        .connect(registrar)
        .proposeTransfer("PARCEL-T", outsider.address, "hashTransfer");
      await expect(
        registry
          .connect(registrar)
          .proposeTransfer("PARCEL-T", admin.address, "hashTransfer2")
      ).to.be.revertedWith("Transfer already pending");
    });
  });

  // ---------------------------------------------------------------------------
  // Encumbrance
  // ---------------------------------------------------------------------------
  describe("setEncumbrance", function () {
    beforeEach(async function () {
      await registry.connect(registrar).createProperty("PARCEL-E", citizen.address, "hashE");
    });

    it("registrar can set encumbrance", async function () {
      const tx = await registry
        .connect(registrar)
        .setEncumbrance("PARCEL-E", true, "HDFC-LOAN-12345");
      await expect(tx).to.emit(registry, "EncumbranceUpdated");

      const prop = await registry.getProperty("PARCEL-E");
      expect(prop.encumbered).to.be.true;
      expect(prop.bankRef).to.equal("HDFC-LOAN-12345");
    });

    it("registrar can clear encumbrance", async function () {
      await registry
        .connect(registrar)
        .setEncumbrance("PARCEL-E", true, "HDFC-LOAN-12345");
      await registry
        .connect(registrar)
        .setEncumbrance("PARCEL-E", false, "");
      const prop = await registry.getProperty("PARCEL-E");
      expect(prop.encumbered).to.be.false;
    });

    it("non-registrar cannot set encumbrance", async function () {
      await expect(
        registry.connect(citizen).setEncumbrance("PARCEL-E", true, "REF")
      ).to.be.reverted;
    });
  });

  // ---------------------------------------------------------------------------
  // View helpers
  // ---------------------------------------------------------------------------
  describe("View functions", function () {
    it("getPropertyCount returns correct count", async function () {
      expect(await registry.getPropertyCount()).to.equal(0);
      await registry.connect(registrar).createProperty("P1", citizen.address, "h1");
      await registry.connect(registrar).createProperty("P2", citizen.address, "h2");
      expect(await registry.getPropertyCount()).to.equal(2);
    });

    it("getProperty reverts for non-existent parcel", async function () {
      await expect(registry.getProperty("NONEXIST")).to.be.revertedWith(
        "Property does not exist"
      );
    });
  });
});
