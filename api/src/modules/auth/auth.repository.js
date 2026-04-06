import User from '../../db/models/user-model.js';

export const findUserByEmail = async (email, transaction = null) => {
  return await User.findOne({ where: { email }, transaction });
};

export const findUserById = async (id, transaction = null) => {
  return await User.findByPk(id, { transaction });
};

export const createUser = async (userData, transaction = null) => {
  return await User.create(userData, { transaction });
};

export const updateSubscriptionStatus = async (userId, status, transaction = null) => {
  const user = await User.findByPk(userId, { transaction });
  if (!user) {
    return null;
  }
  return await user.update({ subscription_status: status }, { transaction });
};

export const updateStripeCustomerId = async (userId, customerId, transaction = null) => {
  const user = await User.findByPk(userId, { transaction });
  if (!user) {
    return null;
  }
  return await user.update({ stripe_customer_id: customerId }, { transaction });
};

export const touchLastActiveAt = async (userId, transaction = null) => {
  const user = await User.findByPk(userId, { transaction });
  if (!user) return null;
  return await user.update({ last_active_at: new Date() }, { transaction });
};

