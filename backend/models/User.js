/**
 * @file User.js
 * @description Mongoose model for users (SuperAdmin, Registrar, Citizen).
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      enum: ['superadmin', 'registrar', 'citizen'],
      default: 'citizen',
    },
    /** Ethereum address assigned from Hardhat accounts pool (server-side) */
    walletAddress: {
      type: String,
      default: '',
    },
    /** Index into Hardhat accounts array — demo only */
    walletIndex: {
      type: Number,
      default: -1,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    otpSecret: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

/**
 * Compare candidate password against stored hash.
 * @param {string} candidate
 * @returns {Promise<boolean>}
 */
userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Remove password from JSON output
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.otpSecret;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
